import { lazy, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { SettingsProvider, useSettings } from './lib/settings';
import { LangProvider, useLang } from './lib/i18n';
import { match, RouterProvider, useRouter } from './lib/router';
import { Layout } from './components/Layout';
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
  return <Section><Heading as="h1" ar="الصفحة غير موجودة" en="Page not found" /><Btn to="/">{ar ? 'الرئيسية' : 'Home'}</Btn></Section>;
}

function Routes() {
  const { loc } = useRouter();
  const { lang, tr } = useLang();
  const name = tr(useSettings().settings.academy.name);
  let found: { node: ReactNode; title: string } | null = null;
  for (const [pattern, render, title] of ROUTES) {
    const params = match(pattern, loc.path);
    if (params) { found = { node: render(params), title: title[lang === 'ar' ? 0 : 1] }; break; }
  }
  useEffect(() => { document.title = `${found?.title ?? '404'} | ${name}`; }, [found?.title, name]);
  return <div key={loc.path}>{found?.node ?? <NotFound />}</div>;
}

function Root() {
  const { loc } = useRouter();
  const { ready, reload } = useSettings();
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
  return <Layout>{ready ? <Routes /> : <div className="min-h-[calc(100svh-5rem)]" />}</Layout>;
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
