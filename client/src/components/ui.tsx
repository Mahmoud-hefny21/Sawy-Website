import type { CSSProperties, ReactNode } from 'react';
import { Link } from '../lib/router';
import { pad, useLang } from '../lib/i18n';
import type { AsyncState } from '../lib/api';
import type { Basis } from '../lib/types';

/** Proportional geometric motif: circles on a √2 construction with a six-fold rosette. */
export function Geo({ className = '', spin = false }: { className?: string; spin?: boolean }) {
  const petals = [0, 60, 120, 180, 240, 300].map((a) => [200 + 90 * Math.cos((a * Math.PI) / 180), 200 + 90 * Math.sin((a * Math.PI) / 180)]);
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none" stroke="currentColor">
      <g className={spin ? 'spin-slow' : ''}>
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

/** Numbered heading: main language on top, the other language as a subtitle below, both on the reading side. */
export function Heading({ n, ar, en, as = 'h2', light = false, className = '' }: { n?: number; ar: string; en: string; as?: 'h1' | 'h2' | 'h3'; light?: boolean; className?: string }) {
  const { lang } = useLang();
  const H = as;
  const isAr = lang === 'ar';
  const size = as === 'h1' ? 'text-4xl sm:text-5xl md:text-6xl' : 'text-[1.75rem] sm:text-3xl md:text-[2.5rem]';
  return (
    <div className={`mb-8 md:mb-10 ${className}`}>
      {n != null && (
        <div className="flex items-center gap-3 mb-3">
          <span className={`${light ? 'text-sand' : 'text-crimson'} font-ui text-sm tracking-widest tabular-nums`}>{pad(n, lang)}</span>
          <span className="h-px w-12 bg-bronze/60" />
        </div>
      )}
      <H className={`h-display ${size} leading-[1.15] text-balance ${light ? 'text-ivory' : 'text-charcoal'}`}>{isAr ? ar : en}</H>
      <p lang={isAr ? 'en' : 'ar'} dir={isAr ? 'ltr' : 'rtl'} style={{ textAlign: isAr ? 'right' : 'left' }}
        className={`mt-1.5 text-base md:text-lg ${isAr ? 'en' : 'font-ar'} ${light ? 'text-sand' : 'text-sage'}`}>{isAr ? en : ar}</p>
      {as === 'h1' && <span className="block w-10 h-0.5 bg-crimson mt-4" aria-hidden="true" />}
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

/** Image frame: shows the image when given, otherwise a quiet geometric pattern (no text). */
export function PH({ src, alt = '', ratio = 'aspect-[4/3]', className = '' }: { src?: string | null; alt?: string; ratio?: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`${ratio} ${className} w-full object-cover`} />;
  return (
    <div className={`${ratio} ${className} relative overflow-hidden bg-sand/20 flex items-center justify-center`} aria-hidden="true">
      <Geo className="absolute w-[70%] max-w-[260px] text-bronze/25" />
    </div>
  );
}

/** Placeholder inside the portrait arch: an architectural drawing that sketches itself, then slowly breathes. */
function ArchMotif() {
  const c = [150, 200] as const;
  const petals = [0, 60, 120, 180, 240, 300].map((a) => [c[0] + 55 * Math.cos((a * Math.PI) / 180), c[1] + 55 * Math.sin((a * Math.PI) / 180)]);
  const d = (s: number) => ({ '--d': `${s}s` }) as CSSProperties;
  return (
    <svg viewBox="0 0 300 400" className="absolute inset-0 w-full h-full text-bronze" aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round">
      {/* 1. construction lines */}
      <g strokeWidth=".5" opacity=".45">
        <line className="draw" style={d(0)} pathLength={1} x1="150" y1="20" x2="150" y2="395" />
        <line className="draw" style={d(.2)} pathLength={1} x1="20" y1="200" x2="280" y2="200" />
        <line className="draw" style={d(.4)} pathLength={1} x1="30" y1="310" x2="270" y2="310" />
      </g>
      {/* 2. compass circle and rosette, turning slowly once drawn */}
      <g className="spin-rev" strokeWidth=".7" opacity=".55">
        <circle className="draw" style={d(.6)} pathLength={1} cx={c[0]} cy={c[1]} r="110" />
        <circle className="draw" style={d(.9)} pathLength={1} cx={c[0]} cy={c[1]} r="55" />
        {petals.map(([x, y], i) => <circle key={i} className="draw" style={d(1.1 + i * .15)} pathLength={1} cx={x} cy={y} r="55" strokeWidth=".5" />)}
      </g>
      {/* 3. two squares: the 8-point star */}
      <g strokeWidth=".6" opacity=".5">
        <rect className="draw" style={d(2)} pathLength={1} x="72.2" y="122.2" width="155.6" height="155.6" />
        <rect className="draw" style={d(2.2)} pathLength={1} x="72.2" y="122.2" width="155.6" height="155.6" transform="rotate(45 150 200)" />
      </g>
      {/* 4. inner arch with columns, echoing the frame */}
      <g strokeWidth=".9" opacity=".7">
        <path className="draw" style={d(2.6)} pathLength={1} d="M70 395 V200 A80 80 0 0 1 230 200 V395" />
        <path className="draw" style={d(3)} pathLength={1} d="M88 395 V205 M212 395 V205 M70 200 H88 M212 200 H230" />
      </g>
      {/* 5. the centre point, in the logo red */}
      <circle className="pulse" style={{ animationDelay: '3.4s, 3.4s' }} cx={c[0]} cy={c[1]} r="2.6" fill="var(--color-crimson)" stroke="none" />
    </svg>
  );
}

/** Portrait in an arch. Until a photo is uploaded in the dashboard it shows an architectural monogram. */
export function Portrait({ src, className = '' }: { src: string | null; className?: string }) {
  const { t } = useLang();
  return (
    <div className={`relative aspect-[3/4] rounded-t-full overflow-hidden border border-bronze/50 bg-sand/25 ${className}`}>
      {src ? <img src={src} alt={t.name} className="absolute inset-0 w-full h-full object-cover" /> : (
        <div className="absolute inset-0 flex flex-col items-center justify-center" role="img" aria-label={t.name}>
          <ArchMotif />
          <span className="relative fade font-display text-6xl md:text-7xl tracking-[.08em] text-bronze/80 select-none" style={{ animationDelay: '3.6s' }} dir="ltr">ME</span>
        </div>
      )}
    </div>
  );
}

/** Quiet "to be announced" text for values that are not confirmed yet. */
export const Pending = ({ children }: { children?: ReactNode }) => {
  const { t } = useLang();
  return <span className="text-sm text-sage/90 italic">{children ?? t.soon}</span>;
};

export const Notice = ({ tone = 'sage', children }: { tone?: 'sage' | 'bronze'; children: ReactNode }) =>
  <div className={`border-s-2 ${tone === 'bronze' ? 'border-bronze bg-sand/15' : 'border-sage bg-sage/5'} px-4 py-3 text-sm leading-relaxed`}>{children}</div>;

/** Elegant empty state for sections whose content is not published yet. */
export const ComingSoon = ({ children }: { children: ReactNode }) => (
  <div className="relative overflow-hidden border border-sand/80 px-6 py-8 md:px-8 flex items-center gap-5 bg-ivory">
    <Geo className="w-12 h-12 shrink-0 text-bronze/60" />
    <p className="text-sm md:text-base text-charcoal/70 leading-relaxed">{children}</p>
  </div>
);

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
    return <>{empty ?? <ComingSoon>{t.empty}</ComingSoon>}</>;
  }
  return <>{children(state.data)}</>;
}
