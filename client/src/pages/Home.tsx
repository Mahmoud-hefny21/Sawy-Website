import { api, useApi } from '../lib/api';
import { Link } from '../lib/router';
import { money, num, pad, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Async, BasisTag, Btn, Geo, Heading, Pending, Portrait, Section, Tag } from '../components/ui';
import { CourseCard, ProductCard } from '../components/cards';

const EXPERTISE: Array<[string, string, string, string]> = [
  ['العمارة والتصميم', 'Architecture & Design', 'تطوير المشروعات المعمارية من الفكرة الأولى حتى التخطيط التفصيلي.', 'Developing architectural projects from first concept to detailed planning.'],
  ['البحث العلمي', 'Scientific Research', 'بحث في العمارة والهندسة والعلاقة بين الإنسان والمكان.', 'Research into architecture, geometry and the relationship between people and place.'],
  ['التصميم الواعي', 'Conscious Design', 'مقاربات تصميمية تجمع بين النسبة والضوء والشكل وتجربة الإنسان.', 'Design approaches that bring together proportion, light, form and human experience.'],
  ['التعليم', 'Education', 'التدريس الجامعي، والمقررات المتخصصة، ودبلومة شيفرة الحكمة.', 'University teaching, specialised courses and the Wisdom Code Diploma.'],
];

const RESEARCH_AREAS: Array<[string, string]> = [
  ['التدريس الجامعي', 'University Teaching'], ['الإشراف على الرسائل العلمية', 'Thesis Supervision'],
  ['الأبحاث المنشورة والمؤتمرات', 'Published Research & Conferences'], ['التجارب العلمية الجارية', 'Ongoing Scientific Experiments'],
  ['التعاونات البحثية', 'Research Collaborations'],
];

