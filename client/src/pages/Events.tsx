import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { Link } from '../lib/router';
import { money, useLang } from '../lib/i18n';
import { usePageTitle } from '../lib/settings';
import type { EventItem, Lang } from '../lib/types';
import { Async, BackLink, Btn, Filter, Heading, Img, Prose, Section, Tag } from '../components/ui';

/** "5 – 20 June 2026"; a one-day upcoming event also shows its time. Cairo time. */
export function fmtDates(e: Pick<EventItem, 'startsAt' | 'endsAt' | 'status'>, lang: Lang) {
  if (!e.startsAt) return '';
  const locale = lang === 'ar' ? 'ar-EG' : 'en-GB', timeZone = 'Africa/Cairo';
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone });
  const from = new Date(e.startsAt), to = new Date(e.endsAt ?? e.startsAt);
  if (day.format(from) !== day.format(to)) return day.formatRange(from, to);
  return e.status === 'upcoming' ? from.toLocaleString(locale, { dateStyle: 'long', timeStyle: 'short', timeZone }) : day.format(from);
}

export function Events() {
  const { lang, t, ar, tr } = useLang();
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const events = useApi(() => api.events());
  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الفعاليات والندوات" en="Events & Seminars" />
      <Async state={events} empty={<p className="text-sage">{ar ? 'لا توجد فعاليات معلنة الآن.' : 'No events are announced right now.'}</p>}>{(list) => (
        <>
          {/* A filter only helps when there are both kinds */}
          {new Set(list.map((e) => e.status)).size > 1 && (
            <Filter label={ar ? 'تصفية الفعاليات' : 'Filter events'} value={filter} onChange={setFilter} options={[['all', t.all], ['upcoming', t.upcoming], ['past', t.past]]} />
          )}
          <div className="grid lg:grid-cols-2 gap-5 md:gap-6">
            {list.filter((e) => filter === 'all' || e.status === filter).map((e) => (
              <Link key={e.slug} to={`/events/${e.slug}`} className="group grid grid-cols-[2fr_3fr] overflow-hidden rounded-2xl bg-ivory border border-sand/70 hover:border-bronze transition-colors">
                {e.imageUrl && <Img src={e.imageUrl} alt="" sizes="(min-width: 1024px) 20vw, 40vw" className="w-full h-full max-h-80 object-cover object-top" />}
                <div className="p-4 sm:p-6">
                  <div className="flex flex-wrap gap-2"><Tag tone={e.status === 'upcoming' ? 'bronze' : 'sage'}>{e.status === 'upcoming' ? (ar ? 'قادمة' : 'Upcoming') : (ar ? 'سابقة' : 'Past')}</Tag><Tag>{tr(e.kind)}</Tag></div>
                  <h2 className="mt-4 text-xl leading-snug group-hover:text-bronzedk transition-colors">{tr(e.title)}</h2>
                  {e.startsAt && <p className="mt-2 text-sm text-sage">{fmtDates(e, lang)}</p>}
                  {e.summary && <p className="mt-3 text-[15px] leading-relaxed text-charcoal/75 line-clamp-3">{tr(e.summary)}</p>}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}</Async>
    </Section></div>
  );
}

export function EventDetail({ slug }: { slug: string }) {
  const { lang, t, ar, tr } = useLang();
  const event = useApi(() => api.event(slug), [slug]);
  usePageTitle(tr(event.data?.title));
  const facts = (e: EventItem) => ([
    [ar ? 'الموعد' : 'Date', fmtDates(e, lang)],
    [ar ? 'المكان' : 'Venue', tr(e.venue)],
    [ar ? 'الرسوم' : 'Fee', e.feeUsd != null ? money(e.feeUsd, lang) : ''],
  ]).filter(([, v]) => v);
  return (
    <div className="fade"><Section tight>
      <BackLink to="/events">{ar ? 'كل الفعاليات' : 'All events'}</BackLink>
      <div className="mt-6">
        <Async state={event} skeleton={1}>{(e) => (
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-14">
            {e.imageUrl && <div className="lg:col-span-5 lg:order-2"><Img src={e.imageUrl} alt={tr(e.title)} eager sizes="(min-width: 1024px) 40vw, 100vw" className="w-full max-w-52 lg:max-w-none h-auto rounded-2xl" /></div>}
            <div className="lg:col-span-7">
              <Tag tone="bronze">{tr(e.kind)}</Tag>
              <div className="mt-4"><Heading as="h1" ar={e.title.ar} en={e.title.en} /></div>
              <dl className="mb-8 border-t border-sand">
                {facts(e).map(([k, v]) => <div key={k} className="flex gap-6 border-b border-sand py-3"><dt className="text-sage w-20 shrink-0">{k}</dt><dd>{v}</dd></div>)}
              </dl>
              {e.summary && <Prose text={tr(e.summary)} />}
              <div className="mt-8">
                {e.status === 'upcoming'
                  ? <Btn to={`/book?for=${e.slug}`}>{t.enrol}</Btn>
                  : <Btn to="/academy" variant="outline">{ar ? 'تصفح الكورسات' : 'Browse the courses'}</Btn>}
              </div>
            </div>
          </div>
        )}</Async>
      </div>
    </Section></div>
  );
}
