import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { createSession, destroySession, hashPassword, requireAdmin, sameOriginOnly, verifyPassword } from '../lib/auth.js';
import { crud } from '../lib/crud.js';
import { cloudinaryConfigured, mailConfigured, signCloudinaryUpload } from '../lib/integrations.js';
import { AboutItem, DateOpt, I18n, I18nList, I18nOpt, IntOpt, Money, Slug, Url } from '../lib/validation.js';

export const admin = Router();
admin.use(sameOriginOnly);

// ======================= Auth =======================
const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false,
  skipSuccessfulRequests: true, message: { error: 'rate_limited' } });

admin.post('/auth/login', loginLimiter, async (req, res) => {
  const parsed = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'validation' });
  const { rows } = await pool.query('SELECT id, password_hash FROM admins WHERE email = $1', [parsed.data.email]);
  // Always run a hash comparison so response time doesn't reveal whether the email exists
  const ok = await verifyPassword(parsed.data.password, rows[0]?.password_hash ?? 'scrypt$00$00');
  if (!rows[0] || !ok) return res.status(401).json({ error: 'invalid_credentials' });
  await pool.query('UPDATE admins SET last_login_at = now() WHERE id = $1', [rows[0].id]);
  await createSession(res, rows[0].id);
  res.json({ ok: true });
});

admin.post('/auth/logout', async (req, res) => { await destroySession(req, res); res.json({ ok: true }); });

// Everything below requires a signed-in admin
admin.use(requireAdmin);

admin.get('/auth/me', (req, res) => res.json(req.admin));

admin.post('/auth/password', async (req, res) => {
  const parsed = z.object({ current: z.string().min(1), next: z.string().min(10).max(200) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'validation', fields: ['next'] });
  const { rows } = await pool.query('SELECT password_hash FROM admins WHERE id = $1', [req.admin!.id]);
  if (!(await verifyPassword(parsed.data.current, rows[0].password_hash))) return res.status(400).json({ error: 'validation', fields: ['current'] });
  await pool.query('UPDATE admins SET password_hash = $1 WHERE id = $2', [await hashPassword(parsed.data.next), req.admin!.id]);
  // Sign out other devices, keep this one
  await pool.query('DELETE FROM sessions WHERE admin_id = $1 AND created_at < now() - interval \'1 second\'', [req.admin!.id]);
  await createSession(res, req.admin!.id);
  res.json({ ok: true });
});

admin.get('/config', (_req, res) => res.json({ cloudinary: cloudinaryConfigured(), mail: mailConfigured() }));

// ======================= Overview =======================
admin.get('/overview', async (_req, res) => {
  const q = (sql: string) => pool.query(sql).then((r) => r.rows);
  const [counts, latest, upcoming, missing] = await Promise.all([
    q(`SELECT
         (SELECT count(*) FROM inquiries WHERE status = 'new' AND kind = 'message')::int AS "newInquiries",
         (SELECT count(*) FROM inquiries WHERE status = 'new' AND kind = 'booking')::int AS "newBookings",
         (SELECT count(*) FROM courses WHERE published)::int AS "courses",
         (SELECT count(*) FROM events WHERE published AND (starts_at IS NULL OR starts_at >= now()) AND status = 'upcoming')::int AS "upcomingEvents",
         (SELECT count(*) FROM products WHERE published)::int AS "products",
         (SELECT count(*) FROM research_items)::int AS "research"`),
    q(`SELECT id::text, kind, name, email, topic, status, created_at AS "createdAt",
         COALESCE((SELECT title FROM courses WHERE slug = topic), (SELECT title FROM consultations WHERE slug = topic),
                  (SELECT title FROM events WHERE slug = topic), (SELECT title FROM products WHERE slug = topic)) AS "topicTitle"
       FROM inquiries ORDER BY created_at DESC LIMIT 5`),
    q(`SELECT slug, title, starts_at AS "startsAt" FROM events WHERE published AND status = 'upcoming' AND (starts_at IS NULL OR starts_at >= now())
       ORDER BY starts_at NULLS LAST LIMIT 5`),
    q(`SELECT 'course' AS kind, slug, title, ARRAY_REMOVE(ARRAY[
          CASE WHEN overview IS NULL THEN 'overview' END,
          CASE WHEN jsonb_array_length(syllabus) = 0 THEN 'syllabus' END,
          CASE WHEN price_usd IS NULL THEN 'price' END,
          CASE WHEN schedule IS NULL THEN 'schedule' END], NULL) AS missing
       FROM courses WHERE published
       UNION ALL
       SELECT 'product', slug, title, ARRAY_REMOVE(ARRAY[
          CASE WHEN price_usd IS NULL THEN 'price' END,
          CASE WHEN description IS NULL THEN 'description' END,
          CASE WHEN image_url IS NULL THEN 'image' END], NULL)
       FROM products WHERE published`),
  ]);
  res.json({ ...counts[0], latest, upcoming, missing: missing.filter((m) => m.missing.length) });
});

