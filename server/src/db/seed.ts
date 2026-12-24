// Adds the starting content to an empty database. Rows that already exist are never changed.
import { pool } from './pool.js';
import { SCHEMA_SQL } from './schema.js';
import { courses, consultations, defaultSettings } from './seed-data.js';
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
       ON CONFLICT (slug) DO NOTHING`,
      [c.slug, c.program, c.semester, c.code, c.level && j(c.level), j(c.title), c.price_usd, c.hours, c.non_medical, c.sort],
    );
  }
  for (const c of consultations) {
    await client.query(
      `INSERT INTO consultations (slug, basis, title, intro, points, areas, outcomes, note, sort)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (slug) DO NOTHING`,
      [c.slug, c.basis, j(c.title), j(c.intro), j(c.points), j(c.areas), j(c.outcomes), j(c.note), c.sort],
    );
  }
  for (const [key, value] of Object.entries(defaultSettings)) {
    await client.query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [key, j(value)]);
  }

  await client.query('COMMIT');
  await ensureAdminFromEnv();
  console.log(`✓ Seeded ${courses.length} courses, ${consultations.length} consultations`);
} catch (err) {
  await client.query('ROLLBACK');
  console.error('✗ Seed failed:', (err as Error).message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
