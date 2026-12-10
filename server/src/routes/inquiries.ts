import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { pool } from '../db/pool.js';
import { sendInquiryAlert } from '../lib/integrations.js';

// Stores contact / consultation / course-interest inquiries in Neon.
// When RESEND_API_KEY + ALERT_EMAIL_TO are set, the site owner also gets an email alert.
export const inquiries = Router();

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,24}$/).optional().or(z.literal('').transform(() => undefined)),
  topic: z.string().trim().regex(/^[a-z0-9-]{1,80}$/),
  message: z.string().trim().min(10).max(5000),
  consent: z.literal(true),
  locale: z.enum(['ar', 'en']).default('ar'),
  website: z.string().max(0).optional(), // honeypot: real visitors leave it empty
});

const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'rate_limited' } });

inquiries.post('/', limiter, async (req, res) => {
  const parsed = schema.safeParse(req.body);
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
