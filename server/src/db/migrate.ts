// Runs automatically on every deploy (vercel.json) and before `npm run dev`:
// brings the schema up to date and creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD. Never touches content.
import { pool } from './pool.js';
import { SCHEMA_SQL } from './schema.js';
import { ensureAdminFromEnv } from './admin-account.js';

try {
  await pool.query(SCHEMA_SQL);
  console.log('✓ Schema is up to date');
  // A bad admin setting must not block a deploy: warn and carry on
  await ensureAdminFromEnv().catch((err) => console.warn('⚠ Admin not created:', (err as Error).message));
} catch (err) {
  console.error('✗ Migration failed:', (err as Error).message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
