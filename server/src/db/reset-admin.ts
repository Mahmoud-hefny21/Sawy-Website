// Usage: npm run admin:reset -- you@example.com "new-password-here"
// Creates the admin if missing, otherwise sets a new password and signs out all sessions.
import { pool } from './pool.js';
import { hashPassword } from '../lib/auth.js';

const [email, password] = process.argv.slice(2);
try {
  if (!email || !password) throw new Error('Usage: npm run admin:reset -- <email> <password>');
  if (password.length < 10) throw new Error('Password must be at least 10 characters');
  const hash = await hashPassword(password);
  const { rows } = await pool.query(
    `INSERT INTO admins (email, password_hash) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash RETURNING id`, [email.trim().toLowerCase(), hash]);
  await pool.query('DELETE FROM sessions WHERE admin_id = $1', [rows[0].id]);
  console.log(`✓ Password set for ${email}`);
} catch (e) {
  console.error('✗', (e as Error).message); process.exitCode = 1;
} finally { await pool.end(); }
