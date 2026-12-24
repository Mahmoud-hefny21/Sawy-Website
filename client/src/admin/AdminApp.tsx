import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, match, useRouter } from '../lib/router';
import { useLang } from '../lib/i18n';
import { Geo, LangToggle } from '../components/ui';
import { adminApi, setUnauthorizedHandler } from './api';
import { Button, ConfirmProvider, errorText, inputCls, ToastProvider, useL } from './kit';
import Overview from './pages/Overview';
import Inquiries from './pages/Inquiries';
import { CourseEdit, CoursesList } from './pages/Courses';
import { ConsultationEdit, ConsultationsList } from './pages/Consultations';
import { EventEdit, EventsList } from './pages/Events';
import { ProductEdit, ProductsList } from './pages/Products';
import Gallery from './pages/Gallery';
import Research from './pages/Research';
import SettingsPage from './pages/Settings';

type Me = { id: number; email: string; name: string };

const NAV: Array<[path: string, ar: string, en: string, icon: string]> = [
  ['/admin', 'نظرة عامة', 'Overview', 'M4 13h6V4H4zm10 7h6V11h-6zM4 20h6v-4H4zm10-11h6V4h-6z'],
  ['/admin/bookings', 'الحجوزات', 'Bookings', 'M5 6h14v14H5zM5 10h14M9 3v5M15 3v5M9 15l2 2 4-4'],
  ['/admin/inquiries', 'الرسائل', 'Messages', 'M4 6h16v12H4zM4 7l8 6 8-6'],
  ['/admin/courses', 'المقررات', 'Courses', 'M4 5h7a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H4zM20 5h-5'],
  ['/admin/consultations', 'الاستشارات', 'Consultations', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4v5l3 2'],
  ['/admin/events', 'الفعاليات', 'Events', 'M5 5h14v15H5zM5 9h14M9 3v4M15 3v4'],
  ['/admin/products', 'الكتب والمنتجات', 'Books & products', 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8'],
  ['/admin/gallery', 'الصور والفيديو', 'Photos & video', 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01'],
  ['/admin/research', 'الأكاديمية والبحث', 'Academic & Research', 'M3 9l9-5 9 5-9 5zM7 11v5c0 1 2 3 5 3s5-2 5-3v-5'],
  ['/admin/settings', 'الإعدادات', 'Settings', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12l2-1-2-4-2 .5-2-1.5V4h-4v2l-2 1.5L7 7 5 11l2 1-2 1 2 4 2-.5 2 1.5v2h4v-2l2-1.5 2 .5 2-4z'],
];

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);

function Login({ onDone }: { onDone: () => void }) {
  const L = useL();
  const { ar } = useLang();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError(undefined);
    try { await adminApi.login(email, password); onDone(); }
    catch (x) {
      setError((x as { code?: string }).code === 'invalid_credentials' ? L('البريد الإلكتروني أو كلمة المرور غير صحيحة.', 'Incorrect email or password.') : errorText(x, ar));
    } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen grid place-items-center px-4 py-10 relative overflow-hidden grid-lines">
      <Geo className="absolute -bottom-40 -end-40 w-[520px] text-bronze/15 pointer-events-none" />
      <div className="absolute top-4 end-4"><LangToggle /></div>
      <form onSubmit={submit} className="relative w-full max-w-sm bg-ivory border border-sand p-6 sm:p-8 fade">
        <img src="https://res.cloudinary.com/dksecydgj/image/upload/f_auto,q_auto,w_400/elsawy/brand/logo.png" alt="SAWI Academy" className="w-40 h-auto mx-auto" />
        <h1 className="h-display text-3xl mt-6">{L('لوحة التحكم', 'Dashboard')}</h1>
        <p className="text-sm text-sage mt-1">{L('سجّل الدخول لإدارة محتوى الموقع.', 'Sign in to manage the website.')}</p>
        {error && <p role="alert" className="mt-5 text-sm bg-red-50 border border-red-200 text-red-900 px-3 py-2">{error}</p>}
        <label className="block text-sm mt-6 mb-1.5" htmlFor="lg-email">{L('البريد الإلكتروني', 'Email')}</label>
        <input id="lg-email" type="email" dir="ltr" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls()} />
        <label className="block text-sm mt-4 mb-1.5" htmlFor="lg-pass">{L('كلمة المرور', 'Password')}</label>
        <input id="lg-pass" type="password" dir="ltr" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls()} />
        <Button type="submit" className="w-full mt-6 min-h-12" disabled={busy}>{busy ? L('جارٍ الدخول…', 'Signing in…') : L('دخول', 'Sign in')}</Button>
        <Link to="/" className="block text-center text-xs text-sage hover:text-bronze mt-5">{L('العودة إلى الموقع', 'Back to website')}</Link>
      </form>
    </div>
  );
}

