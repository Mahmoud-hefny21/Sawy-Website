import { Link } from '../lib/router';
import { money, num, useLang } from '../lib/i18n';
import type { Course, Product } from '../lib/types';
import { Geo, PH, Tag } from './ui';

export function CourseCard({ c }: { c: Course }) {
  const { lang, t, ar } = useLang();
  return (
    <Link to={`/courses/${c.slug}`} className="group flex flex-col h-full bg-ivory border border-sand/70 p-5 md:p-6 hover:border-bronze hover:-translate-y-0.5 transition duration-300 relative overflow-hidden">
      <Geo className="absolute -top-10 -end-10 w-32 text-sand/40 group-hover:text-bronze/30 transition-colors" />
      <div className="flex justify-between text-xs text-sage relative">
        <span className="font-ui tracking-widest" dir="ltr">{c.code}</span>
        {c.semester != null && <span>{t.semester} {num(c.semester, lang)}</span>}
      </div>
      <h3 className="mt-5 text-lg md:text-xl leading-snug relative flex-1">{c.title[lang]}</h3>
      <p lang={ar ? 'en' : 'ar'} className={`text-sm text-sage mt-1 ${ar ? 'en' : 'font-ar'}`}>{c.title[ar ? 'en' : 'ar']}</p>
      <div className="mt-5 pt-4 border-t border-sand/60 flex justify-between text-sm relative">
        <span>{c.hours != null ? `${num(c.hours, lang)} ${t.hours}` : t.soon}</span>
        <span className="text-bronze font-medium">{c.priceUsd != null ? money(c.priceUsd, lang) : ''}</span>
      </div>
    </Link>
  );
}

export function ProductCard({ p }: { p: Product }) {
  const { lang, t } = useLang();
  return (
    <Link to={`/shop/${p.slug}`} className="group block border border-sand/70 hover:border-bronze transition-colors">
      <PH src={p.imageUrl} alt={p.title[lang]} ratio="aspect-square" />
      <div className="p-4">
        <div className="flex flex-wrap gap-1.5">
          <Tag tone={p.type === 'digital' ? 'sage' : 'sand'}>{p.type === 'digital' ? t.digital : t.physical}</Tag>
          {p.priceUsd == null && <Tag tone="bronze">{t.comingSoon}</Tag>}
        </div>
        <h3 className="mt-3 text-sm md:text-base leading-snug group-hover:text-bronze transition-colors">{p.title[lang]}</h3>
        {p.priceUsd != null && <p className="mt-2 text-sm text-bronze">{money(p.priceUsd, lang)}</p>}
      </div>
    </Link>
  );
}
