// Upserts the initial content. Re-running updates titles/texts but keeps the
// columns you edit later in the database (overview, syllabus, dates, prices you set).
import { pool } from './pool.js';
import { SCHEMA_SQL } from './schema.js';
import { courses, consultations, defaultSettings, events, products, removedEventSlugs } from './seed-data.js';
import { ensureAdminFromEnv } from './admin-account.js';

const j = (v: unknown) => JSON.stringify(v);
const client = await pool.connect();
try {
  await client.query(SCHEMA_SQL);
  await client.query('BEGIN');

  for (const c of courses) {
    await client.query(
      `INSERT INTO courses (slug, program, semester, code, level, title, price_usd, hours, non_medical, sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (slug) DO UPDATE SET program=EXCLUDED.program, semester=EXCLUDED.semester, code=EXCLUDED.code,
         level=EXCLUDED.level, title=EXCLUDED.title, non_medical=EXCLUDED.non_medical, sort=EXCLUDED.sort,
         price_usd=COALESCE(courses.price_usd, EXCLUDED.price_usd), hours=COALESCE(courses.hours, EXCLUDED.hours),
         updated_at=now()`,
      [c.slug, c.program, c.semester, c.code, c.level && j(c.level), j(c.title), c.price_usd, c.hours, c.non_medical, c.sort],
    );
  }
  for (const c of consultations) {
    await client.query(
      `INSERT INTO consultations (slug, basis, title, intro, points, areas, outcomes, note, sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (slug) DO UPDATE SET basis=EXCLUDED.basis, title=EXCLUDED.title, intro=EXCLUDED.intro,
         points=EXCLUDED.points, areas=EXCLUDED.areas, outcomes=EXCLUDED.outcomes, note=EXCLUDED.note, sort=EXCLUDED.sort`,
      [c.slug, c.basis, j(c.title), j(c.intro), j(c.points), j(c.areas), j(c.outcomes), j(c.note), c.sort],
    );
  }
  for (const e of events) {
    await client.query(
      `INSERT INTO events (slug, status, kind, title, sort) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (slug) DO UPDATE SET kind=EXCLUDED.kind, title=EXCLUDED.title`,
      [e.slug, e.status, j(e.kind), j(e.title), e.sort],
    );
  }
  for (const p of products) {
    await client.query(
      `INSERT INTO products (slug, type, related_course_slug, title, sort, is_sample) VALUES ($1,$2,$3,$4,$5,TRUE)
       ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title`,
      [p.slug, p.type, p.related, j(p.title), p.sort],
    );
  }

  await client.query('DELETE FROM events WHERE slug = ANY($1)', [removedEventSlugs]);

  for (const [key, value] of Object.entries(defaultSettings)) {
    await client.query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [key, j(value)]);
  }

  await client.query('COMMIT');
  await ensureAdminFromEnv();
  console.log(`✓ Seeded ${courses.length} courses, ${consultations.length} consultations, ${events.length} events, ${products.length} products`);
} catch (err) {
  await client.query('ROLLBACK');
  console.error('✗ Seed failed:', (err as Error).message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
