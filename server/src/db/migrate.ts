import { pool } from './pool.js';
import { SCHEMA_SQL } from './schema.js';

try {
  await pool.query(SCHEMA_SQL);
  console.log('✓ Schema is up to date');
} catch (err) {
  console.error('✗ Migration failed:', (err as Error).message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