// ======================= Inquiries and bookings =======================
const InquiryStatus = z.enum(['new', 'read', 'replied', 'confirmed', 'cancelled', 'archived']);
const InquiryFilter = z.object({
  kind: z.enum(['message', 'booking']).optional(),
  status: InquiryStatus.optional(),
  topic: z.string().regex(/^[a-z0-9-]{1,80}$/).optional(),
  q: z.string().trim().max(100).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

function inquiryWhere(f: z.infer<typeof InquiryFilter>) {
  const where: string[] = [], vals: unknown[] = [];
  const add = (sql: string, v: unknown) => { vals.push(v); where.push(sql.replace('?', `$${vals.length}`)); };
  if (f.kind) add('kind = ?', f.kind);
  if (f.status) add('status = ?', f.status);
  if (f.topic) add('topic = ?', f.topic);
  if (f.q) add(`(name ILIKE ? OR phone ILIKE $${vals.length + 1} OR '%' || id || '%' = $${vals.length + 1} OR email ILIKE $${vals.length + 1} OR message ILIKE $${vals.length + 1})`, `%${f.q.replace(/[%_\\]/g, '\\$&')}%`);
  if (f.from) add('created_at >= ?::date', f.from);
  if (f.to) add(`created_at < (?::date + interval '1 day')`, f.to);
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', vals };
}

const INQ_COLS = `id::text, kind, attendance, preferred_date::text AS "preferredDate", preferred_time AS "preferredTime", name, email, phone, topic, message, locale, status, notes, created_at AS "createdAt", updated_at AS "updatedAt",
  COALESCE((SELECT title FROM courses WHERE slug = topic), (SELECT title FROM consultations WHERE slug = topic),
           (SELECT title FROM events WHERE slug = topic), (SELECT title FROM products WHERE slug = topic)) AS "topicTitle"`;
const PAGE = 25;

admin.get('/inquiries', async (req, res) => {
  const f = InquiryFilter.safeParse(req.query);
  if (!f.success) return res.status(400).json({ error: 'validation' });
  const { sql, vals } = inquiryWhere(f.data);
  const [items, total] = await Promise.all([
    pool.query(`SELECT ${INQ_COLS} FROM inquiries ${sql} ORDER BY created_at DESC LIMIT ${PAGE} OFFSET ${(f.data.page - 1) * PAGE}`, vals),
    pool.query(`SELECT count(*)::int AS n FROM inquiries ${sql}`, vals),
  ]);
  res.json({ items: items.rows, total: total.rows[0].n, page: f.data.page, pageSize: PAGE });
});

admin.get('/inquiries/export.csv', async (req, res) => {
  const f = InquiryFilter.safeParse(req.query);
  if (!f.success) return res.status(400).json({ error: 'validation' });
  const { sql, vals } = inquiryWhere(f.data);
  const { rows } = await pool.query(`SELECT ${INQ_COLS} FROM inquiries ${sql} ORDER BY created_at DESC LIMIT 10000`, vals);
  // Prefix cells starting with = + - @ so spreadsheet apps don't execute them as formulas
  const cell = (v: unknown) => { let s = v == null ? '' : v instanceof Date ? v.toISOString() : String(v); if (/^[=+\-@]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  for (const r of rows) r.topicName = r.topicTitle?.en ?? r.topic;
  const cols = ['id', 'kind', 'createdAt', 'status', 'name', 'email', 'phone', 'topicName', 'attendance', 'preferredDate', 'preferredTime', 'locale', 'message', 'notes'];
  const csv = '﻿' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${f.data.kind === 'booking' ? 'bookings' : 'inquiries'}-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send(csv);
});

admin.patch('/inquiries/:id', async (req, res) => {
  if (!/^\d{1,18}$/.test(req.params.id)) return res.status(404).json({ error: 'not_found' });
  const parsed = z.object({ status: InquiryStatus.optional(), notes: z.string().max(5000).nullable().optional() })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'validation' });
  const { status, notes } = parsed.data;
  const { rows } = await pool.query(
    `UPDATE inquiries SET status = COALESCE($1, status), notes = CASE WHEN $2::boolean THEN $3 ELSE notes END, updated_at = now()
     WHERE id = $4 RETURNING ${INQ_COLS}`, [status ?? null, notes !== undefined, notes ?? null, req.params.id]);
  rows[0] ? res.json(rows[0]) : res.status(404).json({ error: 'not_found' });
});

admin.delete('/inquiries/:id', async (req, res) => {
  if (!/^\d{1,18}$/.test(req.params.id)) return res.status(404).json({ error: 'not_found' });
  const { rowCount } = await pool.query('DELETE FROM inquiries WHERE id = $1', [req.params.id]);
  rowCount ? res.status(204).end() : res.status(404).json({ error: 'not_found' });
});

// ======================= Content =======================
admin.use('/courses', crud({
  table: 'courses', key: 'slug', order: `program DESC, semester NULLS FIRST, sort`,
  select: `slug, program, semester, code, level, title, overview, syllabus, schedule, format, image_url AS "imageUrl", file_url AS "fileUrl",
    price_usd::float8 AS "priceUsd", hours, non_medical AS "nonMedical", sort, published, updated_at AS "updatedAt"`,
  schema: z.object({
    slug: Slug, program: z.enum(['wisdom-code', 'biogeometry', 'noor-maknoon']),
    semester: IntOpt(5), code: z.string().trim().max(20).nullable().optional().transform((v) => v || null),
    level: I18nOpt(80), title: I18n(200), overview: I18nOpt(6000),
    syllabus: z.array(I18n(300)).max(40).transform((a) => a.filter((m) => m.ar || m.en)),
    schedule: I18nOpt(300), format: I18nOpt(200), imageUrl: Url, fileUrl: Url,
    priceUsd: Money, hours: IntOpt(1000), nonMedical: z.boolean(), sort: z.coerce.number().int().default(0), published: z.boolean(),
  }).transform((d) => ({ ...d, updatedAt: new Date() })),
  fields: {
    slug: { col: 'slug' }, program: { col: 'program' }, semester: { col: 'semester' }, code: { col: 'code' },
    level: { col: 'level', json: true }, title: { col: 'title', json: true }, overview: { col: 'overview', json: true },
    syllabus: { col: 'syllabus', json: true }, schedule: { col: 'schedule', json: true }, format: { col: 'format', json: true },
    imageUrl: { col: 'image_url' }, fileUrl: { col: 'file_url' }, priceUsd: { col: 'price_usd' }, hours: { col: 'hours' }, nonMedical: { col: 'non_medical' },
    sort: { col: 'sort' }, published: { col: 'published' }, updatedAt: { col: 'updated_at' },
  },
}));

// Exactly three services: they can be edited, not created or deleted
admin.use('/consultations', crud({
  table: 'consultations', key: 'slug', order: 'sort', allowCreate: false, allowDelete: false,
  select: `slug, basis, title, intro, points, areas, outcomes, note, fees, sort, published`,
  schema: z.object({
    title: I18n(200), intro: I18n(2000), points: I18nList(), areas: I18nList(), outcomes: I18nList(),
    note: I18n(2000), fees: I18nOpt(300), published: z.boolean(),
  }),
  fields: {
    title: { col: 'title', json: true }, intro: { col: 'intro', json: true }, points: { col: 'points', json: true },
    areas: { col: 'areas', json: true }, outcomes: { col: 'outcomes', json: true }, note: { col: 'note', json: true },
    fees: { col: 'fees', json: true }, published: { col: 'published' },
  },
}));

admin.use('/events', crud({
  table: 'events', key: 'slug', order: 'starts_at DESC NULLS FIRST, sort',
  select: `slug, status, kind, title, summary, starts_at AS "startsAt", ends_at AS "endsAt", venue, fee_usd::float8 AS "feeUsd",
    image_url AS "imageUrl", sort, published`,
  schema: z.object({
    slug: Slug, status: z.enum(['upcoming', 'past']), kind: I18n(60), title: I18n(200), summary: I18nOpt(6000),
    startsAt: DateOpt, endsAt: DateOpt, venue: I18nOpt(300), feeUsd: Money, imageUrl: Url,
    sort: z.coerce.number().int().default(0), published: z.boolean(),
  }),
  fields: {
    slug: { col: 'slug' }, status: { col: 'status' }, kind: { col: 'kind', json: true }, title: { col: 'title', json: true },
    summary: { col: 'summary', json: true }, startsAt: { col: 'starts_at' }, endsAt: { col: 'ends_at' },
    venue: { col: 'venue', json: true }, feeUsd: { col: 'fee_usd' }, imageUrl: { col: 'image_url' },
    sort: { col: 'sort' }, published: { col: 'published' },
  },
}));

admin.use('/products', crud({
  table: 'products', key: 'slug', order: 'sort, slug',
  select: `slug, type, related_course_slug AS "relatedCourseSlug", title, description, contents, price_usd::float8 AS "priceUsd",
    image_url AS "imageUrl", file_url AS "fileUrl", sort, published`,
  schema: z.object({
    slug: Slug, type: z.enum(['physical', 'digital']),
    relatedCourseSlug: z.string().regex(/^[a-z0-9-]{1,80}$/).nullable().optional().or(z.literal('').transform(() => null)).transform((v) => v ?? null),
    title: I18n(200), description: I18nOpt(6000), priceUsd: Money,
    contents: z.array(I18n(300)).max(60).default([]).transform((a) => a.filter((x) => x.ar || x.en)), imageUrl: Url, fileUrl: Url,
    sort: z.coerce.number().int().default(0), published: z.boolean(),
  }),
  fields: {
    slug: { col: 'slug' }, type: { col: 'type' }, relatedCourseSlug: { col: 'related_course_slug' }, title: { col: 'title', json: true },
    description: { col: 'description', json: true }, contents: { col: 'contents', json: true }, priceUsd: { col: 'price_usd' }, imageUrl: { col: 'image_url' }, fileUrl: { col: 'file_url' },
    sort: { col: 'sort' }, published: { col: 'published' },
  },
}));

admin.use('/research', crud({
  table: 'research_items', key: 'id', order: 'type, sort, id',
  select: `id, type, status, title, col2, col3, url, authors, summary, sort, published`,
  schema: z.object({
    type: z.enum(['teaching', 'supervision', 'publication', 'experiment', 'collaboration']),
    status: z.enum(['completed', 'ongoing']).nullable().optional().or(z.literal('').transform(() => null)).transform((v) => v ?? null),
    title: I18n(400), col2: I18nOpt(300), col3: I18nOpt(200), url: Url, authors: I18nOpt(400), summary: I18nOpt(6000),
    sort: z.coerce.number().int().default(0), published: z.boolean(),
  }),
  fields: {
    type: { col: 'type' }, status: { col: 'status' }, title: { col: 'title', json: true }, col2: { col: 'col2', json: true },
    col3: { col: 'col3', json: true }, url: { col: 'url' }, authors: { col: 'authors', json: true }, summary: { col: 'summary', json: true }, sort: { col: 'sort' }, published: { col: 'published' },
  },
}));

admin.use('/gallery', crud({
  table: 'gallery', key: 'id', order: 'album, sort, id',
  select: `id, album, image_url AS "imageUrl", video_url AS "videoUrl", caption, sort, published`,
  schema: z.object({
    album: z.enum(['architecture', 'courses', 'noor-maknoon']),
    imageUrl: Url.refine((u) => u !== null), videoUrl: Url, caption: I18nOpt(300),
    sort: z.coerce.number().int().default(0), published: z.boolean(),
  }),
  fields: {
    album: { col: 'album' }, imageUrl: { col: 'image_url' }, videoUrl: { col: 'video_url' }, caption: { col: 'caption', json: true },
    sort: { col: 'sort' }, published: { col: 'published' },
  },
}));

// ======================= Settings =======================
const ItemList = z.array(AboutItem).max(60).transform((a) => a.filter((i) => i.ar || i.en));
export const SETTINGS_SCHEMAS = {
  profile: z.object({ tagline: I18n(200), heroIntro: I18n(800), aboutIntro: I18n(800), portraitUrl: Url, cvUrl: Url }),
  about: z.object({
    biography: I18nOpt(10_000), qualifications: ItemList, appointments: ItemList, experience: ItemList, specializations: ItemList,
    projects: ItemList, awards: ItemList,
  }),
  home: z.object({
    expertise: z.array(z.object({ title: I18n(100), text: I18n(400) })).max(8).transform((a) => a.filter((x) => x.title.ar || x.title.en)),
    architectureIntro: I18n(800), researchIntro: I18n(800), researchImageUrl: Url,
  }),
  diploma: z.object({
    title: I18n(120), intro: I18n(2000), notice: I18nOpt(500), projectTitle: I18n(120), projectText: I18nOpt(2000),
    videoUrl: Url, videoPosterUrl: Url,
  }),
  academy: z.object({
    name: I18n(80), intro: I18n(800), bookingIntro: I18n(500),
    steps: z.array(z.object({ title: I18n(80), text: I18n(300) })).max(6).transform((a) => a.filter((x) => x.title.ar || x.title.en)),
  }),
  contact: z.object({
    email: z.string().trim().email().max(200).nullable().optional().or(z.literal('').transform(() => null)).transform((v) => v ?? null),
    phone: z.string().trim().max(40).nullable().optional().transform((v) => v || null),
    whatsapp: z.string().trim().max(40).nullable().optional().transform((v) => v || null),
    location: I18nOpt(200),
    social: z.array(z.object({ label: z.string().trim().min(1).max(40), url: z.string().trim().url().max(500) })).max(12),
  }),
} as const;
type SettingKey = keyof typeof SETTINGS_SCHEMAS;

admin.get('/settings', async (_req, res) => {
  const { rows } = await pool.query('SELECT key, value FROM settings');
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

admin.put('/settings/:key', async (req, res) => {
  const key = req.params.key as SettingKey;
  if (!(key in SETTINGS_SCHEMAS)) return res.status(404).json({ error: 'not_found' });
  const parsed = SETTINGS_SCHEMAS[key].safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'validation', fields: [...new Set(parsed.error.issues.map((i) => String(i.path[0] ?? '')))] });
  await pool.query(
    `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, now())
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`, [key, JSON.stringify(parsed.data)]);
  res.json(parsed.data);
});

// ======================= Uploads (Cloudinary) =======================
admin.post('/uploads/sign', (req, res) => {
  if (!cloudinaryConfigured()) return res.status(503).json({ error: 'cloudinary_not_configured' });
  const folder = z.enum(['portraits', 'documents', 'courses', 'events', 'products', 'gallery']).safeParse(req.body?.folder);
  if (!folder.success) return res.status(400).json({ error: 'validation' });
  res.json(signCloudinaryUpload(`elsawy/${folder.data}`));
});
