import { z } from 'zod';

// Shared zod building blocks for the admin API.
const text = (max: number) => z.string().trim().max(max);

export const I18n = (max = 300) => z.object({ ar: text(max), en: text(max) });
/** Optional bilingual text: both sides empty → null. */
export const I18nOpt = (max = 5000) =>
  z.object({ ar: text(max), en: text(max) }).nullable().optional()
    .transform((v) => (v && (v.ar || v.en) ? v : null));
export const I18nList = (max = 400) =>
  z.object({ ar: z.array(text(max)).max(40), en: z.array(text(max)).max(40) })
    .transform((v) => ({ ar: v.ar.filter(Boolean), en: v.en.filter(Boolean) }));

export const Slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'slug').max(80);
export const Url = z.string().trim().url().max(600).refine((u) => /^https?:\/\//.test(u), 'url')
  .nullable().optional().or(z.literal('').transform(() => null)).transform((v) => v ?? null);
export const Money = z.coerce.number().min(0).max(1_000_000).nullable().optional()
  .or(z.literal('').transform(() => null)).transform((v) => v ?? null);
export const IntOpt = (max: number) => z.coerce.number().int().min(0).max(max).nullable().optional()
  .or(z.literal('').transform(() => null)).transform((v) => v ?? null);
export const DateOpt = z.string().datetime({ offset: true }).nullable().optional()
  .or(z.literal('').transform(() => null)).transform((v) => v ?? null);

export const AboutItem = z.object({ year: text(40).optional().default(''), ar: text(600), en: text(600) });
