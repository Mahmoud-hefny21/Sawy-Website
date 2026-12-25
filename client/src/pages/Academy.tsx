import { useEffect } from 'react';
import { api, useApi } from '../lib/api';
import { useHashTab, useRouter } from '../lib/router';
import { num, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { sized } from '../lib/media';
import type { Course } from '../lib/types';
import { Async, Btn, Figure, Filter, Fold, Heading, Img, Notice, Prose, Section, Tabs, TextLink } from '../components/ui';
import { CourseRows, LevelCard } from '../components/cards';
import { Gallery } from '../components/Gallery';

function ShortCourse({ c }: { c: Course }) {
  const { t, ar, tr } = useLang();
  return (
    <div className="grid md:grid-cols-12 gap-6 md:gap-12 items-center">
      {c.imageUrl && <Img src={c.imageUrl} eager sizes="(min-width: 768px) 55vw, 100vw" className="md:col-span-7 rounded-2xl w-full aspect-[16/10] object-cover" />}
      <div className="md:col-span-5">
        <Heading ar={c.title.ar} en={c.title.en} className="mb-4" />
        {c.overview && <p className="leading-relaxed text-charcoal/80">{tr(c.overview).split(/\n{2,}/)[0]}</p>}
        <div className="mt-6 flex flex-wrap gap-3"><Btn to={`/book?for=${c.slug}`}>{t.enrol}</Btn><Btn to={`/courses/${c.slug}`} variant="outline">{ar ? 'تفاصيل الكورس' : 'See the course'}</Btn></div>
      </div>
    </div>
  );
}

function BioGeometry({ levels }: { levels: Course[] }) {
  const { ar } = useLang();
  const { diploma } = useSettings().settings;
  return (
    <>
      <div className="grid sm:grid-cols-3 gap-4 lg:gap-6">{levels.map((c) => <LevelCard key={c.slug} c={c} />)}</div>
      {diploma.videoUrl && (
        <div className="mt-8 border-t border-sand">
          <Fold title={ar ? 'فيديو تعريفي بالبايوجيومتري' : 'An introduction to BioGeometry (video in Arabic)'}>
            <video controls preload="none" playsInline poster={diploma.videoPosterUrl ? sized(diploma.videoPosterUrl, 1200) : undefined} src={diploma.videoUrl} className="w-full max-w-3xl aspect-video rounded-2xl bg-charcoal" />
          </Fold>
        </div>
      )}
    </>
  );
}

/** One semester at a time; the star lights the points of the semester that is open. */
function Diploma({ courses }: { courses: Course[] }) {
  const { lang, t, ar, tr } = useLang();
  const { loc, navigate, active: shown } = useRouter();
  const { diploma } = useSettings().settings;
  const semesters = [...new Set(courses.map((c) => c.semester))];
  const PROJECT = 'semester-project';
  const options = [...semesters.map((s): [string, string] => [`semester-${s}`, `${t.semester} ${num(s ?? '', lang)}`]), ...(diploma.projectText ? [[PROJECT, tr(diploma.projectTitle)] as [string, string]] : [])];
  const active = options.some(([id]) => id === loc.hash) ? loc.hash : options[0][0];
  const list = courses.filter((c) => `semester-${c.semester}` === active);
  const from = courses.indexOf(list[0]);
  // Arriving from a link to one semester: go to it
  useEffect(() => { if (shown && loc.hash.startsWith('semester-')) document.getElementById('semesters')?.scrollIntoView(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="flex flex-wrap items-start gap-x-10 gap-y-4">
        <Prose text={tr(diploma.intro)} className="flex-[1_1_20rem]" />
        {diploma.notice && <div className="flex-[1_1_16rem] max-w-sm"><Notice>{tr(diploma.notice)}</Notice></div>}
      </div>
      <div id="semesters" className="mt-8 grid md:grid-cols-[14rem_1fr] lg:grid-cols-[18rem_1fr] gap-x-10 gap-y-4 items-start scroll-mt-24">
        <div className="bg-charcoal rounded-2xl grid place-items-center p-3 md:p-6 md:aspect-square">
          <Figure program="wisdom-code" n={courses.length} lit={list.length ? [from, from + list.length] : [0, courses.length]} className="w-28 md:w-full text-gold" />
        </div>
        <div>
          <Filter label={ar ? 'فصول الدبلومة' : 'Diploma semesters'} value={active} onChange={(id) => navigate(`#${id}`)} options={options}
            className="grid grid-cols-2 sm:grid-cols-4 xl:flex *:px-2 xl:*:px-4 *:last:odd:col-span-full" />
          <div key={active} className="fade">
            {active === PROJECT ? <Prose text={tr(diploma.projectText)} /> : <CourseRows list={list} />}
          </div>
          <TextLink to="/contact" className="mt-5">{ar ? 'اسأل عن موعد الدفعة القادمة' : 'Ask when the next group starts'}</TextLink>
        </div>
      </div>
    </>
  );
}

function Programmes({ courses }: { courses: Course[] }) {
  const { ar, tr } = useLang();
  const { loc } = useRouter();
  const { diploma } = useSettings().settings;
  const gallery = useApi(() => api.gallery());
  const people = gallery.data?.filter((g) => g.album === 'courses') ?? [];
  const short = courses.filter((c) => c.program === 'noor-maknoon'), bio = courses.filter((c) => c.program === 'biogeometry'), dip = courses.filter((c) => c.program === 'wisdom-code');
  const tabs = [
    ...short.map((c): [string, string] => [c.slug, tr(c.title).split(':')[0]]),
    bio.length > 0 && ['biogeometry', ar ? 'البايوجيومتري' : 'BioGeometry'],
    dip.length > 0 && ['diploma', tr(diploma.title)],
    people.length > 0 && ['photos', ar ? 'صور المشاركين' : 'Participant photos'],
  ].filter((x): x is [string, string] => !!x);
  const [active, open] = useHashTab(tabs.map(([id]) => id), loc.hash.startsWith('semester-') ? 'diploma' : undefined);
  const course = short.find((c) => c.slug === active);
  return (
    <Tabs label={ar ? 'البرامج' : 'Programmes'} tabs={tabs} active={active} onChange={open}>
      {course && <ShortCourse c={course} />}
      {active === 'biogeometry' && <BioGeometry levels={bio} />}
      {active === 'diploma' && <Diploma courses={dip} />}
      {active === 'photos' && <Gallery items={people} uniform first={8} />}
    </Tabs>
  );
}

export default function Academy() {
  const courses = useApi(() => api.courses());
  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="البرامج والمقررات" en="Programmes & Courses" className="mb-3 md:mb-5" />
      <Async state={courses}>{(list) => <Programmes courses={list} />}</Async>
    </Section></div>
  );
}
