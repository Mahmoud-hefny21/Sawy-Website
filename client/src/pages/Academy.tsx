import { useEffect } from 'react';
import { api, useApi } from '../lib/api';
import { Link, useRouter } from '../lib/router';
import { num, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { sized } from '../lib/media';
import { Async, Btn, Heading, Img, Notice, Prose, Section } from '../components/ui';
import { CourseCard } from '../components/cards';
import { Gallery } from '../components/Gallery';

export default function Academy() {
  const { lang, t, ar, tr } = useLang();
  const { loc } = useRouter();
  const { diploma } = useSettings().settings;
  const courses = useApi(() => api.courses());
  const gallery = useApi(() => api.gallery());
  const people = gallery.data?.filter((g) => g.album === 'courses') ?? [];

  useEffect(() => {
    if (loc.hash && courses.data && gallery.data) document.getElementById(loc.hash)?.scrollIntoView();
  }, [loc.hash, courses.data, gallery.data]);

  return (
    <div className="fade">
      <Section className="!pb-0"><Heading as="h1" ar="البرامج والمقررات" en="Programmes & Courses" className="mb-0" /></Section>
      <Async state={courses}>{(list) => {
        const noor = list.filter((c) => c.program === 'noor-maknoon'), bio = list.filter((c) => c.program === 'biogeometry'), dip = list.filter((c) => c.program === 'wisdom-code');
        return (
          <>
            {noor.map((c) => (
              <Section key={c.slug} id={c.slug} className="!pt-10">
                <div className="grid md:grid-cols-12 gap-6 md:gap-12 items-center">
                  {c.imageUrl && <Img src={c.imageUrl} eager sizes="(min-width: 768px) 55vw, 100vw" className="md:col-span-7 w-full aspect-[4/3] object-cover" />}
                  <div className="md:col-span-5">
                    <Heading ar={c.title.ar} en={c.title.en} className="mb-4" />
                    {c.overview && <p className="leading-relaxed text-charcoal/80">{tr(c.overview).split(/\n{2,}/)[0]}</p>}
                    <div className="mt-6 flex flex-wrap gap-3"><Btn to={`/book?for=${c.slug}`}>{t.enrol}</Btn><Btn to={`/courses/${c.slug}`} variant="outline">{ar ? 'تفاصيل الكورس' : 'See the course'}</Btn></div>
                  </div>
                </div>
              </Section>
            ))}

            {bio.length > 0 && (
              <Section id="biogeometry" className="border-t border-sand/60">
                <Heading ar="البايوجيومتري" en="BioGeometry" />
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{bio.map((c) => <CourseCard key={c.slug} c={c} />)}</div>
                {diploma.videoUrl && (
                  <figure className="mt-10 max-w-3xl">
                    <video controls preload="none" playsInline poster={diploma.videoPosterUrl ? sized(diploma.videoPosterUrl, 1200) : undefined} src={diploma.videoUrl} className="w-full aspect-video bg-charcoal" />
                    <figcaption className="mt-3 text-sm text-charcoal/75">{ar ? 'فيديو تعريفي بالبايوجيومتري' : 'An introduction to BioGeometry (video in Arabic)'}</figcaption>
                  </figure>
                )}
              </Section>
            )}

            {dip.length > 0 && (
              <Section id="diploma" className="bg-sand/20 border-y border-sand/60">
                <Heading ar={diploma.title.ar} en={diploma.title.en} className="mb-5" />
                <div className="grid lg:grid-cols-3 gap-6 mb-12">
                  <Prose text={tr(diploma.intro)} className="lg:col-span-2" />
                  {diploma.notice && <div><Notice>{tr(diploma.notice)}</Notice></div>}
                </div>
                {[...new Set(dip.map((c) => c.semester))].map((s) => (
                  <div key={s} className="mb-12">
                    <h3 className="text-2xl text-bronzedk mb-5">{t.semester} {num(s ?? '', lang)}</h3>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{dip.filter((c) => c.semester === s).map((c) => <CourseCard key={c.slug} c={c} />)}</div>
                  </div>
                ))}
                {diploma.projectText && (
                  <div className="border-t-2 border-bronze pt-6">
                    <h3 className="text-2xl text-bronzedk mb-3">{tr(diploma.projectTitle)}</h3>
                    <Prose text={tr(diploma.projectText)} />
                  </div>
                )}
                <p className="mt-8"><Link to="/contact" className="text-bronzedk border-b border-bronze/50 py-1">{ar ? 'اسأل عن موعد الدفعة القادمة' : 'Ask when the next group starts'}</Link></p>
              </Section>
            )}
          </>
        );
      }}</Async>
      {people.length > 0 && (
        <Section id="photos">
          <Heading ar="من ختام الكورسات" en="At the end of our courses" />
          <Gallery items={people} uniform />
        </Section>
      )}
    </div>
  );
}
