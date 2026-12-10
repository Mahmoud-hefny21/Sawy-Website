import { Router, type Response } from 'express';
import type { ZodTypeAny, z } from 'zod';
import { pool } from '../db/pool.js';

/**
 * Builds list / get / create / update / delete routes for one table.
 * `fields` maps API field names to columns; only those columns can ever be written.
 */
export function crud<S extends ZodTypeAny>(opts: {
  table: string;
  key: 'slug' | 'id';
  schema: S;
  fields: Record<string, { col: string; json?: boolean }>;
  select: string;            // column list for reads, using API names (AS "camelCase")
  order: string;
  allowCreate?: boolean;
  allowDelete?: boolean;
}) {
  const r = Router();
  const { table, key, schema, fields } = opts;
  const keyOk = (v: string) => (key === 'id' ? /^\d{1,10}$/.test(v) : /^[a-z0-9-]{1,80}$/.test(v));
  const bad = (res: Response, err: { issues: Array<{ path: (string | number)[] }> }) =>
    res.status(400).json({ error: 'validation', fields: [...new Set(err.issues.map((i) => String(i.path[0] ?? '')))] });

  const toRow = (data: z.infer<S>) => {
    const cols: string[] = [], vals: unknown[] = [];
    for (const [field, def] of Object.entries(fields)) {
      if (!(field in (data as object))) continue;
      const v = (data as Record<string, unknown>)[field];
      cols.push(def.col);
      vals.push(def.json && v != null ? JSON.stringify(v) : v);
    }
    return { cols, vals };
  };
  const getOne = async (k: string) =>
    (await pool.query(`SELECT ${opts.select} FROM ${table} WHERE ${key} = $1`, [k])).rows[0];

  r.get('/', async (_req, res) => {
    res.json((await pool.query(`SELECT ${opts.select} FROM ${table} ORDER BY ${opts.order}`)).rows);
  });

  r.get('/:key', async (req, res) => {
    if (!keyOk(req.params.key)) return res.status(404).json({ error: 'not_found' });
    const row = await getOne(req.params.key);
    row ? res.json(row) : res.status(404).json({ error: 'not_found' });
  });

  if (opts.allowCreate !== false) {
    r.post('/', async (req, res) => {
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) return bad(res, parsed.error);
      const { cols, vals } = toRow(parsed.data);
      try {
        const { rows } = await pool.query(
          `INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(',')}) RETURNING ${key}`, vals);
        res.status(201).json(await getOne(String(rows[0][key])));
      } catch (e) {
        if ((e as { code?: string }).code === '23505') return res.status(409).json({ error: 'duplicate', fields: ['slug'] });
        throw e;
      }
    });
  }

  r.put('/:key', async (req, res) => {
    if (!keyOk(req.params.key)) return res.status(404).json({ error: 'not_found' });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return bad(res, parsed.error);
    const { cols, vals } = toRow(parsed.data);
    if (!cols.length) return res.status(400).json({ error: 'validation', fields: [] });
    try {
      const { rowCount } = await pool.query(
        `UPDATE ${table} SET ${cols.map((c, i) => `${c} = $${i + 1}`).join(', ')} WHERE ${key} = $${cols.length + 1}`,
        [...vals, req.params.key]);
      if (!rowCount) return res.status(404).json({ error: 'not_found' });
      const newKey = key === 'slug' && (parsed.data as { slug?: string }).slug ? (parsed.data as { slug: string }).slug : req.params.key;
      res.json(await getOne(newKey));
    } catch (e) {
      if ((e as { code?: string }).code === '23505') return res.status(409).json({ error: 'duplicate', fields: ['slug'] });
      throw e;
    }
  });

  if (opts.allowDelete !== false) {
    r.delete('/:key', async (req, res) => {
      if (!keyOk(req.params.key)) return res.status(404).json({ error: 'not_found' });
      const { rowCount } = await pool.query(`DELETE FROM ${table} WHERE ${key} = $1`, [req.params.key]);
      rowCount ? res.status(204).end() : res.status(404).json({ error: 'not_found' });
    });
  }
  return r;
}
