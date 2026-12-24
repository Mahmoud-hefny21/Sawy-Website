import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { sendInquiryAlert } from '../lib/integrations.js';

// Stores contact messages and bookings (course, consultation, event) in Neon.
// When RESEND_API_KEY + ALERT_EMAIL_TO are set, the site owner also gets an email alert.
export const inquiries = Router();

const base = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  topic: z.string().trim().regex(/^[a-z0-9-]{1,80}$/),
  consent: z.literal(true),
  locale: z.enum(['ar', 'en']).default('ar'),
  website: z.string().max(0).optional(), // honeypot: real visitors leave it empty
});

const Phone = z.string().trim().regex(/^[+\d][\d\s-]{6,24}$/);
const messageSchema = base.extend({
  phone: Phone.optional().or(z.literal('').transform(() => undefined)),
  message: z.string().trim().min(10).max(5000),
});

const cairoDay = (addDays = 0) => new Date(Date.now() + addDays * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });
const bookingSchema = base.extend({
  phone: Phone, // bookings are confirmed by phone or WhatsApp
  message: z.string().trim().max(5000).default(''),
  attendance: z.enum(['in-person', 'online']),
  preferredDate: z.string().date().refine((d) => d >= cairoDay() && d <= cairoDay(365)).nullable().default(null),
  preferredTime: z.enum(['morning', 'afternoon', 'evening']).nullable().default(null),
});

const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'rate_limited' } });

inquiries.post('/', limiter, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'validation', fields: Object.keys(parsed.error.flatten().fieldErrors) });
  }
  const d = parsed.data;
  const { rows } = await pool.query(
    `INSERT INTO inquiries (name, email, phone, topic, message, locale) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, created_at`,
    [d.name, d.email, d.phone ?? null, d.topic, d.message, d.locale],
  );
  // Email alert to the site owner (only when Resend is configured). Doesn't block the visitor's response.
  void sendInquiryAlert({ name: d.name, email: d.email, phone: d.phone, topic: d.topic, message: d.message });
  res.status(201).json({ id: String(rows[0].id), receivedAt: rows[0].created_at });
});

inquiries.post('/bookings', limiter, async (req, res) => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'validation', fields: Object.keys(parsed.error.flatten().fieldErrors) });
  }
  const d = parsed.data;
  // Only something the website offers right now can be booked
  const { rows: [item] } = await pool.query(
    `SELECT title->>'en' AS title FROM courses WHERE slug = $1 AND published
     UNION ALL SELECT title->>'en' FROM consultations WHERE slug = $1 AND published
     UNION ALL SELECT title->>'en' FROM events WHERE slug = $1 AND published AND status = 'upcoming' AND (starts_at IS NULL OR starts_at >= now())
     LIMIT 1`, [d.topic]);
  if (!item) return res.status(400).json({ error: 'validation', fields: ['topic'] });
  const { rows } = await pool.query(
    `INSERT INTO inquiries (kind, name, email, phone, topic, message, locale, attendance, preferred_date, preferred_time)
     VALUES ('booking',$1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
    [d.name, d.email, d.phone, d.topic, d.message, d.locale, d.attendance, d.preferredDate, d.preferredTime]);
  void sendInquiryAlert({ name: d.name, email: d.email, phone: d.phone, topic: `Booking ${rows[0].id}: ${item.title}`,
    message: [d.attendance, d.preferredDate, d.preferredTime, d.message].filter(Boolean).join('\n') });
  res.status(201).json({ id: String(rows[0].id) });
});
