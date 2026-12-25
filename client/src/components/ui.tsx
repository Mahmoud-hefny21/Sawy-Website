import { useEffect, useRef } from 'react';
import type { AnchorHTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Link } from '../lib/router';
import { num, useLang } from '../lib/i18n';
import { sized, srcSet } from '../lib/media';
import type { AsyncState } from '../lib/api';
import type { AboutItem, Basis, Course } from '../lib/types';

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

/** Each programme's emblem is drawn from its own structure: a petal per module of the short course, a nested form per level,
    and a star with a point per diploma course. `lit` marks courses on the star (from, to). */
export function Figure({ program, n, lit, className = '' }: { program: Course['program']; n: number; lit?: [from: number, to: number]; className?: string }) {
  const at = (i: number, of: number, r: number) => { const a = (i / of) * 2 * Math.PI - Math.PI / 2; return [200 + r * Math.cos(a), 200 + r * Math.sin(a)]; };
  const ring = (r: number) => <circle cx="200" cy="200" r={r} pathLength="1" />;
  const line = (a: number[], b: number[]) => <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} pathLength="1" />;
  const all = Array.from({ length: n }, (_, i) => i);
  return (
    <svg viewBox="0 0 400 400" className={`draw ${className}`} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
      {program === 'noor-maknoon' && <>{ring(180)}{ring(28)}{all.map((i) => { const [cx, cy] = at(i, n, 76); return <g key={i}><circle cx={cx} cy={cy} r="76" pathLength="1" />{line(at(i, n, 152), at(i, n, 180))}</g>; })}</>}
      {program === 'biogeometry' && all.map((i) => { const r = 180 * 0.62 ** (n - 1 - i); return <g key={i}>{ring(r)}<polygon points={Array.from({ length: i + 3 }, (_, k) => at(k, i + 3, r).join()).join(' ')} pathLength="1" /></g>; })}
      {program === 'wisdom-code' && <>{ring(150)}{all.map((i) => {
        const on = !lit || (i >= lit[0] && i < lit[1]), [cx, cy] = at(i, n, 172);
        return <g key={i} className="transition-opacity duration-500" opacity={on ? 1 : 0.28} strokeWidth={lit && on ? 3.5 : undefined}>{line(at(i, n, 150), at(i + Math.round(n * 3 / 8), n, 150))}<circle cx={cx} cy={cy} r="7" pathLength="1" fill={lit && on ? 'currentColor' : 'none'} /></g>;
      })}</>}
    </svg>
  );
}

/** The academy's gold logo on a clear background, for midnight grounds (its lettering is white). */
export const LogoGold = ({ className = '' }: { className?: string }) => (
  <img src="/logo-gold.webp" alt="" width="320" height="349" className={`h-auto ${className}`} />
);

/** Page or section heading. Page titles (h1) also show the other language underneath. */
export function Heading({ ar, en, as = 'h2', className = 'mb-6 md:mb-8' }: { ar: string; en: string; as?: 'h1' | 'h2'; className?: string }) {
  const { lang } = useLang();
  const H = as;
  const isAr = lang === 'ar';
  const size = as === 'h1' ? 'text-3xl sm:text-4xl md:text-5xl' : 'text-2xl md:text-3xl';
  return (
    <div className={className}>
      <H className={`h-display ${size} leading-[1.25] text-balance`}>{isAr ? ar : en}</H>
      {as === 'h1' && (
        <p lang={isAr ? 'en' : 'ar'} dir={isAr ? 'ltr' : 'rtl'} style={{ textAlign: isAr ? 'right' : 'left' }}
          className="mt-1.5 text-sage">{isAr ? en : ar}</p>
      )}
    </div>
  );
}

/** `to` = a page of this site, `href` = a file or another site (opens in a new tab), neither = a button. */
type BtnProps = { to?: string; href?: string; children: ReactNode; variant?: 'solid' | 'gold' | 'outline' | 'ghost'; onClick?: () => void;
  type?: 'button' | 'submit'; className?: string; disabled?: boolean };
