import { Router, type Response } from 'express';
import { pool } from '../db/pool.js';
import { IS_UPCOMING } from '../db/schema.js';

// Public, read-only content API. NUMERIC columns are cast to float8 so JSON gets numbers.
export const content = Router();

const SLUG = /^[a-z0-9-]{1,80}$/;
const notFound = (res: Response) => res.status(404).json({ error: 'not_found' });

const COURSE_COLS = `slug, program, semester, code, level, title, overview, syllabus, schedule, format,
  image_url AS "imageUrl", file_url AS "fileUrl", price_usd::float8 AS "priceUsd", hours, non_medical AS "nonMedical"`;

content.get('/courses', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT ${COURSE_COLS} FROM courses WHERE published ORDER BY program DESC, semester NULLS FIRST, sort`,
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

const EVENT_STATUS = `CASE WHEN ${IS_UPCOMING} THEN 'upcoming' ELSE 'past' END`;
const EVENT_COLS = `slug, ${EVENT_STATUS} AS status, kind, title, summary, starts_at AS "startsAt", ends_at AS "endsAt", venue,
  fee_usd::float8 AS "feeUsd", image_url AS "imageUrl"`;

content.get('/events', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT * FROM (SELECT ${EVENT_COLS}, sort FROM events WHERE published) e
     ORDER BY status DESC, "startsAt" NULLS LAST, sort`,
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

content.get('/products', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT ${PRODUCT_COLS} FROM products p LEFT JOIN courses c ON c.slug = p.related_course_slug
     WHERE p.published ORDER BY p.sort`,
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

content.get('/research', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT id, type, status, title, col2, col3, url, authors, summary FROM research_items
     WHERE published ORDER BY type, sort`,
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
