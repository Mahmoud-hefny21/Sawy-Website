import pg from 'pg';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set. Copy server/.env.example to server/.env and add your Neon connection string.');
  process.exit(1);
}

// Neon requires TLS; the connection string carries sslmode=require.
export const pool = new pg.Pool({
  connectionString: url,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

pool.on('error', (err) => console.error('[db] idle client error', err.message));
