import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { Link } from '../lib/router';
import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Async, Btn, Figure, Geo, Heading, Img, LogoGold, Section, Tabs, TextLink } from '../components/ui';
import { Chevron, Steps } from '../components/cards';
import { Gallery } from '../components/Gallery';
import { fmtDates } from './Events';

const PORTRAIT = 'https://res.cloudinary.com/dksecydgj/image/upload/elsawy/site/portrait-bw.jpg';

/** The homepage only introduces: every subject has its own page or tab, and each link opens it. */
export default function Home() {
  const { lang, t, ar, tr } = useLang();
  const { profile, home, diploma, academy } = useSettings().settings;
  const courses = useApi(() => api.courses());
  const events = useApi(() => api.events());
  const products = useApi(() => api.products());
  const gallery = useApi(() => api.gallery());
  const [tab, setTab] = useState('teacher');

  const by = (p: string) => courses.data?.filter((c) => c.program === p) ?? [];
  const noor = by('noor-maknoon')[0], bio = by('biogeometry'), dip = by('wisdom-code');
  const upcoming = events.data?.filter((e) => e.status === 'upcoming') ?? [];
  const album = (a: string) => gallery.data?.filter((g) => g.album === a) ?? [];
  // Photos that aren't already on a course card
  const people = album('courses').filter((g) => !courses.data?.some((c) => c.imageUrl === g.imageUrl)).slice(0, 4);

  const programmes = [
    noor && { to: `/academy#${noor.slug}`, program: noor.program, n: noor.syllabus.length, title: tr(noor.title).split(':')[0], kind: ar ? 'كورس قصير' : 'Short course', },
    bio.length > 0 && { to: '/academy#biogeometry', program: bio[0].program, n: bio.length, title: ar ? 'البايوجيومتري' : 'BioGeometry', kind: ar ? 'كورسات متدرجة' : 'Courses in levels', },
    dip.length > 0 && { to: '/academy#diploma', program: dip[0].program, n: dip.length, title: tr(diploma.title), kind: ar ? 'برنامج كامل' : 'Full programme', },
  ].filter((x) => !!x);
  const tabs = [
    tr(profile.heroIntro) && ['teacher', ar ? 'من يدرّس لك' : 'Who teaches you'],
    academy.steps.length > 0 && ['steps', ar ? 'كيف تسجّل' : 'How to register'],
    people.length > 0 && ['photos', ar ? 'من كورساتنا' : 'From our courses'],
    ['more', ar ? 'أيضًا عندنا' : 'Also here'],
  ].filter((x): x is [string, string] => !!x);
  const active = tabs.some(([id]) => id === tab) ? tab : tabs[0][0];
  const more = [
    { to: '/consultations', title: ar ? 'الاستشارات' : 'Consultations', text: ar ? 'لبيتك أو مشروعك أو لنفسك' : 'For your home, project or self', image: null },
    { to: '/shop', title: ar ? 'الكتب' : 'Books', text: ar ? 'مؤلفات د. الصاوي' : 'Written by Dr Elsawy', image: products.data?.[0]?.imageUrl },
    { to: '/academic', title: ar ? 'الأبحاث' : 'Research', text: ar ? 'ملخصات الأبحاث المنشورة' : 'Abstracts of published papers', image: home.researchImageUrl },
    { to: '/architecture', title: ar ? 'العمارة' : 'Architecture', text: ar ? 'من الرسم إلى الشارع' : 'From drawing to street', image: album('architecture')[2]?.imageUrl },
  ];

  return (
    <>
      {/* Exactly the first screen on every device: the photo takes whatever height the text and buttons leave */}
      <section className="relative isolate overflow-hidden bg-charcoal text-ivory min-h-[calc(100svh-var(--bar)-1px)] flex flex-col lg:grid lg:grid-cols-[1fr_1.15fr]">
        {/* Black in the portrait turns into the midnight ground ("lighten"), so it needs no frame. No transform or z-index on its parents: they would stop the blending */}
        <div className="relative flex-[99_1_0%] min-h-26 max-lg:max-h-[118vw] lg:order-2">
          <div className="absolute inset-0 flex justify-center">
            <div className="relative h-full aspect-[912/1280]">
              <span className="absolute left-1/2 top-[38%] w-[150%] -translate-1/2 pointer-events-none"><Geo className="halo w-full text-gold/70" /></span>
              <span className="absolute -inset-x-full top-0 h-1/5 bg-linear-to-b from-charcoal to-transparent" />
              <Img src={PORTRAIT} eager alt={t.name} sizes="(min-width: 1024px) 45vw, 80vw" className="relative w-full h-full object-cover mix-blend-lighten" />
            </div>
          </div>
          <span className="absolute inset-x-0 bottom-0 h-1/4 bg-linear-to-t from-charcoal to-transparent" />
        </div>
        <div className="fade relative max-lg:grow flex items-center px-5 sm:px-8 lg:pe-8 lg:ps-[max(4rem,calc((100vw-72rem)/2))] pt-4 pb-7 sm:pb-12 lg:py-14">
          <div className="w-full max-w-xl">
            <LogoGold className="hidden lg:block w-28 mb-6" />
            <h1 className="font-wordmark font-medium text-[2.6rem] sm:text-6xl xl:text-7xl leading-[1.15]">{tr(academy.name)}</h1>
            <p className="mt-1 sm:mt-3 text-gold sm:text-xl">{ar ? `مع ${t.name}` : `with ${t.name}`}</p>
            <p className="mt-4 sm:mt-6 leading-relaxed sm:text-lg text-ivory/85">{tr(academy.intro)}</p>
            <div className="mt-6 sm:mt-8 grid grid-cols-2 sm:flex gap-3">
              <Btn to="/book" variant="gold">{t.enrol}</Btn>
              <Btn to="/academy" variant="ghost">{t.explore}</Btn>
            </div>
          </div>
        </div>
      </section>

      <Section>
        <Heading ar="اختر برنامجك" en="Choose your programme" className="mb-2 md:mb-6" />
        <Async state={courses}>{() => (
          <ul className="max-md:divide-y divide-sand grid md:grid-cols-3 md:gap-8">
            {programmes.map((p) => (
              <li key={p.to}><Link to={p.to} className="group flex md:flex-col items-center md:text-center gap-5 md:gap-6 py-4 md:py-6">
                <Figure program={p.program} n={p.n} className="w-20 md:w-52 lg:w-60 max-md:[stroke-width:4] md:[stroke-width:1.5] shrink-0 text-bronze transition-transform duration-700 motion-safe:group-hover:rotate-12" />
                <span className="flex-1">
                  <span className="block h-display text-xl md:text-2xl leading-snug group-hover:text-bronzedk transition-colors">{p.title}</span>
                  <span className="block mt-1 text-sage">{p.kind}</span>
                </span>
                <span className="md:hidden"><Chevron /></span>
              </Link></li>
            ))}
          </ul>
        )}</Async>
      </Section>

      {upcoming.length > 0 && (
        <Section flush>
          <Heading ar="الفعاليات القادمة" en="Upcoming events" className="mb-4" />
          <ul className="border-t border-sand">
            {upcoming.map((e) => (
              <li key={e.slug}><Link to={`/events/${e.slug}`} className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-6 py-4 border-b border-sand hover:text-bronzedk">
                <span className="text-lg">{tr(e.title)}</span><span className="text-sage">{fmtDates(e, lang)}</span>
              </Link></li>
            ))}
          </ul>
        </Section>
      )}

      <Section className="bg-sand/25">
        <Tabs label={ar ? 'عن الأكاديمية' : 'About the academy'} tabs={tabs} active={active} onChange={setTab}>
          {active === 'teacher' && (
            <div className="grid grid-cols-[1fr_2fr] md:grid-cols-[14rem_1fr] gap-x-4 gap-y-4 md:gap-x-10 items-center">
              {profile.portraitUrl && <Img src={profile.portraitUrl} alt="" sizes="(min-width: 768px) 14rem, 33vw" className="md:row-span-2 w-full aspect-[4/5] object-cover object-top rounded-2xl" />}
              <div className={profile.portraitUrl ? 'md:self-end' : 'col-span-full'}>
                <h2 className="h-display text-2xl md:text-3xl">{t.name}</h2>
                {home.expertise.length > 0 && <p className="mt-2 text-sm md:text-base leading-relaxed text-sage">{home.expertise.map((x) => tr(x.title)).join(ar ? '، ' : ', ')}</p>}
              </div>
              <div className={profile.portraitUrl ? 'max-md:col-span-full md:self-start' : 'col-span-full'}>
                <p className="md:text-lg leading-relaxed max-w-[60ch]">{tr(profile.heroIntro)}</p>
                <TextLink to="/about" className="mt-3">{ar ? 'السيرة الكاملة' : 'Full profile'}</TextLink>
              </div>
            </div>
          )}
          {active === 'steps' && <><Steps /><Btn to="/book" className="mt-7">{t.enrol}</Btn></>}
          {active === 'more' && (
            <ul className="grid md:grid-cols-2 gap-x-10 -mt-3 max-md:divide-y divide-sand">
              {more.map((m) => (
                <li key={m.to} className="md:border-b border-sand"><Link to={m.to} className="group flex items-center gap-4 py-3 md:py-4">
                  <span className="grid place-items-center w-16 h-16 md:w-20 md:h-20 shrink-0 overflow-hidden rounded-xl bg-charcoal">
                    {m.image ? <Img src={m.image} sizes="5rem" className="w-full h-full object-cover" /> : <Geo className="w-4/5 text-gold" />}
                  </span>
                  <span className="flex-1">
                    <span className="block text-lg leading-snug group-hover:text-bronzedk transition-colors">{m.title}</span>
                    <span className="block text-sm text-charcoal/75">{m.text}</span>
                  </span>
                  <Chevron />
                </Link></li>
              ))}
            </ul>
          )}
          {active === 'photos' && <><Gallery items={people} uniform /><TextLink to="/academy#photos" className="mt-4">{ar ? 'كل الصور' : 'All photos'}</TextLink></>}
        </Tabs>
      </Section>
    </>
  );
}