function Shell({ me, onLogout, children }: { me: Me; onLogout: () => void; children: ReactNode }) {
  const L = useL();
  const { ar } = useLang();
  const { loc } = useRouter();
  const [open, setOpen] = useState(false);
  const [newCount, setNewCount] = useState<Record<string, number>>({});
  useEffect(() => setOpen(false), [loc.path]);
  // New-inquiry badge: refresh on navigation and every minute
  useEffect(() => {
    const load = () => adminApi.overview().then((o) => setNewCount({ '/admin/bookings': o.newBookings, '/admin/inquiries': o.newInquiries }), () => {});
    load();
    const t = setInterval(load, 60_000);
    addEventListener('inquiries-changed', load);
    return () => { clearInterval(t); removeEventListener('inquiries-changed', load); };
  }, [loc.path]);

  const active = (p: string) => (p === '/admin' ? loc.path === '/admin' : loc.path.startsWith(p));
  const nav = (
    <nav aria-label={L('أقسام لوحة التحكم', 'Dashboard sections')} className="flex flex-col gap-0.5">
      {NAV.map(([p, a, e, icon]) => (
        <Link key={p} to={p} aria-current={active(p) ? 'page' : undefined}
          className={`flex items-center gap-3 px-3 min-h-11 text-sm transition-colors ${active(p) ? 'bg-charcoal text-ivory' : 'hover:bg-sand/30'}`}>
          <Icon d={icon} /><span className="flex-1">{ar ? a : e}</span>
          {newCount[p] > 0 && <span className="text-[11px] min-w-5 h-5 px-1.5 grid place-items-center rounded-full bg-bronze text-ivory tabular-nums">{newCount[p]}</span>}
        </Link>
      ))}
    </nav>
  );
  const footer = (
    <div className="mt-auto pt-4 border-t border-sand space-y-1 text-sm">
      <p className="px-3 text-xs text-sage truncate" dir="ltr" title={me.email}>{me.email}</p>
      <Link to="/" className="flex items-center px-3 min-h-10 hover:bg-sand/30">{L('عرض الموقع', 'View website')} ↗</Link>
      <button onClick={onLogout} className="w-full text-start px-3 min-h-10 hover:bg-sand/30 text-red-800">{L('تسجيل الخروج', 'Sign out')}</button>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[250px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col sticky top-0 h-screen border-e border-sand bg-ivory p-4">
        <Link to="/admin" className="flex items-center gap-2.5 px-3 py-2 mb-4"><img src="https://res.cloudinary.com/dksecydgj/image/upload/f_auto,q_auto,w_240/elsawy/brand/logo-mark.png" alt="SAWI Academy" className="h-9 w-auto" /><span className="h-display text-lg">{L('لوحة التحكم', 'Dashboard')}</span></Link>
        {nav}{footer}
      </aside>
      {/* Mobile / tablet top bar + drawer */}
      <header className="lg:hidden sticky top-0 z-40 h-14 bg-ivory/95 backdrop-blur border-b border-sand flex items-center justify-between px-3">
        <button className="w-11 h-11 grid place-items-center" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="admin-drawer" aria-label={L('القائمة', 'Menu')}>
          <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.4" aria-hidden="true">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}</svg>
        </button>
        <span className="h-display text-lg">{L('لوحة التحكم', 'Dashboard')}</span>
        <LangToggle />
      </header>
      {open && (
        <div className="lg:hidden fixed inset-0 top-14 z-50 bg-charcoal/30" onClick={() => setOpen(false)}>
          <div id="admin-drawer" className="h-full w-[82%] max-w-xs bg-ivory border-e border-sand p-4 flex flex-col overflow-y-auto" onClick={(e) => e.stopPropagation()}>{nav}{footer}</div>
        </div>
      )}
      <div className="min-w-0">
        <div className="hidden lg:flex justify-end px-10 pt-4"><LangToggle /></div>
        <main className="px-4 sm:px-6 lg:px-10 py-6 lg:pt-2 lg:pb-10 max-w-6xl">{children}</main>
      </div>
    </div>
  );
}

function AdminRoutes() {
  const { loc } = useRouter();
  const p = loc.path;
  const routes: Array<[string, (m: Record<string, string>) => ReactNode]> = [
    ['/admin', () => <Overview />],
    ['/admin/bookings', () => <Inquiries key="b" kind="booking" />],
    ['/admin/inquiries', () => <Inquiries key="m" kind="message" />],
    ['/admin/courses', () => <CoursesList />],
    ['/admin/courses/new', () => <CourseEdit slug={null} />],
    ['/admin/courses/:slug', (m) => <CourseEdit slug={m.slug} />],
    ['/admin/consultations', () => <ConsultationsList />],
    ['/admin/consultations/:slug', (m) => <ConsultationEdit slug={m.slug} />],
    ['/admin/events', () => <EventsList />],
    ['/admin/events/new', () => <EventEdit slug={null} />],
    ['/admin/events/:slug', (m) => <EventEdit slug={m.slug} />],
    ['/admin/products', () => <ProductsList />],
    ['/admin/products/new', () => <ProductEdit slug={null} />],
    ['/admin/products/:slug', (m) => <ProductEdit slug={m.slug} />],
    ['/admin/gallery', () => <Gallery />],
    ['/admin/research', () => <Research />],
    ['/admin/settings', () => <SettingsPage />],
  ];
  for (const [pattern, render] of routes) {
    const m = match(pattern, p);
    if (m) return <div key={p} className="fade">{render(m)}</div>;
  }
  return <p className="text-sage">404</p>;
}

export default function AdminApp() {
  const L = useL();
  const { navigate } = useRouter();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const check = () => adminApi.me().then(setMe, () => setMe(null));
  useEffect(() => { check(); setUnauthorizedHandler(() => setMe(null)); }, []);
  useEffect(() => { document.title = `${L('لوحة التحكم', 'Dashboard')} — Mohamed Elsawy`; });
  useEffect(() => {
    // Keep search engines out of the dashboard
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  if (me === undefined) return <div className="min-h-screen grid place-items-center"><Geo className="w-16 text-bronze/50 animate-pulse" /></div>;
  return (
    <ToastProvider>
      <ConfirmProvider>
        {me === null ? <Login onDone={check} /> : (
          <Shell me={me} onLogout={async () => { await adminApi.logout().catch(() => {}); setMe(null); navigate('/admin'); }}>
            <AdminRoutes />
          </Shell>
        )}
      </ConfirmProvider>
    </ToastProvider>
  );
}
