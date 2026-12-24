import type { ReactNode } from 'react';
import { Link } from '../lib/router';
import { useLang } from '../lib/i18n';
import { sized, srcSet } from '../lib/media';
import type { AsyncState } from '../lib/api';
import type { AboutItem, Basis } from '../lib/types';

/** Proportional geometric motif: circles on a √2 construction with a six-fold rosette. */
export function Geo({ className = '' }: { className?: string }) {
  const petals = [0, 60, 120, 180, 240, 300].map((a) => [200 + 90 * Math.cos((a * Math.PI) / 180), 200 + 90 * Math.sin((a * Math.PI) / 180)]);
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none" stroke="currentColor">
      <g>
        <circle cx="200" cy="200" r="180" strokeWidth=".6" />
        <circle cx="200" cy="200" r="127.3" strokeWidth=".6" />
        <circle cx="200" cy="200" r="90" strokeWidth=".6" />
        {petals.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="90" strokeWidth=".4" opacity=".7" />)}
        <rect x="72.7" y="72.7" width="254.6" height="254.6" strokeWidth=".6" />
        <rect x="72.7" y="72.7" width="254.6" height="254.6" strokeWidth=".6" transform="rotate(45 200 200)" />
        <line x1="20" y1="200" x2="380" y2="200" strokeWidth=".4" />
        <line x1="200" y1="20" x2="200" y2="380" strokeWidth=".4" />
      </g>
      <circle cx="200" cy="200" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Page or section heading. Page titles (h1) also show the other language underneath. */
export function Heading({ ar, en, as = 'h2', light = false, className = 'mb-8 md:mb-10' }: { ar: string; en: string; as?: 'h1' | 'h2'; light?: boolean; className?: string }) {
  const { lang } = useLang();
  const H = as;
  const isAr = lang === 'ar';
  const size = as === 'h1' ? 'text-4xl sm:text-5xl md:text-6xl' : 'text-[1.75rem] sm:text-3xl md:text-[2.5rem]';
  return (
    <div className={className}>
      <H className={`h-display ${size} leading-[1.2] text-balance ${light ? 'text-ivory' : 'text-charcoal'}`}>{isAr ? ar : en}</H>
      {as === 'h1' && (
        <p lang={isAr ? 'en' : 'ar'} dir={isAr ? 'ltr' : 'rtl'} style={{ textAlign: isAr ? 'right' : 'left' }}
          className={`mt-2 text-base md:text-lg text-sage ${isAr ? 'en' : 'font-ar'}`}>{isAr ? en : ar}</p>
      )}
    </div>
  );
}

type BtnProps = { to?: string; children: ReactNode; variant?: 'solid' | 'bronze' | 'outline'; onClick?: () => void;
  type?: 'button' | 'submit'; className?: string; disabled?: boolean };
export function Btn({ to, children, variant = 'solid', onClick, type = 'button', className = '', disabled }: BtnProps) {
  const styles = {
    solid: 'bg-charcoal text-ivory border-charcoal hover:bg-bronze hover:border-bronze',
    bronze: 'bg-bronze text-ivory border-bronze hover:bg-bronzedk hover:border-bronzedk',
    outline: 'border-charcoal/40 text-charcoal hover:border-bronze hover:text-bronze',
  }[variant];
  const cls = `inline-flex items-center justify-center gap-2 min-h-12 px-6 py-3 text-sm tracking-wide transition-colors duration-300 border disabled:opacity-60 disabled:cursor-wait ${styles} ${className}`;
  return to ? <Link to={to} className={cls}>{children}</Link>
    : <button type={type} onClick={onClick} disabled={disabled} className={cls}>{children}</button>;
}

export function Tag({ children, tone = 'sand' }: { children: ReactNode; tone?: 'sand' | 'sage' | 'bronze' }) {
  const c = { sage: 'border-sage/40 text-sage', bronze: 'border-bronze/50 text-bronze', sand: 'border-sand text-charcoal/70' }[tone];
  return <span className={`inline-block text-xs px-2.5 py-1 border ${c}`}>{children}</span>;
}

/** Responsive image: the browser downloads only the size and format it needs. `sizes` = its width on screen. */
export const Img = ({ src, alt = '', sizes = '(min-width: 1024px) 33vw, 100vw', className = '', eager = false }:
  { src: string; alt?: string; sizes?: string; className?: string; eager?: boolean }) => (
  <img src={sized(src, 800)} srcSet={srcSet(src)} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" className={className} />
);

