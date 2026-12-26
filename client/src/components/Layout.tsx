import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouter } from '../lib/router';
import { DR_NAV, NAV, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { waLink } from '../lib/media';
import { Btn, Geo, LangToggle, LogoGold } from './ui';

const isActive = (navPath: string, path: string) =>
  navPath === '/' ? path === '/' : path === navPath || path.startsWith(navPath + '/') ||
  (navPath === '/academy' && path.startsWith('/courses/')) || (navPath === '/academic' && path.startsWith('/research/'));
const inDr = (path: string) => DR_NAV.some(([p]) => isActive(p, path));

function Header() {
  const { lang, t, ar, tr } = useLang();
  const name = tr(useSettings().settings.academy.name);
  const { loc } = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [loc.path, lang]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    if (open) addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; removeEventListener('keydown', onKey); };
  }, [open]);

  return (
    <>
    <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur border-b border-sand/60">
      <div className="max-w-[78rem] mx-auto px-4 sm:px-8 xl:px-12 h-(--bar) flex items-center justify-between gap-2 sm:gap-4">
        <Link to="/" className="flex items-center gap-2 sm:gap-3 shrink-0" aria-label={name}>
          <img src="https://res.cloudinary.com/dksecydgj/image/upload/f_auto,q_auto,w_240/elsawy/brand/logo-mark.png" alt="" width="60" height="52" className="h-10 sm:h-[52px] w-auto shrink-0 object-contain" />
          <span className="font-wordmark font-medium text-base min-[360px]:text-lg sm:text-xl whitespace-nowrap">{name}</span>
        </Link>
        <nav className="hidden lg:flex items-center gap-5 xl:gap-8 text-[15px]" aria-label={ar ? 'القائمة الرئيسية' : 'Main'}>
          {NAV.slice(1).map(([p, a, e]) => {
            const active = p === '/about' ? inDr(loc.path) : isActive(p, loc.path);
            return (
              <Link key={p} to={p} aria-current={active ? 'page' : undefined}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap ${active ? 'border-crimson text-charcoal' : 'border-transparent hover:text-bronzedk'}`}>
                {ar ? a : e}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1">
          <LangToggle />
          <span className="hidden sm:block ms-2"><Btn to="/book" className="whitespace-nowrap">{t.enrol}</Btn></span>
          <button className="lg:hidden inline-flex items-center justify-center w-11 h-11 -me-2" onClick={() => setOpen(!open)}
            aria-expanded={open} aria-controls="mnav" aria-label={ar ? (open ? 'إغلاق القائمة' : 'فتح القائمة') : (open ? 'Close menu' : 'Open menu')}>
            <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.4" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>
    </header>

      {/* Rendered outside <header>: its backdrop-filter would otherwise trap this fixed panel */}
      {open && (
        <div id="mnav" className="lg:hidden fixed inset-x-0 top-(--bar) bottom-0 z-30 bg-ivory overflow-y-auto fade">
          <Geo className="absolute -bottom-24 -end-24 w-80 text-bronze/15 pointer-events-none" />
          <nav className="relative px-5 sm:px-8 py-6 max-w-2xl" aria-label={ar ? 'القائمة' : 'Menu'}>
            <ul className="divide-y divide-sand/70 border-y border-sand/70">
              {NAV.map(([p, a, e]) => {
                const active = p === '/about' ? inDr(loc.path) : isActive(p, loc.path);
                return (
                  <li key={p}>
                    <Link to={p} aria-current={active ? 'page' : undefined}
                      className={`flex items-center gap-4 py-4 text-lg ${active ? 'text-bronzedk' : 'hover:text-bronzedk'}`}>
                      {ar ? a : e}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-8 grid sm:grid-cols-2 gap-3">
              <Btn to="/book">{t.enrol}</Btn>
              <Btn to="/consultations" variant="outline">{t.book}</Btn>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}

function Footer() {
  const { t, ar, tr } = useLang();
  const { contact: c, academy } = useSettings().settings;
  const contacts = [
    c.email && { v: c.email, href: `mailto:${c.email}` },
    c.phone && { v: c.phone, href: `tel:${c.phone.replace(/\s/g, '')}` },
    c.whatsapp && { v: `WhatsApp ${c.whatsapp}`, href: waLink(c.whatsapp) },
  ].filter((x): x is { v: string; href: string } => !!x);
  return (
    <footer className="isolate bg-charcoal text-ivory/80 px-5 sm:px-8 lg:px-16 pt-6 md:pt-8 pb-4 md:pb-5 relative overflow-hidden">
      <Geo className="absolute -bottom-32 -end-32 w-72 text-gold/15 pointer-events-none" />
      <div className="max-w-6xl mx-auto relative grid gap-5 md:grid-cols-[auto_1fr] lg:grid-cols-[auto_1fr_auto] md:gap-x-12 items-start">
        <Link to="/" className="flex items-center gap-3 w-fit" aria-label={tr(academy.name)}>
          <LogoGold className="w-16 shrink-0" />
          <span>
            <span className="block font-wordmark font-medium text-xl text-ivory leading-tight">{tr(academy.name)}</span>
            <span className="block text-xs text-gold mt-0.5">{t.name}</span>
          </span>
        </Link>
        {/* On phones the menu at the top already has these */}
        <nav aria-label={ar ? 'روابط التذييل' : 'Footer'} className="max-md:hidden">
          <ul className="grid grid-cols-3 sm:grid-cols-4 gap-x-6 gap-y-0.5 text-sm">
            {[...NAV.slice(1), ...DR_NAV.slice(1)].map(([p, a, e]) => <li key={p}><Link className="inline-block py-1.5 hover:text-gold" to={p}>{ar ? a : e}</Link></li>)}
          </ul>
        </nav>
        <div className="text-sm max-md:flex flex-wrap gap-x-5 gap-y-1 md:space-y-1.5 md:col-span-2 lg:col-span-1">
          {contacts.map((x) => <a key={x.v} href={x.href} dir="ltr" className="block w-fit hover:text-gold">{x.v}</a>)}
          {c.location && <p>{tr(c.location)}</p>}
          {c.social.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1">{c.social.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="hover:text-gold">{s.label}</a>)}</div>
          )}
          <Link to="/book" className="text-gold hover:text-ivory max-md:hidden">{t.enrol}</Link>
        </div>
      </div>
      <div className="max-w-6xl mx-auto mt-4 md:mt-6 pt-3 md:pt-4 border-t border-ivory/15 relative flex flex-wrap items-center justify-between gap-3 text-xs text-ivory/70">
        <p>© {new Date().getFullYear()} {tr(academy.name)}</p>
        <p dir="ltr">
          Designed &amp; developed by{' '}
          <a href="https://www.linkedin.com/in/mahmoud-hefny-1264763b0/" target="_blank" rel="noreferrer"
            className="inline-block py-2 font-medium text-gold underline decoration-gold/40 underline-offset-4 hover:text-ivory hover:decoration-ivory transition-colors">Mahmoud Mohamed Hefny</a>
        </p>
      </div>
    </footer>
  );
}

/** The links between Dr Elsawy's own pages. */
function DrNav() {
  const { ar } = useLang();
  const { loc } = useRouter();
  if (!inDr(loc.path)) return null;
  return (
    <nav aria-label={ar ? 'صفحات د. الصاوي' : 'Dr Elsawy'} className="bg-sand/25 px-5 sm:px-8 lg:px-16">
      <ul className="max-w-6xl mx-auto flex gap-6 sm:gap-8">
        {DR_NAV.map(([p, a, e]) => {
          const active = isActive(p, loc.path);
          return <li key={p}><Link to={p} aria-current={active ? 'page' : undefined} className={`flex items-center h-12 border-b-3 transition-colors ${active ? 'border-crimson font-medium' : 'border-transparent hover:text-bronzedk'}`}>{ar ? a : e}</Link></li>;
        })}
      </ul>
    </nav>
  );
}

/** What stays in place while pages change. */
export function Layout({ children }: { children: ReactNode }) {
  const { ar } = useLang();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:start-2 bg-charcoal text-ivory px-3 py-2 z-50">
        {ar ? 'تخطَّ إلى المحتوى' : 'Skip to content'}
      </a>
      <Header />
      {children}
    </>
  );
}

/** What moves with each page. Fills the screen under the header (--bar and its line). */
export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[calc(100svh-var(--bar)-1px)] flex flex-col">
      <DrNav />
      <main id="main" tabIndex={-1} className="relative isolate overflow-clip flex-1 outline-none">
        {/* The same compass drawing, faint, in the corner of every page */}
        <Geo className="absolute -z-10 -top-28 -end-36 w-96 md:-top-52 md:-end-52 md:w-[44rem] text-bronze/20 pointer-events-none" />
        {children}
      </main>
      <Footer />
    </div>
  );
}
