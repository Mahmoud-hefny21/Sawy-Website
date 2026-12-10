import { randomBytes, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import type { NextFunction, Request, Response } from 'express';
import { pool } from '../db/pool.js';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;
const COOKIE = 'admin_session';
const SESSION_DAYS = 7;

// ---- passwords (scrypt, per-password salt) ----
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltHex, keyHex] = stored.split('$');
  if (algo !== 'scrypt' || !saltHex || !keyHex) return false;
  const key = await scrypt(password, Buffer.from(saltHex, 'hex'), 64);
  const expected = Buffer.from(keyHex, 'hex');
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// ---- sessions (random token in an httpOnly cookie, only its hash in the DB) ----
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export async function createSession(res: Response, adminId: number) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await pool.query('INSERT INTO sessions (token_hash, admin_id, expires_at) VALUES ($1,$2,$3)', [sha256(token), adminId, expires]);
  await pool.query('DELETE FROM sessions WHERE expires_at < now()'); // housekeeping
  res.cookie(COOKIE, token, {
    httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production',
    expires, path: '/api',
  });
}

const readCookie = (req: Request): string | undefined => {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return decodeURIComponent(v.join('='));
  }
  return undefined;
};

export async function destroySession(req: Request, res: Response) {
  const token = readCookie(req);
  if (token) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [sha256(token)]);
  res.clearCookie(COOKIE, { path: '/api' });
}

export type AdminUser = { id: number; email: string; name: string };
declare module 'express-serve-static-core' { interface Request { admin?: AdminUser } }

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = readCookie(req);
  if (!token) return res.status(401).json({ error: 'unauthorized' });
  const { rows } = await pool.query<AdminUser>(
    `SELECT a.id, a.email, a.name FROM sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = $1 AND s.expires_at > now()`, [sha256(token)]);
  if (!rows[0]) return res.status(401).json({ error: 'unauthorized' });
  req.admin = rows[0];
  next();
}

/** Blocks cross-site form posts to the admin API (in addition to SameSite=strict cookies). */
export function sameOriginOnly(req: Request, res: Response, next: NextFunction) {
  if (req.method === 'GET' || req.method === 'HEAD') return next();
  const origin = req.headers.origin;
  if (!origin) return next(); // non-browser clients (curl) don't send Origin and can't carry the cookie cross-site
  const allowed = new Set([`${req.protocol}://${req.get('host')}`, ...(process.env.CORS_ORIGIN ?? '').split(',').map((s) => s.trim()).filter(Boolean)]);
  if (!allowed.has(origin)) return res.status(403).json({ error: 'bad_origin' });
  next();
}