/** Paragraphs separated by blank lines, as typed in the dashboard. */
export const Prose = ({ text, className = '' }: { text: string; className?: string }) => (
  <div className={`space-y-4 leading-relaxed max-w-[70ch] ${className}`}>{text.split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
);

/** Dated entries (CV lines, projects, awards). */
export function Entries({ items }: { items: AboutItem[] }) {
  const { ar } = useLang();
  return (
    <ul className="border-t border-sand/70">
      {items.map((it, k) => (
        <li key={k} className="flex flex-col sm:flex-row gap-1 sm:gap-6 py-4 border-b border-sand/70">
          {items.some((x) => x.year) && <span className={`sm:w-28 shrink-0 text-sm text-bronzedk tabular-nums sm:pt-0.5 ${it.year ? '' : 'max-sm:hidden'}`} dir="ltr" style={{ textAlign: ar ? 'right' : 'left' }}>{it.year}</span>}
          <span className="leading-relaxed max-w-[65ch]">{(ar ? it.ar : it.en) || it.ar || it.en}</span>
        </li>
      ))}
    </ul>
  );
}

export const Notice = ({ tone = 'sage', children }: { tone?: 'sage' | 'bronze'; children: ReactNode }) =>
  <div className={`border-s-2 ${tone === 'bronze' ? 'border-bronze bg-sand/15' : 'border-sage bg-sage/5'} px-4 py-3 text-sm leading-relaxed`}>{children}</div>;

export const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-2.5">
    {items.map((x, i) => (
      <li key={i} className="flex gap-3 leading-relaxed"><span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-bronze shrink-0" /><span>{x}</span></li>
    ))}
  </ul>
);

/** `tight` = less space above, for detail pages that start with a back link. */
export const Section = ({ children, className = '', id, tight = false }: { children: ReactNode; className?: string; id?: string; tight?: boolean }) => (
  <section id={id} className={`px-5 sm:px-8 lg:px-16 ${tight ? 'pt-6 md:pt-10' : 'pt-14 md:pt-20 lg:pt-24'} pb-14 md:pb-20 lg:pb-24 scroll-mt-20 ${className}`}>
    <div className="max-w-6xl mx-auto">{children}</div>
  </section>
);

export function BasisTag({ basis }: { basis: Basis }) {
  const { ar } = useLang();
  const m = {
    evidence: ['منهج قائم على الأدلة', 'Evidence-based method', 'sage'],
    traditional: ['منهج تقليدي وفلسفي', 'Traditional & philosophical method', 'bronze'],
    philosophical: ['مقاربة فلسفية وروحية', 'Philosophical & spiritual approach', 'bronze'],
  }[basis] as [string, string, 'sage' | 'bronze'];
  return <Tag tone={m[2]}>{ar ? m[0] : m[1]}</Tag>;
}

export const BackLink = ({ to }: { to: string }) => {
  const { t, ar } = useLang();
  return <Link to={to} className="inline-flex items-center gap-2 min-h-11 text-sm text-sage hover:text-bronze">{ar ? '→' : '←'} {t.back}</Link>;
};

/** Globe icon button that switches between Arabic and English. */
export function LangToggle({ className = '' }: { className?: string }) {
  const { lang, setLang, t, ar } = useLang();
  return (
    <button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} lang={ar ? 'en' : 'ar'}
      className={`inline-flex items-center gap-1.5 h-11 px-3 rounded-full text-charcoal/80 hover:text-bronze hover:bg-sand/25 transition-colors ${className}`}
      aria-label={ar ? 'Switch to English' : 'التبديل إلى العربية'} title={t.lang}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </svg>
      <span className={`text-sm font-medium ${ar ? 'font-ui' : 'font-ar'}`}>{t.langShort}</span>
    </button>
  );
}

/** Loading / error / empty states for any API-backed block. */
export function Async<T>({ state, children, skeleton = 3, empty }: { state: AsyncState<T>; children: (data: T) => ReactNode; skeleton?: number; empty?: ReactNode }) {
  const { t, ar } = useLang();
  if (state.loading && !state.data) {
    return (
      <div role="status" aria-live="polite" className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <span className="sr-only">{t.loading}</span>
        {Array.from({ length: skeleton }, (_, i) => <div key={i} className="h-40 border border-sand/70 bg-sand/15 animate-pulse" />)}
      </div>
    );
  }
  if (state.error) {
    return (
      <div role="alert" className="border border-sand p-6 flex flex-wrap items-center gap-4 justify-between">
        <span className="text-sm">{state.error.status === 404 ? (ar ? 'المحتوى المطلوب غير موجود.' : 'This item could not be found.') : t.loadError}</span>
        {state.error.status !== 404 && <Btn variant="outline" onClick={state.reload}>{t.retry}</Btn>}
      </div>
    );
  }
  if (state.data === undefined || (Array.isArray(state.data) && state.data.length === 0)) {
    return <>{empty ?? <p className="text-sage">{t.empty}</p>}</>;
  }
  return <>{children(state.data)}</>;
}
