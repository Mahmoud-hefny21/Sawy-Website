import { api, useApi } from '../lib/api';
import { money, num, useLang } from '../lib/i18n';
import { useHashTab } from '../lib/router';
import { usePageTitle, useSettings } from '../lib/settings';
import { waLink } from '../lib/media';
import type { Course as CourseData } from '../lib/types';
import { Async, BackLink, Btn, Figure, Heading, Img, Notice, Prose, Section, Tabs, Tag } from '../components/ui';
import { CourseRows, LevelCard } from '../components/cards';
import { Gallery } from '../components/Gallery';

export default function Course({ slug }: { slug: string }) {
  const { lang, t, ar, tr } = useLang();
  const { diploma, contact } = useSettings().settings;
  const course = useApi(() => api.course(slug), [slug]);
  const all = useApi(() => api.courses());
  usePageTitle(tr(course.data?.title));
  // The rest of the same semester, or the other BioGeometry levels
  const c = course.data;
  const related = c ? all.data?.filter((x) => x.slug !== c.slug && x.program === c.program && x.semester === c.semester) ?? [] : [];
  const gallery = useApi(() => api.gallery());

  const facts = (c: CourseData): Array<[string, string]> => ([
    [t.price, c.priceUsd != null ? money(c.priceUsd, lang) : t.onRequest],
    [t.duration, c.hours != null ? `${num(c.hours, lang)} ${t.hours}` : ''],
    [ar ? 'المواعيد' : 'Schedule', tr(c.schedule)],
    [ar ? 'نظام الدراسة' : 'Format', tr(c.format)],
  ] as Array<[string, string]>).filter(([, v]) => v);

  const photos = c ? gallery.data?.filter((g) => g.album === c.program) ?? [] : [];
  const tabs = c ? [
    c.overview && ['overview', ar ? 'نظرة عامة' : 'Overview'],
    c.syllabus.length > 0 && ['syllabus', ar ? 'المنهج' : 'Syllabus'],
    photos.length > 0 && ['photos', ar ? 'من الكورس' : 'From the course'],
    related.length > 0 && ['related', c.program === 'wisdom-code' ? (ar ? 'باقي مقررات الفصل' : 'Same semester') : ar ? 'باقي المستويات' : 'Other levels'],
  ].filter((x): x is [string, string] => !!x) : [];
  const [active, open] = useHashTab(tabs.map(([id]) => id));
  const diplomaCourses = all.data?.filter((x) => x.program === 'wisdom-code') ?? [];
  const place = diplomaCourses.findIndex((x) => x.slug === slug);

  return (
    <div className="fade"><Section tight>
      <BackLink to={c?.program === 'wisdom-code' ? `/academy#semester-${c.semester}` : c?.program === 'biogeometry' ? '/academy#biogeometry' : '/academy'}>{c?.program === 'wisdom-code' ? tr(diploma.title) : ar ? 'كل البرامج' : 'All programmes'}</BackLink>
      <div className="mt-3">
        <Async state={course} skeleton={1}>{(c) => (
          <div className="grid lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-x-12 gap-y-7">
            <div className="lg:col-span-8">
              <div className="flex gap-2 flex-wrap mb-4">
                {c.program === 'wisdom-code' && <Tag tone="bronze">{tr(diploma.title)}</Tag>}
                {c.program === 'biogeometry' && <Tag tone="bronze">{ar ? 'البايوجيومتري' : 'BioGeometry'}</Tag>}
                {c.semester != null && <Tag>{t.semester} {num(c.semester, lang)}</Tag>}
                {c.level && <Tag>{tr(c.level)}</Tag>}
                {c.code && <Tag tone="sage"><span dir="ltr">{c.code}</span></Tag>}
              </div>
              <Heading as="h1" ar={c.title.ar} en={c.title.en} className="mb-5" />
              {c.nonMedical && (
                <div><Notice tone="bronze">{ar ? 'هذا المقرر تعليمي وفلسفي، وليس تدريبًا طبيًا ولا يؤهل لممارسة العلاج.' : 'This course is educational and philosophical; it is not medical training and does not qualify participants to provide treatment.'}</Notice></div>
              )}
            </div>

            {/* Facts and booking: before the details on phones, beside them on desktop */}
            <aside className="lg:col-span-4 lg:row-span-2">
              <div className="lg:sticky lg:top-24 overflow-hidden rounded-2xl bg-ivory border border-sand">
                {c.imageUrl ? <Img src={c.imageUrl} alt="" eager sizes="(min-width: 1024px) 33vw, 100vw" className="w-full aspect-[16/10] object-cover" />
                  : place >= 0 && <div className="bg-charcoal grid place-items-center p-3 lg:p-5"><Figure program="wisdom-code" n={diplomaCourses.length} lit={[place, place + 1]} className="w-24 lg:w-48 text-gold" /></div>}
                <div className="p-5 md:p-6">
                  <dl className="text-sm">
                    {facts(c).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-6 border-b border-sand py-2.5 first:pt-0"><dt className="text-sage shrink-0">{k}</dt><dd className="text-end">{v}</dd></div>
                    ))}
                  </dl>
                  <Btn className="w-full mt-5" to={`/book?for=${c.slug}`}>{t.register}</Btn>
                  {contact.whatsapp && <Btn variant="outline" href={waLink(contact.whatsapp, ar ? `أريد الاستفسار عن: ${c.title.ar}` : `I would like to ask about: ${c.title.en}`)} className="mt-2 w-full">{t.whatsapp}</Btn>}
                  {c.fileUrl && <Btn variant="outline" href={c.fileUrl} className="mt-2 w-full">{ar ? 'قراءة ملف المقرر (PDF)' : 'Read course file (PDF)'}</Btn>}
                  <p className="mt-3 text-sm text-sage leading-relaxed">{ar ? 'أرسل طلبك وسنتواصل معك لتأكيد المقعد وخطوات الدفع.' : 'Send your request and we will contact you to confirm your place and payment.'}</p>
                </div>
              </div>
            </aside>

            {tabs.length > 0 && (
              <div className="lg:col-span-8 min-w-0">
                <Tabs label={ar ? 'تفاصيل المقرر' : 'Course details'} tabs={tabs} active={active} onChange={open}>
                  {active === 'overview' && <Prose text={tr(c.overview)} />}
                  {active === 'syllabus' && (
                    <ol className="sm:columns-2 gap-x-10 -mt-3">
                      {c.syllabus.map((m, i) => (
                        <li key={i} className="flex gap-3 py-3 border-b border-sand break-inside-avoid leading-relaxed"><span className="text-bronzedk w-6 shrink-0 tabular-nums">{num(i + 1, lang)}</span><span>{tr(m) || m.ar || m.en}</span></li>
                      ))}
                    </ol>
                  )}
                  {active === 'photos' && <Gallery items={photos} uniform />}
                  {active === 'related' && (c.program === 'wisdom-code' ? <CourseRows list={related} />
                    : <div className="grid sm:grid-cols-2 gap-4">{related.map((x) => <LevelCard key={x.slug} c={x} />)}</div>)}
                </Tabs>
              </div>
            )}
          </div>
        )}</Async>
      </div>
    </Section></div>
  );
}
