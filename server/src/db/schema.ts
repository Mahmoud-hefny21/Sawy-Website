/** SQL test on an events row: announced as upcoming and not over yet (no date yet counts as upcoming). */
export const IS_UPCOMING = `(status = 'upcoming' AND COALESCE(ends_at, starts_at, 'infinity') >= now())`;

// Database schema for Neon (PostgreSQL). Idempotent: safe to run repeatedly.
// Bilingual fields are stored as JSONB: {"ar": "...", "en": "..."}.
export const SCHEMA_SQL = /* sql */ `
CREATE TABLE IF NOT EXISTS courses (
  id           SERIAL PRIMARY KEY,
  slug         TEXT UNIQUE NOT NULL,
  program      TEXT NOT NULL CHECK (program IN ('wisdom-code','biogeometry','noor-maknoon')),
  semester     SMALLINT,
  code         TEXT,
  level        JSONB,
  title        JSONB NOT NULL,
  overview     JSONB,
  syllabus     JSONB NOT NULL DEFAULT '[]'::jsonb,   -- [{ "ar": "...", "en": "..." }]
  price_usd    NUMERIC(10,2),                        -- NULL = pending confirmation
  hours        SMALLINT,
  non_medical  BOOLEAN NOT NULL DEFAULT FALSE,
  sort         INT NOT NULL DEFAULT 0,
  published    BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS consultations (
  id        SERIAL PRIMARY KEY,
  slug      TEXT UNIQUE NOT NULL,
  basis     TEXT NOT NULL CHECK (basis IN ('evidence','traditional','philosophical')),
  title     JSONB NOT NULL,
  intro     JSONB NOT NULL,
  points    JSONB NOT NULL,   -- {"ar": [...], "en": [...]}
  areas     JSONB NOT NULL,
  outcomes  JSONB NOT NULL,
  note      JSONB NOT NULL,
  sort      INT NOT NULL DEFAULT 0,
  published BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS events (
  id         SERIAL PRIMARY KEY,
  slug       TEXT UNIQUE NOT NULL,
  status     TEXT NOT NULL CHECK (status IN ('upcoming','past')),
  kind       JSONB NOT NULL,
  title      JSONB NOT NULL,
  summary    JSONB,
  starts_at  TIMESTAMPTZ,      -- NULL = date pending
  venue      JSONB,
  fee_usd    NUMERIC(10,2),
  sort       INT NOT NULL DEFAULT 0,
  published  BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS products (
  id                  SERIAL PRIMARY KEY,
  slug                TEXT UNIQUE NOT NULL,
  type                TEXT NOT NULL CHECK (type IN ('physical','digital')),
  related_course_slug TEXT REFERENCES courses(slug) ON UPDATE CASCADE ON DELETE SET NULL,
  title               JSONB NOT NULL,
  description         JSONB,
  price_usd           NUMERIC(10,2),
  sort                INT NOT NULL DEFAULT 0,
  published           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS research_items (
  id         SERIAL PRIMARY KEY,
  type       TEXT NOT NULL CHECK (type IN ('teaching','supervision','publication','experiment','collaboration')),
  status     TEXT CHECK (status IN ('completed','ongoing')),
  title      JSONB NOT NULL,
  col2       JSONB,   -- university / degree / venue / methodology / field
  col3       JSONB,   -- level / status / year / stage / period
  url        TEXT,
  authors    JSONB,
  summary    JSONB,   -- abstract only: full papers are never published here
  sort       INT NOT NULL DEFAULT 0,
  published  BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS inquiries (
  id          BIGSERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  phone       TEXT,
  topic       TEXT NOT NULL,
  message     TEXT NOT NULL,
  locale      TEXT NOT NULL DEFAULT 'ar',
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','replied','archived')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Columns added for the admin dashboard (safe on existing databases)
ALTER TABLE courses       ADD COLUMN IF NOT EXISTS schedule  JSONB;
ALTER TABLE courses       ADD COLUMN IF NOT EXISTS format    JSONB;
ALTER TABLE courses       ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE consultations ADD COLUMN IF NOT EXISTS fees      JSONB;
ALTER TABLE events        ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE events        ADD COLUMN IF NOT EXISTS ends_at   TIMESTAMPTZ;
ALTER TABLE products      ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE courses       ADD COLUMN IF NOT EXISTS file_url  TEXT;
ALTER TABLE products      ADD COLUMN IF NOT EXISTS file_url  TEXT;
ALTER TABLE research_items ADD COLUMN IF NOT EXISTS authors JSONB;
ALTER TABLE research_items ADD COLUMN IF NOT EXISTS summary JSONB;
ALTER TABLE products      ADD COLUMN IF NOT EXISTS contents JSONB NOT NULL DEFAULT '[]'::jsonb; -- book chapters: [{ ar, en }]
ALTER TABLE inquiries     ADD COLUMN IF NOT EXISTS notes     TEXT;
ALTER TABLE inquiries     ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- Bookings (course, consultation, event) share the inquiries table; kind tells them apart from plain messages
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS kind           TEXT NOT NULL DEFAULT 'message' CHECK (kind IN ('message','booking'));
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS preferred_date DATE;
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS preferred_time TEXT CHECK (preferred_time IN ('morning','afternoon','evening'));
ALTER TABLE inquiries ADD COLUMN IF NOT EXISTS attendance     TEXT CHECK (attendance IN ('in-person','online'));
ALTER TABLE inquiries DROP CONSTRAINT IF EXISTS inquiries_status_check;
ALTER TABLE inquiries ADD CONSTRAINT inquiries_status_check CHECK (status IN ('new','read','replied','confirmed','cancelled','archived'));

-- CREATE TABLE IF NOT EXISTS doesn't update a CHECK on an existing table
ALTER TABLE courses DROP CONSTRAINT IF EXISTS courses_program_check;
ALTER TABLE courses ADD CONSTRAINT courses_program_check CHECK (program IN ('wisdom-code','biogeometry','noor-maknoon'));

-- Photos and videos shown on the Architecture page ('architecture') and next to the courses
CREATE TABLE IF NOT EXISTS gallery (
  id         SERIAL PRIMARY KEY,
  album      TEXT NOT NULL CHECK (album IN ('architecture','courses','noor-maknoon')),
  image_url  TEXT NOT NULL,          -- for a video: its cover image
  video_url  TEXT,
  caption    JSONB,
  sort       INT NOT NULL DEFAULT 0,
  published  BOOLEAN NOT NULL DEFAULT TRUE
);

-- Site-wide settings: one JSON value per key ('profile', 'about', 'home', 'diploma', 'contact')
CREATE TABLE IF NOT EXISTS settings (
  key        TEXT PRIMARY KEY,
  value      JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admins (
  id            SERIAL PRIMARY KEY,
  email         TEXT UNIQUE NOT NULL,
  name          TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,               -- SHA-256 of the cookie token; the raw token is never stored
  admin_id   INT NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_courses_program ON courses(program, semester, sort);
CREATE INDEX IF NOT EXISTS idx_events_status   ON events(status, starts_at);
CREATE INDEX IF NOT EXISTS idx_gallery_album   ON gallery(album, sort);
CREATE INDEX IF NOT EXISTS idx_research_type   ON research_items(type, sort);
CREATE INDEX IF NOT EXISTS idx_inquiries_new   ON inquiries(status, created_at DESC);
`;