export default function Home() {
  const { lang, t, ar, tr } = useLang();
  const { profile } = useSettings().settings;
  const courses = useApi(() => api.courses());
  const consults = useApi(() => api.consultations());
  const events = useApi(() => api.events());
  const products = useApi(() => api.products());

  const bio = courses.data?.filter((c) => c.program === 'biogeometry') ?? [];
  const wc = courses.data?.filter((c) => c.program === 'wisdom-code') ?? [];
  const featured = [1, 2, 3, 4].map((s) => wc.find((c) => c.semester === s)).filter((c) => c != null);
  const upcoming = events.data?.filter((e) => e.status === 'upcoming') ?? [];

  return (
    <div className="fade">
      {/* HERO */}
      <section className="relative overflow-hidden grid-lines border-b border-sand/60 flex items-center min-h-[calc(100svh-5rem)]">
        <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-16 pt-3 pb-10 sm:pt-14 md:py-20 lg:py-24 grid lg:grid-cols-12 gap-5 sm:gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-7 relative z-10 order-2 lg:order-1 text-center lg:text-start">
            <p className="text-bronze text-[11px] sm:text-sm tracking-[.14em] sm:tracking-[.18em] uppercase font-ui">{t.tag}</p>
            <h1 className="h-display text-[2.35rem] sm:text-6xl lg:text-7xl leading-[1.05] mt-3 sm:mt-5">{t.name}</h1>
            <p lang={ar ? 'en' : 'ar'} className={`mt-1 sm:mt-2 text-lg sm:text-2xl text-sage ${ar ? 'en' : 'font-ar'}`}>{ar ? 'Mohamed Elsawy' : 'محمد الصاوي'}</p>
            <p className="mt-4 md:mt-8 max-w-xl mx-auto lg:mx-0 text-[15px] leading-[1.6] sm:text-lg sm:leading-relaxed text-charcoal/80">
              {tr(profile.heroIntro)}
            </p>
            <div className="mt-6 md:mt-10 grid grid-cols-2 sm:flex sm:justify-center lg:justify-start gap-3">
              <Btn to="/academy" className="max-sm:!px-3">{t.explore}</Btn>
              <Btn to="/consultations" variant="outline" className="max-sm:!px-3">{t.book}</Btn>
            </div>
          </div>
          <div className="lg:col-span-5 relative order-1 lg:order-2 flex justify-center">
            <div className="relative aspect-[3/4] h-[clamp(90px,calc(100svh-500px),220px)] sm:h-auto sm:w-[210px] md:w-[220px] lg:w-[78%] lg:max-w-[380px] my-2 sm:my-4 lg:my-0">
              <Geo spin className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] max-w-none text-bronze/35 pointer-events-none" />
              <Portrait src={profile.portraitUrl} className="relative" />
            </div>
          </div>
        </div>
      </section>

      {/* 01 EXPERTISE */}
      <Section>
        <Heading n={1} ar="مجالات الخبرة الأكاديمية" en="Academic Expertise" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-px bg-sand/70 border border-sand/70">
          {EXPERTISE.map(([a, e, da, de], i) => (
            <div key={e} className="bg-ivory p-6 md:p-8">
              <span className="text-bronze text-sm tabular-nums">{pad(i + 1, lang)}</span>
              <h3 className="mt-4 text-xl">{ar ? a : e}</h3>
              <p lang={ar ? 'en' : 'ar'} className={`text-sm text-sage mt-1 ${ar ? 'en' : 'font-ar'}`}>{ar ? e : a}</p>
              <p className="mt-4 text-sm leading-relaxed text-charcoal/75">{ar ? da : de}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* 02 RESEARCH */}
      <Section className="bg-charcoal text-ivory relative overflow-hidden">
        <Geo className="absolute -top-32 -start-32 w-[420px] md:w-[520px] text-bronze/20 pointer-events-none" />
        <div className="relative grid lg:grid-cols-2 gap-10 lg:gap-12 items-center">
          <div>
            <Heading n={2} ar="البحث والعمل الأكاديمي" en="Research & Academic Work" light />
            <p className="-mt-2 text-ivory/70 leading-relaxed max-w-md">{ar ? 'نشاط أكاديمي متكامل يمتد من قاعة الدرس إلى المختبر والتعاون البحثي.' : 'Academic work that reaches from the lecture hall to the laboratory and research collaboration.'}</p>
            <div className="mt-8"><Btn to="/academic" variant="bronze">{ar ? 'استكشف الأكاديمية والبحث' : 'Explore Academic & Research'}</Btn></div>
          </div>
          <ul className="divide-y divide-ivory/15 border-y border-ivory/15">
            {RESEARCH_AREAS.map(([a, e], i) => (
              <li key={e}>
                <Link to="/academic" className="flex items-center gap-4 py-4 hover:text-sand transition-colors">
                  <span className="text-sand/70 text-xs w-6 tabular-nums">{pad(i + 1, lang)}</span>
                  <span className="flex-1">{ar ? a : e}</span>
                  <span aria-hidden="true" className="text-sand/60">{ar ? '←' : '→'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {/* 03 FEATURED COURSES */}
      <Section>
        <div className="flex flex-wrap items-end justify-between gap-x-4">
          <Heading n={3} ar="مقررات مختارة" en="Featured Courses" />
          <Link to="/academy" className="mb-8 md:mb-10 text-bronze text-sm border-b border-bronze/40 py-1">{ar ? 'كل المقررات ←' : 'All courses →'}</Link>
        </div>
        <Async state={courses} skeleton={4}>{() => (
          <>
            <div className="grid md:grid-cols-2 gap-5 mb-5">
              {bio.map((b) => (
                <Link key={b.slug} to={`/courses/${b.slug}`} className="group border border-sand/70 p-6 md:p-8 hover:border-bronze transition-colors flex gap-5 items-center">
                  <Geo className="w-16 md:w-20 shrink-0 text-bronze" />
                  <div>
                    {b.level && <Tag tone="bronze">{b.level[lang]}</Tag>}
                    <h3 className="mt-3 text-xl md:text-2xl group-hover:text-bronze transition-colors">{b.title[lang]}</h3>
                    {b.priceUsd != null && <p className="mt-1 text-sm text-bronze">{money(b.priceUsd, lang)}</p>}
                  </div>
                </Link>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{featured.map((c) => <CourseCard key={c.slug} c={c} />)}</div>
          </>
        )}</Async>
      </Section>

      {/* 04 DIPLOMA */}
      <Section className="bg-sand/25 border-y border-sand/60">
        <div className="grid lg:grid-cols-12 gap-10 items-start lg:items-center">
          <div className="lg:col-span-5">
            <Heading n={4} ar="دبلومة شيفرة الحكمة" en="Wisdom Code Diploma" />
            <p className="-mt-2 leading-relaxed text-charcoal/80">{ar ? 'برنامج من ستة عشر مقررًا موزعة على أربعة فصول دراسية، يليها فصل خامس لمشروع التخرج. يمكن التسجيل في كل مقرر على حدة.' : 'Sixteen courses across four taught semesters, followed by a fifth-semester graduation project. Each course can be taken individually.'}</p>
            <dl className="grid grid-cols-3 gap-3 sm:gap-4 mt-8 text-center">
              {([[num(16, lang), ar ? 'مقررًا' : 'courses'], [num(30, lang), ar ? 'ساعة لكل مقرر' : 'hours each'], [money(750, lang), ar ? 'لكل مقرر' : 'per course']] as const).map(([n, l]) => (
                <div key={l} className="border-t border-bronze pt-3">
                  <dt className="h-display text-2xl sm:text-3xl text-bronze whitespace-nowrap">{n}</dt>
                  <dd className="text-xs text-sage mt-1">{l}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8"><Btn to="/academy#diploma" className="w-full sm:w-auto">{ar ? 'كتالوج الدبلومة' : 'Diploma catalogue'}</Btn></div>
          </div>
          {/* Programme map: stacked rows on phones, five columns from tablet up */}
          <div className="lg:col-span-7 grid gap-4 sm:grid-cols-5 sm:gap-2">
            {[1, 2, 3, 4, 5].map((s) => (
              <div key={s} className="flex flex-col gap-2">
                <span className="text-xs text-sage sm:text-center">{t.semester} {num(s, lang)}</span>
                <div className="grid grid-cols-2 sm:grid-cols-1 gap-2">
                  {s < 5 ? wc.filter((c) => c.semester === s).map((c) => (
                    <Link key={c.slug} to={`/courses/${c.slug}`} className="text-xs leading-snug p-3 sm:min-h-[76px] border border-sand bg-ivory hover:border-bronze hover:text-bronze transition-colors">{c.title[lang]}</Link>
                  )) : (
                    <Link to="/academy#diploma" className="col-span-2 sm:col-span-1 text-xs leading-snug p-3 sm:min-h-[76px] border border-dashed border-bronze text-bronze">{ar ? 'مشروع التخرج' : 'Graduation Project'}</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* 05 CONSULTATIONS */}
      <Section>
        <Heading n={5} ar="الاستشارات" en="Consultations" />
        <Async state={consults}>{(list) => (
          <div className="grid md:grid-cols-3 gap-5">
            {list.map((c, i) => (
              <Link key={c.slug} to={`/consultations#${c.slug}`} className="group border border-sand/70 p-6 md:p-8 hover:border-bronze transition-colors flex flex-col">
                <span className="h-display text-4xl md:text-5xl text-sand group-hover:text-bronze transition-colors tabular-nums">{pad(i + 1, lang)}</span>
                <h3 className="mt-5 text-xl leading-snug">{c.title[lang]}</h3>
                <p className="mt-3 text-sm text-charcoal/70 leading-relaxed flex-1">{c.intro[lang]}</p>
                <div className="mt-6"><BasisTag basis={c.basis} /></div>
              </Link>
            ))}
          </div>
        )}</Async>
      </Section>

      {/* 06–07 EVENTS + PRODUCTS */}
      <Section className="border-t border-sand/60">
        <div className="grid lg:grid-cols-2 gap-14 lg:gap-16">
          <div>
            <Heading n={6} ar="الفعاليات القادمة" en="Upcoming Events" />
            <Async state={events} skeleton={2} empty={<p className="text-sage">{ar ? 'يُعلن عن الفعاليات القادمة قريبًا.' : 'Upcoming events will be announced soon.'}</p>}>{() => upcoming.length ? (
              <ul className="border-t border-sand">
                {upcoming.map((e) => (
                  <li key={e.slug}>
                    <Link to={`/events/${e.slug}`} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-4 border-b border-sand hover:text-bronze transition-colors">
                      <span>{e.title[lang]}</span>
                      {e.startsAt ? <span className="text-sm text-sage">{new Date(e.startsAt).toLocaleDateString(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium' })}</span> : <Pending />}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sage text-sm">{ar ? 'يُعلن عن الفعاليات القادمة قريبًا.' : 'Upcoming events will be announced soon.'}</p>}</Async>
            <div className="mt-6"><Btn to="/events" variant="outline">{ar ? 'كل الفعاليات' : 'All events'}</Btn></div>
          </div>
          <div>
            <Heading n={7} ar="المنتجات" en="Products" />
            <Async state={products} skeleton={2}>{(list) => (
              <div className="grid grid-cols-2 gap-4">{list.slice(0, 2).map((p) => <ProductCard key={p.slug} p={p} />)}</div>
            )}</Async>
            <div className="mt-6"><Btn to="/shop" variant="outline">{ar ? 'المتجر' : 'Shop'}</Btn></div>
          </div>
        </div>
      </Section>
    </div>
  );
}
