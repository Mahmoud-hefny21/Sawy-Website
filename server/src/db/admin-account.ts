import { pool } from './pool.js';
import { hashPassword } from '../lib/auth.js';

/** Creates the admin from ADMIN_EMAIL / ADMIN_PASSWORD if that account doesn't exist yet. */
export async function ensureAdminFromEnv() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) { console.log('ℹ ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin account created'); return; }
  if (password.length < 10) throw new Error('ADMIN_PASSWORD must be at least 10 characters');
  const { rowCount } = await pool.query(
    'INSERT INTO admins (email, name, password_hash) VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING',
    [email, process.env.ADMIN_NAME ?? '', await hashPassword(password)]);
  console.log(rowCount ? `✓ Admin account created: ${email}` : `ℹ Admin account already exists: ${email}`);
}
