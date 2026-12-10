import { api, useApi } from '../lib/api';
import { money, num, pad, useLang } from '../lib/i18n';
import { Async, BackLink, Btn, ComingSoon, Heading, Notice, PH, Pending, Section, Tag } from '../components/ui';

export default function Course({ slug }: { slug: string }) {
  const { lang, t, ar, tr } = useLang();
  const course = useApi(() => api.course(slug), [slug]);

  return (
    <div className="fade"><Section tight>
      <BackLink to={slug.startsWith('biogeometry') ? '/academy' : '/academy#diploma'} />
      <div className="mt-6">
        <Async state={course} skeleton={1}>{(c) => (
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-8">
              <div className="flex gap-2 flex-wrap mb-5">
                {c.program === 'wisdom-code' ? (
                  <>
                    <Tag tone="bronze">{ar ? 'دبلومة شيفرة الحكمة' : 'Wisdom Code Diploma'}</Tag>
                    {c.semester != null && <Tag>{t.semester} {num(c.semester, lang)}</Tag>}
                    {c.code && <Tag tone="sage"><span dir="ltr">{c.code}</span></Tag>}
                  </>
                ) : <Tag tone="bronze">{ar ? 'البايوجيومتري' : 'BioGeometry'} · {tr(c.level)}</Tag>}
              </div>
              <Heading as="h1" ar={c.title.ar} en={c.title.en} />
              {c.nonMedical && (
                <div className="mb-8"><Notice tone="bronze">{ar ? 'هذا المقرر تعليمي وفلسفي، وليس تدريبًا طبيًا ولا يؤهل لممارسة العلاج.' : 'This course is educational and philosophical; it is not medical training and does not qualify participants to provide treatment.'}</Notice></div>
              )}
              <PH src={c.imageUrl} alt={tr(c.title)} ratio="aspect-[16/8]" className="mb-10 md:mb-12" />
            </div>

            {/* Course facts: right under the title on phones, sticky sidebar on desktop */}
            <aside className="lg:col-span-4 lg:row-span-2 lg:col-start-9 lg:row-start-1">
              <div className="lg:sticky lg:top-24 border border-charcoal/20 p-6 md:p-7 bg-ivory">
                <dl className="space-y-4 text-sm">
                  <div className="flex justify-between gap-4 border-b border-sand pb-3"><dt className="text-sage">{t.price}</dt>
                    <dd className="text-bronze text-lg font-medium">{c.priceUsd != null ? money(c.priceUsd, lang) : <Pending />}</dd></div>
                  <div className="flex justify-between gap-4 border-b border-sand pb-3"><dt className="text-sage">{t.duration}</dt>
                    <dd>{c.hours != null ? `${num(c.hours, lang)} ${t.hours}` : <Pending />}</dd></div>
                  <div className="flex justify-between gap-4 border-b border-sand pb-3"><dt className="text-sage">{ar ? 'المواعيد' : 'Schedule'}</dt><dd className="text-end">{c.schedule ? tr(c.schedule) : <Pending />}</dd></div>
                  <div className="flex justify-between gap-4"><dt className="text-sage">{ar ? 'نظام الدراسة' : 'Format'}</dt><dd className="text-end">{c.format ? tr(c.format) : <Pending />}</dd></div>
                </dl>
                <Btn className="w-full mt-6" to={`/contact?topic=${c.slug}`}>{t.register}</Btn>
                {c.fileUrl && <a href={c.fileUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 min-h-12 w-full border border-charcoal/40 text-sm hover:border-bronze hover:text-bronze transition-colors">{ar ? 'قراءة ملف المقرر (PDF)' : 'Read course file (PDF)'}</a>}
                <p className="mt-3 text-xs text-sage leading-relaxed">{ar ? 'أرسل طلب التسجيل، وسيتواصل معك فريقنا لتأكيد المقعد وخطوات الدفع.' : 'Send your registration request and our team will contact you to confirm your place and payment.'}</p>
              </div>
            </aside>

            <div className="lg:col-span-8">
              <Heading n={1} ar="نظرة عامة" en="Overview" />
              <div className="-mt-2 mb-12 leading-relaxed">
                {c.overview ? <div className="space-y-4">{(tr(c.overview) || c.overview.ar || c.overview.en).split(/\n{2,}/).map((p, i) => <p key={i}>{p}</p>)}</div> : <ComingSoon>{ar ? 'يُنشر وصف المقرر قريبًا.' : 'The course description will be published soon.'}</ComingSoon>}
              </div>
              <Heading n={2} ar="المنهج" en="Syllabus" />
              {c.syllabus.length ? (
                <ol className="-mt-2 border-t border-sand">
                  {c.syllabus.map((m, i) => (
                    <li key={i} className="flex gap-5 py-4 border-b border-sand items-center"><span className="text-bronze text-sm w-8 tabular-nums">{pad(i + 1, lang)}</span><span className="flex-1">{tr(m) || m.ar || m.en}</span></li>
                  ))}
                </ol>
              ) : <ComingSoon>{ar ? 'يُنشر المنهج التفصيلي قريبًا.' : 'The detailed syllabus will be published soon.'}</ComingSoon>}
            </div>
          </div>
        )}</Async>
      </div>
    </Section></div>
  );
}
