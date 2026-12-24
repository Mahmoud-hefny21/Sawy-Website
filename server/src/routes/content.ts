import { Router, type Request, type Response } from 'express';
import { pool } from '../db/pool.js';

// Public, read-only content API. NUMERIC columns are cast to float8 so JSON gets numbers.
export const content = Router();

const SLUG = /^[a-z0-9-]{1,80}$/;
const notFound = (res: Response) => res.status(404).json({ error: 'not_found' });
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]): T | undefined =>
  typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;

const COURSE_COLS = `slug, program, semester, code, level, title, overview, syllabus, schedule, format,
  image_url AS "imageUrl", file_url AS "fileUrl", price_usd::float8 AS "priceUsd", hours, non_medical AS "nonMedical"`;

content.get('/courses', async (req: Request, res: Response) => {
  const program = oneOf(req.query.program, ['wisdom-code', 'biogeometry', 'noor-maknoon'] as const);
  const { rows } = await pool.query(
    `SELECT ${COURSE_COLS} FROM courses WHERE published AND ($1::text IS NULL OR program = $1)
     ORDER BY program DESC, semester NULLS FIRST, sort`,
    [program ?? null],
  );
  res.json(rows);
});

content.get('/courses/:slug', async (req, res) => {
  if (!SLUG.test(req.params.slug)) return notFound(res);
  const { rows } = await pool.query(`SELECT ${COURSE_COLS} FROM courses WHERE published AND slug = $1`, [req.params.slug]);
  rows[0] ? res.json(rows[0]) : notFound(res);
});

content.get('/consultations', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT slug, basis, title, intro, points, areas, outcomes, note, fees FROM consultations WHERE published ORDER BY sort`,
  );
  res.json(rows);
});

// An "upcoming" event whose date has passed is shown as past automatically.
const EVENT_STATUS = `CASE WHEN status = 'upcoming' AND COALESCE(ends_at, starts_at) < now() THEN 'past' ELSE status END`;
const EVENT_COLS = `slug, ${EVENT_STATUS} AS status, kind, title, summary, starts_at AS "startsAt", ends_at AS "endsAt", venue,
  fee_usd::float8 AS "feeUsd", image_url AS "imageUrl"`;

content.get('/events', async (req, res) => {
  const status = oneOf(req.query.status, ['upcoming', 'past'] as const);
  const { rows } = await pool.query(
    `SELECT * FROM (SELECT ${EVENT_COLS}, sort FROM events WHERE published) e WHERE ($1::text IS NULL OR status = $1)
     ORDER BY status DESC, "startsAt" NULLS LAST, sort`,
    [status ?? null],
  );
  res.json(rows);
});

content.get('/events/:slug', async (req, res) => {
  if (!SLUG.test(req.params.slug)) return notFound(res);
  const { rows } = await pool.query(`SELECT ${EVENT_COLS} FROM events WHERE published AND slug = $1`, [req.params.slug]);
  rows[0] ? res.json(rows[0]) : notFound(res);
});

const PRODUCT_COLS = `p.slug, p.type, p.title, p.description, p.contents, p.price_usd::float8 AS "priceUsd", p.image_url AS "imageUrl", p.file_url AS "fileUrl",
  CASE WHEN c.slug IS NULL THEN NULL ELSE json_build_object('slug', c.slug, 'title', c.title) END AS "relatedCourse"`;

content.get('/products', async (req, res) => {
  const type = oneOf(req.query.type, ['physical', 'digital'] as const);
  const { rows } = await pool.query(
    `SELECT ${PRODUCT_COLS} FROM products p LEFT JOIN courses c ON c.slug = p.related_course_slug
     WHERE p.published AND ($1::text IS NULL OR p.type = $1) ORDER BY p.sort`,
    [type ?? null],
  );
  res.json(rows);
});

content.get('/products/:slug', async (req, res) => {
  if (!SLUG.test(req.params.slug)) return notFound(res);
  const { rows } = await pool.query(
    `SELECT ${PRODUCT_COLS} FROM products p LEFT JOIN courses c ON c.slug = p.related_course_slug
     WHERE p.published AND p.slug = $1`,
    [req.params.slug],
  );
  rows[0] ? res.json(rows[0]) : notFound(res);
});

content.get('/research', async (req, res) => {
  const type = oneOf(req.query.type, ['teaching', 'supervision', 'publication', 'experiment', 'collaboration'] as const);
  const { rows } = await pool.query(
    `SELECT id, type, status, title, col2, col3, url, authors, summary FROM research_items
     WHERE published AND ($1::text IS NULL OR type = $1) ORDER BY type, sort`,
    [type ?? null],
  );
  res.json(rows);
});

content.get('/gallery', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, album, image_url AS "imageUrl", video_url AS "videoUrl", caption FROM gallery WHERE published ORDER BY album, sort, id`);
  res.json(rows);
});

// Public site settings (homepage and about texts, diploma, contact details)
content.get('/settings', async (_req, res) => {
  const { rows } = await pool.query(`SELECT key, value FROM settings WHERE key IN ('profile','about','home','diploma','contact','academy')`);
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});
