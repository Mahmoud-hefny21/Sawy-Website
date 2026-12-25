import { lazy, Suspense, useLayoutEffect, useRef, type ReactNode } from 'react';
import { SettingsProvider, useSettings } from './lib/settings';
import { clearContentCache } from './lib/api';
import { LangProvider, useLang } from './lib/i18n';
import { match, PageRouter, RouterProvider, useRouter, useStack, type Entry } from './lib/router';
import { useSwipeBack } from './lib/swipe';
import { Layout, PageFrame } from './components/Layout';
import { Btn, Geo, Heading, Section } from './components/ui';
import Home from './pages/Home';
import About from './pages/About';
import Architecture from './pages/Architecture';
import Academic, { Paper } from './pages/Academic';
import Academy from './pages/Academy';
import Course from './pages/Course';
import Consultations from './pages/Consultations';
import { EventDetail, Events } from './pages/Events';
import { Product, Shop } from './pages/Shop';
import Book from './pages/Book';
import Contact from './pages/Contact';

// The dashboard is a separate chunk, so public visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'));

type Route = [pattern: string, render: (p: Record<string, string>) => ReactNode, title: [ar: string, en: string]];
const ROUTES: Route[] = [
  ['/', () => <Home />, ['الرئيسية', 'Home']],
  ['/about', () => <About />, ['عن د. محمد الصاوي', 'About']],
  ['/architecture', () => <Architecture />, ['العمارة', 'Architecture']],
  ['/academic', () => <Academic />, ['الأبحاث والعمل الأكاديمي', 'Research & Academic Work']],
  ['/research/:id', (p) => <Paper id={p.id} />, ['ملخص بحث', 'Research abstract']],
  ['/academy', () => <Academy />, ['البرامج والمقررات', 'Programmes & Courses']],
  ['/courses/:slug', (p) => <Course slug={p.slug} />, ['مقرر', 'Course']],
  ['/consultations', () => <Consultations />, ['الاستشارات', 'Consultations']],
  ['/events', () => <Events />, ['الفعاليات', 'Events']],
  ['/events/:slug', (p) => <EventDetail slug={p.slug} />, ['فعالية', 'Event']],
  ['/shop', () => <Shop />, ['الكتب والمنتجات', 'Books & Products']],
  ['/shop/:slug', (p) => <Product slug={p.slug} />, ['كتاب', 'Book']],
  ['/book', () => <Book />, ['الحجز والتسجيل', 'Booking & Registration']],
  ['/contact', () => <Contact />, ['تواصل', 'Contact']],
];

function NotFound() {
  const { ar } = useLang();
  return <Section><Heading as="h1" ar="الصفحة غير موجودة" en="Page not found" className="mb-6 md:mb-8" /><p className="mb-8 text-charcoal/80">{ar ? 'ربما تغيّر الرابط. ابدأ من الرئيسية أو من البرامج.' : 'The link may have changed. Start from the home page or the programmes.'}</p><div className="flex flex-wrap gap-3"><Btn to="/">{ar ? 'الرئيسية' : 'Home'}</Btn><Btn to="/academy" variant="outline">{ar ? 'البرامج' : 'Programmes'}</Btn></div></Section>;
}

function Routes() {
  const { loc, active } = useRouter();
  const { lang, tr } = useLang();
  const name = tr(useSettings().settings.academy.name);
  let found: { node: ReactNode; title: string } | null = null;
  for (const [pattern, render, title] of ROUTES) {
    const params = match(pattern, loc.path);
    if (params) { found = { node: render(params), title: title[lang === 'ar' ? 0 : 1] }; break; }
  }
  // Layout effect: runs before a detail page puts the item's own name in the title
  useLayoutEffect(() => { if (active) document.title = `${found?.title ?? '404'} | ${name}`; }, [found?.title, name, active]);
  return <div key={loc.path}>{found?.node ?? <NotFound />}</div>;
}

const isAdminPath = (path: string) => path === '/admin' || path.startsWith('/admin/');

function Page({ entry, active }: { entry: Entry; active: boolean }) {
  const { ready } = useSettings();
  const ref = useRef<HTMLDivElement>(null);
  // Behind the open page it is its own scroll box, held where the visitor left it, also while its content is still loading
  useLayoutEffect(() => {
    const el = ref.current!;
    const hold = () => { if (active) window.scrollTo({ top: entry.y, behavior: 'instant' }); else el.scrollTop = entry.y; };
    const grown = new ResizeObserver(() => { hold(); if (active && scrollY >= entry.y - 1) grown.disconnect(); });
    if (!active) hold();
    else if (!entry.y) return;
    grown.observe(el.firstElementChild!);
    const stop = () => grown.disconnect(); // the visitor scrolls: leave the open page to them
    if (active) for (const type of ['pointerdown', 'wheel', 'keydown']) addEventListener(type, stop, { once: true });
    return () => { stop(); for (const type of ['pointerdown', 'wheel', 'keydown']) removeEventListener(type, stop); };
  }, [active, entry.y]);
  return (
    <div ref={ref} className={`page ${active ? '' : 'past'}`} inert={!active}>
      <PageRouter loc={entry.loc} active={active}>
        <PageFrame>{ready ? <Routes /> : null}</PageFrame>
      </PageRouter>
    </div>
  );
}

/** The open page, with the last ones kept alive behind it: going back shows them exactly as they were left, with nothing to load.
    The open page comes first in the document, so ids shared by two pages (tabs, form fields) always lead to it. */
function Pages() {
  const stack = useStack();
  const box = useRef<HTMLDivElement>(null);
  useSwipeBack(box, stack[stack.length - 1].n);
  const alive = stack.slice(stack.map((e) => isAdminPath(e.loc.path)).lastIndexOf(true) + 1).slice(-3).reverse();
  return (
    <div ref={box}>
      {alive.map((e, i) => <Page key={e.n} entry={e} active={i === 0} />)}
      <div className="shade" aria-hidden="true" />
    </div>
  );
}

function Root() {
  const { loc } = useRouter();
  const { reload } = useSettings();
  const isAdmin = isAdminPath(loc.path);
  // Coming back from the dashboard: refresh settings so edits show immediately
  const wasAdmin = useRef(isAdmin);
  // Layout effect: the old content must be cleared before the pages read it
  useLayoutEffect(() => { if (wasAdmin.current && !isAdmin) { clearContentCache(); reload(); } wasAdmin.current = isAdmin; }, [isAdmin, reload]);
  if (isAdmin) {
    return (
      <Suspense fallback={<div className="min-h-screen grid place-items-center"><Geo className="w-16 text-bronze/50 animate-pulse" /></div>}>
        <AdminApp />
      </Suspense>
    );
  }
  return <Layout><Pages /></Layout>;
}

export function App() {
  return (
    <LangProvider>
      <RouterProvider>
        <SettingsProvider><Root /></SettingsProvider>
      </RouterProvider>
    </LangProvider>
  );
}
