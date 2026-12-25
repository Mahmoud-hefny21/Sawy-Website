import { Link } from '../lib/router';
import { money, num, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import type { Course, Product } from '../lib/types';
import { Img } from './ui';

/** Diploma courses, one compact row each. Hours and price show only when the courses differ; otherwise the page says them once. */
export function CourseRows({ list }: { list: Course[] }) {
  const { lang, t, ar, tr } = useLang();
  const facts = (c: Course) => [c.hours != null && `${num(c.hours, lang)} ${t.hours}`, c.priceUsd != null && money(c.priceUsd, lang)].filter(Boolean).join(ar ? '، ' : ', ');
  const same = list.every((c) => facts(c) === facts(list[0]));
  return (
    <>
      {same && facts(list[0]) && <p className="mb-3 text-sage">{ar ? 'كل مقرر' : 'Each course'}: {facts(list[0])}</p>}
      <ul className="grid sm:grid-cols-2 gap-x-8 border-t border-sand">
        {list.map((c) => (
          <li key={c.slug} className="border-b border-sand"><Link to={`/courses/${c.slug}`} className="group flex items-center gap-4 h-full py-3.5">
            <span className="flex-1">
              <span className="block text-lg leading-snug group-hover:text-bronzedk transition-colors">{tr(c.title)}</span>
              {!same && <span className="block mt-0.5 text-sm text-sage">{facts(c)}</span>}
              {c.overview && <span className="mt-1 text-sm leading-relaxed text-charcoal/75 max-sm:hidden line-clamp-2">{tr(c.overview)}</span>}
            </span>
            <Chevron />
          </Link></li>
        ))}
      </ul>
    </>
  );
}

/** Points forward in the reading direction. */
export const Chevron = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true" className="shrink-0 opacity-60 rtl:-scale-x-100"><path d="M9 5l7 7-7 7" /></svg>
);

/** One BioGeometry level. The level is the heading, because the section title already says BioGeometry. Photo beside the text on phones. */
export function LevelCard({ c }: { c: Course }) {
  const { lang, t, ar, tr } = useLang();
  return (
    <Link to={`/courses/${c.slug}`} className="group grid grid-cols-[2fr_3fr] sm:flex sm:flex-col gap-x-4 h-full overflow-hidden rounded-2xl bg-ivory border border-sand/70 hover:border-bronze transition-colors">
      {c.imageUrl && <Img src={c.imageUrl} alt="" sizes="(min-width: 640px) 33vw, 40vw" className="w-full h-full sm:h-auto sm:aspect-[16/10] object-cover" />}
      <div className="py-4 pe-4 sm:p-6 flex flex-col flex-1">
        <h3 className="text-lg sm:text-xl leading-snug group-hover:text-bronzedk transition-colors">{tr(c.level ?? c.title)}</h3>
        {c.hours != null && <p className="mt-1 text-sm text-sage">{num(c.hours, lang)} {t.hours}</p>}
        {c.overview && <p className="mt-2 sm:mt-3 mb-3 sm:mb-5 text-sm sm:text-[15px] leading-relaxed text-charcoal/75 line-clamp-2 sm:line-clamp-3">{tr(c.overview)}</p>}
        <span className="mt-auto w-fit py-1 text-sm text-bronzedk border-b border-bronze/50 group-hover:border-bronzedk">{ar ? 'تفاصيل المستوى' : 'See this level'}</span>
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
    <ol className={stacked ? 'space-y-5' : 'grid gap-5 md:gap-10 md:auto-cols-fr md:grid-flow-col'}>
      {steps.map((s, i) => (
        <li key={i} className="flex gap-4">
          <span className="h-display text-4xl leading-none text-bronze w-8 shrink-0 tabular-nums" aria-hidden="true">{num(i + 1, lang)}</span>
          <span><span className="block text-lg">{tr(s.title)}</span><span className="block mt-1.5 text-[15px] leading-relaxed text-charcoal/75">{tr(s.text)}</span></span>
        </li>
      ))}
    </ol>
  );
}
