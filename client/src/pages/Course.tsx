import { api, useApi } from '../lib/api';
import { money, num, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { waLink } from '../lib/media';
import type { Course as CourseData } from '../lib/types';
import { Async, BackLink, Btn, Heading, Img, Notice, Prose, Section, Tag } from '../components/ui';
import { Gallery } from '../components/Gallery';

export default function Course({ slug }: { slug: string }) {
  const { lang, t, ar, tr } = useLang();
  const { diploma, contact } = useSettings().settings;
  const course = useApi(() => api.course(slug), [slug]);
  const gallery = useApi(() => api.gallery());

  const facts = (c: CourseData): Array<[string, string]> => ([
    [t.price, c.priceUsd != null ? money(c.priceUsd, lang) : t.onRequest],
    [t.duration, c.hours != null ? `${num(c.hours, lang)} ${t.hours}` : ''],
    [ar ? 'المواعيد' : 'Schedule', tr(c.schedule)],
    [ar ? 'نظام الدراسة' : 'Format', tr(c.format)],
  ] as Array<[string, string]>).filter(([, v]) => v);

  return (
    <div className="fade"><Section tight>
      <BackLink to={course.data?.program === 'wisdom-code' ? '/academy#diploma' : '/academy'} />
      <div className="mt-6">
        <Async state={course} skeleton={1}>{(c) => {
          const photos = gallery.data?.filter((g) => g.album === c.program) ?? [];
          return (
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
              <div className="lg:col-span-8">
                <div className="flex gap-2 flex-wrap mb-5">
                  {c.program === 'wisdom-code' && <Tag tone="bronze">{tr(diploma.title)}</Tag>}
                  {c.program === 'biogeometry' && <Tag tone="bronze">{ar ? 'البايوجيومتري' : 'BioGeometry'}</Tag>}
                  {c.semester != null && <Tag>{t.semester} {num(c.semester, lang)}</Tag>}
                  {c.level && <Tag>{tr(c.level)}</Tag>}
                  {c.code && <Tag tone="sage"><span dir="ltr">{c.code}</span></Tag>}
                </div>
                <Heading as="h1" ar={c.title.ar} en={c.title.en} />
                {c.nonMedical && (
                  <div className="mb-8"><Notice tone="bronze">{ar ? 'هذا المقرر تعليمي وفلسفي، وليس تدريبًا طبيًا ولا يؤهل لممارسة العلاج.' : 'This course is educational and philosophical; it is not medical training and does not qualify participants to provide treatment.'}</Notice></div>
                )}
                {c.imageUrl && <Img src={c.imageUrl} alt="" eager sizes="(min-width: 1024px) 60vw, 100vw" className="w-full aspect-[16/9] object-cover" />}
              </div>

              {/* Course facts: right under the title on phones, sticky sidebar on desktop */}
              <aside className="lg:col-span-4 lg:row-span-2 lg:col-start-9 lg:row-start-1">
                <div className="lg:sticky lg:top-28 border border-charcoal/20 p-6 md:p-7">
                  <dl className="text-sm">
                    {facts(c).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-6 border-b border-sand py-3 first:pt-0"><dt className="text-sage shrink-0">{k}</dt><dd className="text-end">{v}</dd></div>
                    ))}
                  </dl>
                  <Btn className="w-full mt-6" to={`/book?for=${c.slug}`}>{t.register}</Btn>
                  {contact.whatsapp && <a href={waLink(contact.whatsapp, ar ? `أريد الاستفسار عن: ${c.title.ar}` : `I would like to ask about: ${c.title.en}`)} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center min-h-12 w-full border border-charcoal/40 text-sm hover:border-bronze hover:text-bronzedk transition-colors">{t.whatsapp}</a>}
                  {c.fileUrl && <a href={c.fileUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center min-h-12 w-full border border-charcoal/40 text-sm hover:border-bronze hover:text-bronzedk transition-colors">{ar ? 'قراءة ملف المقرر (PDF)' : 'Read course file (PDF)'}</a>}
                  <p className="mt-4 text-sm text-sage leading-relaxed">{ar ? 'أرسل طلبك وسنتواصل معك لتأكيد المقعد وخطوات الدفع.' : 'Send your request and we will contact you to confirm your place and payment.'}</p>
                </div>
              </aside>

              <div className="lg:col-span-8">
                {c.overview && <><Heading ar="نظرة عامة" en="Overview" className="mb-5" /><Prose text={tr(c.overview)} className="mb-12" /></>}
                {c.syllabus.length > 0 && (
                  <>
                    <Heading ar="المنهج" en="Syllabus" className="mb-5" />
                    <ol className="border-t border-sand">
                      {c.syllabus.map((m, i) => (
                        <li key={i} className="flex gap-4 py-4 border-b border-sand"><span className="text-bronzedk w-7 shrink-0 tabular-nums">{num(i + 1, lang)}</span><span>{tr(m) || m.ar || m.en}</span></li>
                      ))}
                    </ol>
                  </>
                )}
                {photos.length > 0 && <div className="mt-12"><Heading ar="من الكورس" en="From the course" className="mb-5" /><Gallery items={photos} uniform /></div>}
              </div>
            </div>
          );
        }}</Async>
      </div>
    </Section></div>
  );
}
