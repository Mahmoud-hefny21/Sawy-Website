import { Link } from '../../lib/router';
import { useLang } from '../../lib/i18n';
import { useApi } from '../../lib/api';
import { adminApi } from '../api';
import { Badge, Card, EmptyState, ErrorBox, fmtDateTime, Loading, PageHeader, useL } from '../kit';
import { STATUS_LABEL, STATUS_TONE, topicLabel } from './Inquiries';

const MISSING: Record<string, [string, string]> = {
  overview: ['الوصف', 'description'], syllabus: ['المنهج', 'syllabus'], price: ['السعر', 'price'],
  schedule: ['المواعيد', 'schedule'], description: ['الوصف', 'description'], image: ['الصورة', 'image'],
};

export default function Overview() {
  const L = useL();
  const { ar, lang } = useLang();
  const o = useApi(() => adminApi.overview());
  if (o.loading && !o.data) return <Loading />;
  if (o.error || !o.data) return <ErrorBox error={o.error} retry={o.reload} />;
  const d = o.data;

  const stats: Array<[number, string, string]> = [
    [d.newBookings, L('حجوزات جديدة', 'New bookings'), '/admin/bookings'],
    [d.newInquiries, L('رسائل جديدة', 'New messages'), '/admin/inquiries'],
    [d.courses, L('مقررات منشورة', 'Published courses'), '/admin/courses'],
    [d.upcomingEvents, L('فعاليات قادمة', 'Upcoming events'), '/admin/events'],
  ];

  return (
    <>
      <PageHeader title={L('نظرة عامة', 'Overview')} subtitle={L('ملخص سريع لما يحتاج انتباهك.', 'A quick summary of what needs your attention.')} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {stats.map(([n, label, to], i) => (
          <Link key={to} to={to} className={`border p-4 sm:p-5 transition-colors ${i < 2 && n > 0 ? 'bg-charcoal text-ivory border-charcoal hover:bg-bronze' : 'bg-white/60 border-sand hover:border-bronze'}`}>
            <span className="h-display text-4xl tabular-nums">{n}</span>
            <span className="block text-sm mt-1 opacity-80">{label}</span>
          </Link>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card title={L('أحدث الحجوزات والرسائل', 'Latest bookings and messages')}>
          {d.latest.length === 0 ? <EmptyState>{L('لا توجد حجوزات أو رسائل بعد.', 'No bookings or messages yet.')}</EmptyState> : (
            <ul className="divide-y divide-sand -my-2">
              {d.latest.map((i) => (
                <li key={i.id}>
                  <Link to={`/admin/${i.kind === 'booking' ? 'bookings' : 'inquiries'}?open=${i.id}`} className="flex items-center gap-3 py-3 hover:text-bronze">
                    <div className="flex-1 min-w-0">
                      <p className="truncate font-medium">{i.name}</p>
                      <p className="text-xs text-sage truncate">{topicLabel(i.topic, ar, i.topicTitle)} · {fmtDateTime(i.createdAt, ar)}</p>
                    </div>
                    <Badge tone={STATUS_TONE[i.status]}>{STATUS_LABEL[i.status][ar ? 0 : 1]}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link to="/admin/bookings" className="inline-block mt-4 text-sm text-bronze">{L('كل الحجوزات', 'All bookings')}</Link>
        </Card>

        <Card title={L('الفعاليات القادمة', 'Upcoming events')}>
          {d.upcoming.length === 0 ? (
            <EmptyState action={<Link to="/admin/events/new" className="text-bronze text-sm">+ {L('إضافة فعالية', 'Add event')}</Link>}>
              {L('لا توجد فعاليات قادمة.', 'No upcoming events.')}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-sand -my-2">
              {d.upcoming.map((e) => (
                <li key={e.slug}><Link to={`/admin/events/${e.slug}`} className="flex justify-between gap-3 py-3 hover:text-bronze">
                  <span className="truncate">{e.title[lang]}</span>
                  <span className="text-xs text-sage whitespace-nowrap">{e.startsAt ? fmtDateTime(e.startsAt, ar) : L('بدون موعد', 'No date')}</span>
                </Link></li>
              ))}
            </ul>
          )}
        </Card>

        <Card title={L('محتوى ينقصه بيانات', 'Content with missing details')} className="lg:col-span-2">
          {d.missing.length === 0 ? <EmptyState>{L('كل المحتوى مكتمل.', 'All content is complete.')}</EmptyState> : (
            <ul className="grid sm:grid-cols-2 gap-x-6 divide-y divide-sand sm:divide-y-0 -my-2">
              {d.missing.map((m) => (
                <li key={m.kind + m.slug} className="sm:border-b sm:border-sand">
                  <Link to={`/admin/${m.kind === 'course' ? 'courses' : 'products'}/${m.slug}`} className="flex flex-wrap items-center gap-2 py-3 hover:text-bronze">
                    <span className="flex-1 min-w-0 truncate text-sm">{m.title[lang]}</span>
                    {m.missing.map((k) => <Badge key={k} tone="bronze">{MISSING[k]?.[ar ? 0 : 1] ?? k}</Badge>)}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
