import { useEffect } from 'react';
import { api, useApi } from '../lib/api';
import { Link, useRouter } from '../lib/router';
import { money, num, useLang } from '../lib/i18n';
import { Async, Geo, Heading, Notice, PH, Section, Tag } from '../components/ui';
import { CourseCard } from '../components/cards';

export default function Academy() {
  const { lang, t, ar } = useLang();
  const { loc } = useRouter();
  const courses = useApi(() => api.courses());

  useEffect(() => {
    if (loc.hash && courses.data) document.getElementById(loc.hash)?.scrollIntoView();
  }, [loc.hash, courses.data]);

  return (
    <div className="fade">
      <Section>
        <Heading as="h1" ar="الأكاديمية والمقررات" en="Academy & Courses" />
        <Heading n={1} ar="مقررات البايوجيومتري" en="BioGeometry Courses" />
        <Async state={courses} skeleton={2}>{(list) => (
          <div className="grid md:grid-cols-2 gap-6">
            {list.filter((c) => c.program === 'biogeometry').map((b) => (
              <Link key={b.slug} to={`/courses/${b.slug}`} className="border border-sand/70 hover:border-bronze transition-colors group">
                <PH ratio="aspect-[16/7]" />
                <div className="p-6">
                  {b.level && <Tag tone="bronze">{b.level[lang]}</Tag>}
                  <h3 className="mt-3 text-2xl">{b.title[lang]}</h3>
                  <div className="mt-3 flex gap-4 flex-wrap text-sm">
                    {b.priceUsd != null && <span className="text-bronze">{money(b.priceUsd, lang)}</span>}
                    {b.hours != null && <span>{num(b.hours, lang)} {t.hours}</span>}
                    {b.priceUsd == null && b.hours == null && <span className="text-sage italic">{ar ? 'تُعلن تفاصيل المقرر قريبًا' : 'Course details coming soon'}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}</Async>
      </Section>

      <Section id="diploma" className="bg-sand/20 border-y border-sand/60">
        <Heading n={2} ar="دبلومة شيفرة الحكمة" en="Wisdom Code Diploma" />
        <div className="grid md:grid-cols-3 gap-6 mb-10 -mt-2">
          <p className="md:col-span-2 leading-relaxed">{ar ? 'ستة عشر مقررًا في أربعة فصول دراسية، كل مقرر ٣٠ ساعة تدريسية بسعر ٧٥٠ دولارًا أمريكيًا، ويمكن شراء كل مقرر منفردًا. يُختتم البرنامج بمشروع تخرج في الفصل الخامس.' : 'Sixteen courses across four semesters; each is 30 instructional hours at $750 and can be purchased individually. The programme concludes with a fifth-semester graduation project.'}</p>
          <Notice>{ar ? 'الدبلومة برنامج تعليمي مستقل، ولا تُعد درجة جامعية معتمدة.' : 'The diploma is an independent educational programme and is not an accredited university degree.'}</Notice>
        </div>
        <Async state={courses} skeleton={4}>{(list) => (
          <>
            {[1, 2, 3, 4].map((s) => {
              const sem = list.filter((c) => c.program === 'wisdom-code' && c.semester === s);
              const hours = sem.reduce((sum, c) => sum + (c.hours ?? 0), 0);
              return (
                <div key={s} className="mb-12">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mb-5">
                    <h3 className="h-display text-2xl text-bronze">{t.semester} {num(s, lang)}</h3>
                    <span className="hidden sm:block flex-1 h-px bg-bronze/40" />
                    <span className="text-xs text-sage">{num(sem.length, lang)} {ar ? 'مقررات' : 'courses'} · {num(hours, lang)} {ar ? 'ساعة' : 'hrs'}</span>
                  </div>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{sem.map((c) => <CourseCard key={c.slug} c={c} />)}</div>
                </div>
              );
            })}
          </>
        )}</Async>
        <div className="flex items-center gap-4 mb-5">
          <h3 className="h-display text-2xl text-bronze">{t.semester} {num(5, lang)}</h3><span className="flex-1 h-px bg-bronze/40" />
        </div>
        <div className="border border-dashed border-bronze p-6 md:p-8 flex flex-col sm:flex-row gap-5 sm:items-center bg-ivory/60">
          <Geo className="w-16 md:w-20 shrink-0 text-bronze" />
          <div>
            <h4 className="text-2xl">{ar ? 'مشروع التخرج النهائي' : 'Final Graduation Project'}</h4>
            <p className="mt-2 text-sm text-charcoal/70">{ar ? 'التفاصيل في انتظار التأكيد الأكاديمي النهائي.' : 'Details pending final academic confirmation.'}</p>
          </div>
        </div>
      </Section>
    </div>
  );
}