export function Btn({ to, href, children, variant = 'solid', onClick, type = 'button', className = '', disabled }: BtnProps) {
  const styles = {
    solid: 'bg-charcoal text-ivory border-charcoal hover:bg-bronzedk hover:border-bronzedk',
    gold: 'bg-gold text-charcoal border-gold hover:bg-ivory hover:border-ivory',
    ghost: 'border-ivory/40 text-ivory hover:border-gold hover:text-gold', // on midnight
    outline: 'border-charcoal/40 text-charcoal hover:border-bronzedk hover:text-bronzedk',
  }[variant];
  const cls = `inline-flex items-center justify-center gap-2 min-h-12 px-4 sm:px-6 py-3 rounded-lg text-sm font-medium tracking-wide transition-colors duration-300 border disabled:opacity-60 disabled:cursor-wait ${styles} ${className}`;
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={cls}>{children}</a>;
  return to ? <Link to={to} className={cls}>{children}</Link>
    : <button type={type} onClick={onClick} disabled={disabled} className={cls}>{children}</button>;
}

/** Underlined link that stands on its own line. */
export const TextLink = ({ className = '', ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) =>
  <Link className={`inline-block py-1 text-bronzedk border-b border-bronze/50 hover:border-bronzedk ${className}`} {...rest} />;

/** Tabs with their panel. They scroll sideways on small screens instead of wrapping into a tall block. */
export function Tabs({ label, tabs, active, onChange, children }: { label: string; tabs: Array<[id: string, text: string, count?: number]>; active: string; onChange: (id: string) => void; children: ReactNode }) {
  const { lang, ar } = useLang();
  const bar = useRef<HTMLDivElement>(null);
  // A link can open a tab that is off the side of a phone screen: bring it into view
  useEffect(() => {
    const box = bar.current!.getBoundingClientRect(), tab = bar.current!.querySelector('[aria-selected=true]')!.getBoundingClientRect();
    bar.current!.scrollBy({ left: tab.left + tab.width / 2 - (box.left + box.width / 2) });
  }, [active, lang]);
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: ar ? 1 : -1, ArrowRight: ar ? -1 : 1 }[e.key];
    if (!step) return;
    const [id] = tabs[(tabs.findIndex(([x]) => x === active) + step + tabs.length) % tabs.length];
    onChange(id);
    document.getElementById(`tab-${id}`)?.focus();
  };
  return (
    <>
      <div ref={bar} className="-mx-5 sm:mx-0 px-5 sm:px-0 overflow-x-auto border-b border-sand">
        <div role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex gap-1 w-max">
          {tabs.map(([id, text, count]) => (
            <button key={id} role="tab" id={`tab-${id}`} aria-selected={active === id} aria-controls="tab-panel" tabIndex={active === id ? 0 : -1} onClick={() => onChange(id)}
              className={`px-3 sm:px-4 min-h-12 whitespace-nowrap border-b-3 transition-colors ${active === id ? 'border-crimson font-medium' : 'border-transparent hover:text-bronzedk'}`}>
              {text}{count != null && <span className="ms-1.5 text-sm text-sage tabular-nums">{num(count, lang)}</span>}
            </button>
          ))}
        </div>
      </div>
      <div key={active} id="tab-panel" role="tabpanel" aria-labelledby={`tab-${active}`} className="fade pt-6 md:pt-8">{children}</div>
    </>
  );
}

/** A row that opens to show what is inside. Folds with the same `group` close each other, so the page stays short. */
export const Fold = ({ title, group, children }: { title: string; group?: string; children: ReactNode }) => (
  <details name={group} className="group/fold border-b border-sand">
    <summary className="flex items-center gap-4 py-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden hover:text-bronzedk transition-colors">
      <span className="flex-1">
        <span className="block h-display text-lg md:text-xl">{title}</span>
      </span>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true" className="shrink-0 text-bronzedk transition-transform group-open/fold:rotate-45"><path d="M12 4v16M4 12h16" /></svg>
    </summary>
    <div className="pt-1 pb-6">{children}</div>
  </details>
);

/** One choice out of a few that narrows a list. */
export const Filter = <T extends string>({ label, value, onChange, options, className = 'flex flex-wrap' }: { label: string; value: T; onChange: (v: T) => void; options: Array<[T, string]>; className?: string }) => (
  <div className={`${className} gap-2 mb-6`} role="group" aria-label={label}>
    {options.map(([k, text]) => (
      <button key={k} aria-pressed={value === k} onClick={() => onChange(k)}
        className={`px-4 min-h-11 rounded-lg text-sm border transition-colors ${value === k ? 'bg-charcoal text-ivory border-charcoal' : 'border-sand hover:border-bronze'}`}>{text}</button>
    ))}
  </div>
);

