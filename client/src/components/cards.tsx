import { Link } from '../lib/router';
import { money, num, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import type { Consultation, Course, Product } from '../lib/types';
import { BasisTag, Img } from './ui';

export function CourseCard({ c }: { c: Course }) {
  const { lang, t, tr } = useLang();
  return (
    <Link to={`/courses/${c.slug}`} className="group flex flex-col h-full bg-ivory border border-sand/70 hover:border-bronze transition-colors">
      {c.imageUrl && <Img src={c.imageUrl} alt="" className="w-full aspect-[16/10] object-cover" />}
      <div className="p-5 flex flex-col flex-1">
        {(c.level || c.code) && <p className="text-sm text-bronzedk" dir={c.level ? undefined : 'ltr'}>{c.level ? tr(c.level) : c.code}</p>}
        <h3 className="mt-2 text-lg leading-snug group-hover:text-bronzedk transition-colors">{tr(c.title)}</h3>
        {c.overview && <p className="mt-2 text-sm leading-relaxed text-charcoal/70 line-clamp-3">{tr(c.overview)}</p>}
        {(c.hours != null || c.priceUsd != null) && (
          <p className="mt-auto pt-5 flex justify-between gap-3 text-sm text-sage">
            {c.hours != null && <span>{num(c.hours, lang)} {t.hours}</span>}
            {c.priceUsd != null && <span className="text-bronzedk font-medium">{money(c.priceUsd, lang)}</span>}
          </p>
        )}
      </div>
    </Link>
  );
}

/** Cover image shown whole, with a soft shadow so a book looks like an object. */
export const Cover = ({ p, sizes, className = '' }: { p: Product; sizes?: string; className?: string }) => {
  const { tr } = useLang();
  return p.imageUrl
    ? <Img src={p.imageUrl} alt={tr(p.title)} sizes={sizes} className={`w-full h-auto shadow-[0_18px_40px_-18px_rgb(36_35_33/.55)] ${className}`} />
    : <span className={`grid place-items-center aspect-[3/4] bg-sand/40 p-4 text-center h-display text-xl ${className}`}>{tr(p.title)}</span>;
};

export function ProductCard({ p }: { p: Product }) {
  const { lang, t, ar, tr } = useLang();
  return (
    <Link to={`/shop/${p.slug}`} className="group grid grid-cols-[2fr_3fr] gap-5 sm:gap-8 items-center">
      <Cover p={p} sizes="(min-width: 768px) 18vw, 40vw" />
      <span>
        <span className="block text-xl md:text-2xl leading-snug group-hover:text-bronzedk transition-colors">{tr(p.title)}</span>
        <span className="mt-3 text-[15px] leading-relaxed text-charcoal/75 line-clamp-4 sm:line-clamp-5">{tr(p.description)}</span>
        <span className="block mt-3 text-sm text-sage">{p.priceUsd != null ? money(p.priceUsd, lang) : t.onRequest}</span>
        <span className="inline-block mt-3 py-1 text-bronzedk border-b border-bronze/50 group-hover:border-bronzedk">{ar ? 'اقرأ عن الكتاب' : 'Read about the book'}</span>
      </span>
    </Link>
  );
}

/** How registration works, in order (dashboard: Settings, Academy). */
export function Steps({ stacked = false }: { stacked?: boolean }) {
  const { lang, tr } = useLang();
  const { steps } = useSettings().settings.academy;
  return (
    <ol className={stacked ? 'space-y-7' : 'grid gap-8 md:gap-10 md:auto-cols-fr md:grid-flow-col'}>
      {steps.map((s, i) => (
        <li key={i} className="flex gap-4">
          <span className="h-display text-4xl leading-none text-bronze w-8 shrink-0 tabular-nums" aria-hidden="true">{num(i + 1, lang)}</span>
          <span><span className="block text-lg">{tr(s.title)}</span><span className="block mt-1.5 text-[15px] leading-relaxed text-charcoal/75">{tr(s.text)}</span></span>
        </li>
      ))}
    </ol>
  );
}

export function ConsultCard({ c }: { c: Consultation }) {
  const { tr } = useLang();
  return (
    <Link to={`/consultations#${c.slug}`} className="group flex flex-col border-t-2 border-bronze pt-5">
      <h3 className="text-xl leading-snug group-hover:text-bronzedk transition-colors">{tr(c.title)}</h3>
      <p className="mt-3 mb-5 text-[15px] text-charcoal/75 leading-relaxed">{tr(c.intro)}</p>
      <div className="mt-auto"><BasisTag basis={c.basis} /></div>
    </Link>
  );
}
