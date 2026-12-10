import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { Link } from '../lib/router';
import { money, useLang } from '../lib/i18n';
import type { EventItem, Lang } from '../lib/types';
import { Async, BackLink, Btn, ComingSoon, Heading, PH, Pending, Section, Tag } from '../components/ui';

const fmtDate = (iso: string, lang: Lang) =>
  new Date(iso).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Cairo' });

export function Events() {
  const { lang, t, ar } = useLang();
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const events = useApi(() => api.events());
  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الفعاليات والندوات" en="Events & Seminars" />
      <div className="flex gap-2 mb-8 md:mb-10" role="group" aria-label={ar ? 'تصفية الفعاليات' : 'Filter events'}>
        {(['upcoming', 'past', 'all'] as const).map((k) => (
          <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}
            className={`px-4 min-h-11 text-sm border transition-colors ${filter === k ? 'bg-charcoal text-ivory border-charcoal' : 'border-sand hover:border-bronze'}`}>{t[k]}</button>
        ))}
      </div>
      <Async state={events} empty={<ComingSoon>{ar ? 'يُعلن عن الفعاليات والندوات القادمة قريبًا.' : 'Upcoming events and seminars will be announced soon.'}</ComingSoon>}>{(list) => {
        const shown = list.filter((e) => filter === 'all' || e.status === filter);
        if (!shown.length) return <ComingSoon>{filter === 'past' ? (ar ? 'يُضاف أرشيف الفعاليات السابقة قريبًا.' : 'The archive of past events will be added soon.') : (ar ? 'يُعلن عن الفعاليات القادمة قريبًا.' : 'Upcoming events will be announced soon.')}</ComingSoon>;
        return (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 md:gap-6">
            {shown.map((e) => (
              <Link key={e.slug} to={`/events/${e.slug}`} className="group border border-sand/70 hover:border-bronze transition-colors">
                <PH src={e.imageUrl} alt={e.title[lang]} ratio="aspect-[16/9]" />
                <div className="p-5 md:p-6">
                  <div className="flex gap-2"><Tag tone={e.status === 'upcoming' ? 'bronze' : 'sage'}>{e.status === 'upcoming' ? t.upcoming : t.past}</Tag><Tag>{e.kind[lang]}</Tag></div>
                  <h3 className="mt-4 text-lg leading-snug group-hover:text-bronze transition-colors">{e.title[lang]}</h3>
                  <div className="mt-3">{e.startsAt ? <span className="text-sm text-sage">{fmtDate(e.startsAt, lang)}</span> : <Pending>{ar ? 'الموعد يُعلن قريبًا' : 'Date to be announced'}</Pending>}</div>
                </div>
              </Link>
            ))}
          </div>
        );
      }}</Async>
    </Section></div>
  );
}

export function EventDetail({ slug }: { slug: string }) {
  const { lang, ar, tr } = useLang();
  const event = useApi(() => api.event(slug), [slug]);
  const facts = (e: EventItem): Array<[string, string | null]> => [
    [ar ? 'الموعد' : 'Date & time', e.startsAt ? fmtDate(e.startsAt, lang) : null],
    [ar ? 'المكان' : 'Venue', e.venue ? tr(e.venue) : null],
    [ar ? 'الرسوم' : 'Fee', e.feeUsd != null ? money(e.feeUsd, lang) : null],
  ];
  return (
    <div className="fade"><Section tight>
      <BackLink to="/events" />
      <div className="mt-6">
        <Async state={event} skeleton={1}>{(e) => (
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-8">
              <Tag tone="bronze">{e.kind[lang]}</Tag>
              <div className="mt-4"><Heading as="h1" ar={e.title.ar} en={e.title.en} /></div>
              <PH src={e.imageUrl} alt={tr(e.title)} ratio="aspect-[16/8]" className="mb-10" />
              <Heading n={1} ar="عن الفعالية" en="About the event" />
              {e.summary ? <div className="-mt-2 space-y-4 leading-relaxed">{tr(e.summary).split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div>
                : <ComingSoon>{ar ? 'تُنشر تفاصيل الفعالية والمتحدثين والبرنامج قريبًا.' : 'Details, speakers and the programme will be published soon.'}</ComingSoon>}
            </div>
            <aside className="lg:col-span-4"><div className="lg:sticky lg:top-24 border border-charcoal/20 p-6 md:p-7 space-y-3 text-sm">
              {facts(e).map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-b border-sand pb-3"><span className="text-sage">{label}</span>{value ?? <Pending />}</div>
              ))}
              {e.status === 'upcoming' && <Btn className="w-full !mt-6" to={`/contact?topic=${e.slug}`}>{ar ? 'سجّل اهتمامك' : 'Register interest'}</Btn>}
            </div></aside>
          </div>
        )}</Async>
      </div>
    </Section></div>
  );
}
