import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { SettingsProvider, useSettings } from './lib/settings';
import { Geo } from './components/ui';
import { LangProvider, useLang } from './lib/i18n';
import { match, RouterProvider, useRouter } from './lib/router';
import { Layout } from './components/Layout';
import { Btn, Heading, Section } from './components/ui';
import Home from './pages/Home';
import About from './pages/About';
import Academic from './pages/Academic';
import Academy from './pages/Academy';
import Course from './pages/Course';
import Consultations from './pages/Consultations';
import { EventDetail, Events } from './pages/Events';
import { Product, Shop } from './pages/Shop';
import Contact from './pages/Contact';

// The dashboard is a separate chunk, so public visitors never download it.
const AdminApp = lazy(() => import('./admin/AdminApp'));

type Route = [pattern: string, render: (p: Record<string, string>) => ReactNode, title: [ar: string, en: string]];
const ROUTES: Route[] = [
  ['/', () => <Home />, ['الرئيسية', 'Home']],
  ['/about', () => <About />, ['عن د. محمد الصاوي', 'About']],
  ['/academic', () => <Academic />, ['الأكاديمية والبحث', 'Academic & Research']],
  ['/academy', () => <Academy />, ['الأكاديمية والمقررات', 'Academy & Courses']],
  ['/courses/:slug', (p) => <Course slug={p.slug} />, ['مقرر', 'Course']],
  ['/consultations', () => <Consultations />, ['الاستشارات', 'Consultations']],
  ['/events', () => <Events />, ['الفعاليات', 'Events']],
  ['/events/:slug', (p) => <EventDetail slug={p.slug} />, ['فعالية', 'Event']],
  ['/shop', () => <Shop />, ['المتجر', 'Shop']],
  ['/shop/:slug', (p) => <Product slug={p.slug} />, ['منتج', 'Product']],
  ['/contact', () => <Contact />, ['تواصل', 'Contact']],
];

function NotFound() {
  const { ar } = useLang();
  return <Section><Heading as="h1" ar="الصفحة غير موجودة" en="Page not found" /><Btn to="/">{ar ? 'الرئيسية' : 'Home'}</Btn></Section>;
}

function Routes() {
  const { loc } = useRouter();
  const { lang, t } = useLang();
  let found: { node: ReactNode; title: string } | null = null;
  for (const [pattern, render, title] of ROUTES) {
    const params = match(pattern, loc.path);
    if (params) { found = { node: render(params), title: title[lang === 'ar' ? 0 : 1] }; break; }
  }
  useEffect(() => { document.title = `${found?.title ?? '404'} — ${t.name}`; }, [found?.title, t.name]);
  return <div key={loc.path}>{found?.node ?? <NotFound />}</div>;
}

function Root() {
  const { loc } = useRouter();
  const { reload } = useSettings();
  const isAdmin = loc.path === '/admin' || loc.path.startsWith('/admin/');
  // Coming back from the dashboard: refresh settings so edits show immediately
  const wasAdmin = useRef(isAdmin);
  useEffect(() => { if (wasAdmin.current && !isAdmin) reload(); wasAdmin.current = isAdmin; }, [isAdmin, reload]);
  if (isAdmin) {
    return (
      <Suspense fallback={<div className="min-h-screen grid place-items-center"><Geo className="w-16 text-bronze/50 animate-pulse" /></div>}>
        <AdminApp />
      </Suspense>
    );
  }
  return <Layout><Routes /></Layout>;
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
