# SAWI Academy — Website + Admin Dashboard

Bilingual (Arabic RTL default / English) website of Dr Mohamed Elsawy's academy: courses, a diploma, consultations and booking, with a private admin dashboard.

- **client/** — React 19 + TypeScript + Vite + Tailwind CSS v4 (public site + `/admin` dashboard)
- **server/** — Node.js + Express 5 + TypeScript (REST API, login, uploads)
- **Database** — Neon (PostgreSQL) · **Uploads** — Cloudinary · **Email alerts** — Resend (optional)

---

## 1 · Fill in `server/.env`

The file is already there with every setting listed. Open it in VS Code and fill in:

| Setting | Where to get it |
|---|---|
| `DATABASE_URL` | neon.tech → your project → **Connect** → *Pooled connection* |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Your dashboard login (password ≥ 10 characters) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | cloudinary.com → **Dashboard** → *API Keys* |
| `RESEND_API_KEY`, `ALERT_EMAIL_TO` *(optional)* | resend.com → *API Keys*; your email for new-inquiry alerts |

## 2 · Install and run (Node 20+)

```bash
npm install          # installs client + server
npm run db:seed      # creates tables, loads content, creates your admin account
npm run dev          # website: http://localhost:5252   ·   dashboard: http://localhost:5252/admin
```

`npm run db:seed` is safe to run again: it never overwrites prices, texts or settings you changed in the dashboard.

## 3 · The dashboard (`/admin`)

| Section | What you can do |
|---|---|
| **Overview** | New bookings and messages, latest activity, upcoming events, content that is missing details |
| **Bookings** | Requests from `/book` (course, consultation or event): search, filter, confirm or cancel, ready-written WhatsApp message, private notes, export CSV |
| **Messages** | Contact form messages and book orders: search, filter, mark read/replied/archived, private notes, export CSV, delete |
| **Courses** | Edit every course (diploma, BioGeometry, Noor Maknoon) in Arabic + English: title, overview, syllabus modules (add/reorder), price, hours, schedule, format, image, show/hide. Add new courses |
| **Consultations** | Edit the 3 services: intro, scope, areas, outcomes, professional note, fees |
| **Events** | Create/edit/delete events with date, venue, fee, description, image. Upcoming events become "past" automatically |
| **Books & products** | Create/edit/delete books and products: type, price (empty = "Price on request"), description, chapter list, cover, related course |
| **Photos & video** | Architecture, end-of-course and Noor Maknoon albums: photo or video, caption, order, show/hide. The third Architecture photo, the last Noor Maknoon photo and the first four end-of-course photos appear on the homepage |
| **Academic & Research** | Entries for teaching, thesis supervision, publications, experiments, collaborations. Publications have authors and an abstract (never upload the full paper) |
| **Settings** | Academy name and introduction, registration steps, portrait, CV (PDF), homepage/about introductions, biography, qualifications, appointments, experience, projects, awards, specialisations, homepage sections, diploma text and introduction video, contact details, social links, change password, service status |

Changes appear on the website immediately after **Save**.

**Forgot the password?** `npm run admin:reset -- you@example.com "new-password-here"`

### Security
- Passwords are hashed with scrypt; sessions are random tokens in an httpOnly, SameSite=strict cookie (only a hash is stored in the database), valid 7 days.
- Login is limited to 10 failed attempts per 15 minutes; admin requests from other websites are rejected.
- Changing the password signs out all other devices. The dashboard is hidden from search engines.
- Uploads go straight from the browser to Cloudinary with a server-signed request — the API secret never leaves the server.

## 4 · Production

```bash
npm run build
npm start            # one Node server: website + API + dashboard on PORT (default 4000)
```

Deploy to any Node host (Render, Railway, Fly.io, a VPS). Set the same variables as in `server/.env` in the host's settings, plus `NODE_ENV=production` and `CORS_ORIGIN=https://your-domain.com`. HTTPS is required in production (the login cookie is `secure`).

## Installable app (PWA)

The website can be installed on phones and computers like an app (Chrome/Edge/Android: from the browser menu; iPhone: **Share → Add to Home Screen**).
Visited pages and their content keep working offline. The dashboard is never cached — it always shows live data.
Installing requires HTTPS in production (localhost works for testing). Every build gives the service worker a new version, so visitors get each deploy by themselves.

## Project layout

```
client/src/
  App.tsx                 public routes; /admin loads the dashboard (separate bundle)
  lib/                    api client, i18n, router, settings, types
  components/ pages/      public website
  admin/                  dashboard: AdminApp (login + layout), kit (forms, toasts, dialogs), pages/*
server/src/
  index.ts                Express app
  routes/content.ts       public API (GET)
  routes/inquiries.ts     contact form and bookings (POST)
  routes/admin.ts         dashboard API (login + all sections)
  lib/                    auth, crud helper, validation, Cloudinary + Resend
  db/                     schema, seed, seed-data, admin scripts
```

## Not built yet
- Online payments (course purchase, shop checkout) and student accounts.