export function Tag({ children, tone = 'sand' }: { children: ReactNode; tone?: 'sand' | 'sage' | 'bronze' }) {
  const c = { sage: 'border-sage/40 text-sage', bronze: 'border-bronze/50 text-bronzedk', sand: 'border-sand text-charcoal/70' }[tone];
  return <span className={`inline-block text-xs px-2.5 py-1 rounded-md border ${c}`}>{children}</span>;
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
  const { ar, lang } = useLang();
  // "2010 –" is an open period; a finished one stays in reading order in both languages
  const years = (y = '') => /[–-]\s*$/.test(y) ? `${ar ? 'منذ' : 'Since'} ${num(y.replace(/\s*[–-]\s*$/, ''), lang)}` : num(y.replace(/\s*[–-]\s*/, ar ? ' إلى ' : '–'), lang);
  return (
    <ul className="border-t border-sand/70">
      {items.map((it, k) => (
        <li key={k} className="flex flex-col sm:flex-row gap-1 sm:gap-6 py-4 border-b border-sand/70">
          {items.some((x) => x.year) && <span className={`sm:w-28 shrink-0 text-sm text-bronzedk tabular-nums sm:pt-0.5 ${it.year ? '' : 'max-sm:hidden'}`}>{years(it.year)}</span>}
          <span className="leading-relaxed max-w-[65ch]">{(ar ? it.ar : it.en) || it.ar || it.en}</span>
        </li>
      ))}
    </ul>
  );
}

export const Notice = ({ tone = 'sage', children }: { tone?: 'sage' | 'bronze'; children: ReactNode }) =>
  <div className={`border-s-2 ${tone === 'bronze' ? 'border-bronze bg-sand/15' : 'border-sage bg-sage/5'} rounded-e-lg px-4 py-3 text-sm leading-relaxed`}>{children}</div>;

export const Bullets = ({ items }: { items: string[] }) => (
  <ul className="space-y-2.5">
    {items.map((x, i) => (
      <li key={i} className="flex gap-3 leading-relaxed"><span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-bronze shrink-0" /><span>{x}</span></li>
    ))}
  </ul>
);

/** `tight` = less space above (after a back link or a page heading). `flush` = no space below (the next section continues it). */
export const Section = ({ children, className = '', id, tight = false, flush = false }: { children: ReactNode; className?: string; id?: string; tight?: boolean; flush?: boolean }) => (
  <section id={id} className={`px-5 sm:px-8 lg:px-16 ${tight ? 'pt-3 md:pt-5' : 'pt-9 md:pt-12'} ${flush ? '' : 'pb-10 md:pb-14'} scroll-mt-20 ${className}`}>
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

/** Says where it goes, for visitors who arrived from a search or a shared link. */
export const BackLink = ({ to, children }: { to: string; children: string }) => {
  const { ar } = useLang();
  return <Link to={to} className="inline-flex items-center gap-2 min-h-11 text-sm text-sage hover:text-bronzedk"><span aria-hidden="true">{ar ? '→' : '←'}</span> {children}</Link>;
};

/** Globe icon button that switches between Arabic and English. */
export function LangToggle({ className = '' }: { className?: string }) {
  const { lang, setLang, t, ar } = useLang();
  return (
    <button onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} lang={ar ? 'en' : 'ar'}
      className={`inline-flex items-center gap-1.5 h-11 px-2 sm:px-3 rounded-full text-charcoal/80 hover:text-bronzedk hover:bg-sand/25 transition-colors ${className}`}
      aria-label={ar ? 'Switch to English' : 'التبديل إلى العربية'} title={t.lang}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
        <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
      </svg>
      <span className="text-sm font-medium">{t.langShort}</span>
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
        {Array.from({ length: skeleton }, (_, i) => <div key={i} className="h-40 rounded-2xl border border-sand/70 bg-sand/15 animate-pulse" />)}
      </div>
    );
  }
  if (state.error) {
    return (
      <div role="alert" className="border border-sand rounded-2xl bg-ivory text-charcoal p-6 flex flex-wrap items-center gap-4 justify-between">
        <span className="text-sm">{state.error.status === 404 ? (ar ? 'المحتوى المطلوب غير موجود.' : 'This item could not be found.') : t.loadError}</span>
        {state.error.status !== 404 && <Btn variant="outline" onClick={state.reload}>{t.retry}</Btn>}
      </div>
    );
  }
  if (state.data === undefined || (Array.isArray(state.data) && state.data.length === 0)) {
    return <>{empty ?? <p className="opacity-75">{t.empty}</p>}</>;
  }
  return <>{children(state.data)}</>;
}
