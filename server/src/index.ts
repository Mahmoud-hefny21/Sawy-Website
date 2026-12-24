import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { pool } from './db/pool.js';
import { content } from './routes/content.js';
import { inquiries } from './routes/inquiries.js';
import { admin } from './routes/admin.js';

const app = express();
const PORT = Number(process.env.PORT) || 4000;
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
      mediaSrc: ["'self'", 'https://res.cloudinary.com'],
      connectSrc: ["'self'", 'https://api.cloudinary.com'],
      frameSrc: ["'none'"],
      workerSrc: ["'self'"],
      manifestSrc: ["'self'"],
    },
  },
}));
app.use(cors({ origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5252').split(',').map((s) => s.trim()), credentials: true }));
app.use(express.json({ limit: '200kb' }));

app.get('/api/health', async (_req, res) => {
  try { await pool.query('SELECT 1'); res.json({ ok: true, db: 'up' }); }
  catch { res.status(503).json({ ok: false, db: 'down' }); }
});
app.use('/api', content);
app.use('/api/inquiries', inquiries);
app.use('/api/admin', (_req, res, next) => { res.setHeader('Cache-Control', 'no-store'); next(); }, admin);
app.use('/api', (_req, res) => { res.status(404).json({ error: 'not_found' }); });

// Production: serve the built React app from the same origin.
const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (!process.env.VERCEL && existsSync(clientDist)) { // on Vercel the CDN serves client/dist
  // The service worker and manifest must always be fresh, or visitors could stay on an old version
  app.use(express.static(clientDist, {
    index: false,
    setHeaders: (res, file) => {
      if (/[\\/]assets[\\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // hashed names
      else if (/(sw\.js|manifest\.webmanifest)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
      else res.setHeader('Cache-Control', isProd ? 'public, max-age=86400' : 'no-cache');
    },
  }));
  app.get(/^(?!\/api).*/, (_req, res) => { res.setHeader('Cache-Control', 'no-cache'); res.sendFile(path.join(clientDist, 'index.html')); });
}

app.use((err: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json' });
  console.error('[api]', err);
  res.status(err.status ?? 500).json({ error: 'server_error' });
});

if (!process.env.VERCEL) app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
export default app; // Vercel runs it as a function (api/index.mjs)
