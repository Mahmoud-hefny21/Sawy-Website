import { api, useApi } from '../lib/api';
import { Link } from '../lib/router';
import { num, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { sized, srcSet } from '../lib/media';
import { Async, Btn, Heading, Img, Section } from '../components/ui';
import { ConsultCard, Cover, Steps } from '../components/cards';
import { Gallery } from '../components/Gallery';
import { fmtDates } from './Events';

const TextLink = ({ to, children }: { to: string; children: string }) =>
  <Link to={to} className="inline-block py-1 text-bronzedk border-b border-bronze/50 hover:border-bronzedk">{children}</Link>;

export default function Home() {
  const { lang, t, ar, tr } = useLang();
  const { profile, home, diploma, academy } = useSettings().settings;
  const courses = useApi(() => api.courses());
  const consults = useApi(() => api.consultations());
  const events = useApi(() => api.events());
  const products = useApi(() => api.products());
  const research = useApi(() => api.research());
  const gallery = useApi(() => api.gallery());

  const by = (p: string) => courses.data?.filter((c) => c.program === p) ?? [];
  const noor = by('noor-maknoon')[0], bio = by('biogeometry'), dip = by('wisdom-code');
  const upcoming = events.data?.filter((e) => e.status === 'upcoming') ?? [];
  // The first three architecture photos are the sequence: drawing, model, building
  const steps = gallery.data?.filter((g) => g.album === 'architecture').slice(0, 3) ?? [];
  const people = gallery.data?.filter((g) => g.album === 'courses').slice(0, 4) ?? [];
  const papers = research.data?.filter((r) => r.type === 'publication') ?? [];
  const withAbstract = papers.filter((r) => r.summary).slice(0, 4);

  return (
    <div>
      {/* Hero: exactly one screen on every device; the portrait fills the side from desktop up */}
      <section className={`relative overflow-hidden min-h-[calc(100svh-5rem)] flex flex-col lg:flex-row lg:items-stretch ${profile.portraitUrl ? 'bg-[#EFE3CB]' : 'justify-center bg-ivory'} lg:bg-ivory`}>
        {profile.portraitUrl && (
          <div className="relative flex-1 min-h-[180px] max-h-[52svh] lg:max-h-none lg:order-2 lg:flex-none lg:w-[42%]">
            <img src={sized(profile.portraitUrl, 1200)} srcSet={srcSet(profile.portraitUrl)} sizes="(min-width: 1024px) 42vw, 100vw" alt={t.name} fetchPriority="high"
              className="absolute inset-0 w-full h-full object-cover object-[50%_22%] sm:object-contain sm:object-center lg:object-cover lg:object-[50%_30%]" />
          </div>
        )}
        <div className="fade bg-ivory lg:flex-1 flex items-center px-5 sm:px-8 lg:px-16 py-8 sm:py-10 lg:py-16 max-lg:my-auto max-lg:[div+&]:mb-0">
          <div className="w-full max-w-xl mx-auto text-center lg:text-start">
            <h1 className="h-display text-[2.35rem] sm:text-6xl lg:text-[4.25rem] leading-[1.15]">{tr(academy.name)}</h1>
            <p className="mt-2 sm:mt-4 text-bronzedk sm:text-xl">{ar ? `مع ${t.name}` : `with ${t.name}`}</p>
            <p className="mt-4 sm:mt-7 text-[15px] leading-[1.7] sm:text-lg sm:leading-relaxed text-charcoal/80">{tr(academy.intro)}</p>
            <div className="mt-6 sm:mt-10 grid grid-cols-2 sm:flex sm:justify-center lg:justify-start gap-3">
              <Btn to="/book" className="max-sm:!px-3">{t.enrol}</Btn>
              <Btn to="/academy" variant="outline" className="max-sm:!px-3">{t.explore}</Btn>
            </div>
          </div>
        </div>
      </section>

      {/* Academy */}
      <Section>
        <Heading ar="برامج الأكاديمية" en="Programmes" />
        <Async state={courses} skeleton={3}>{() => (
          <div className="space-y-14 md:space-y-20">
            {noor && (
              <div className="grid md:grid-cols-12 gap-6 md:gap-12 items-center">
                {noor.imageUrl && <Link to={`/courses/${noor.slug}`} tabIndex={-1} aria-hidden="true" className="md:col-span-7"><Img src={noor.imageUrl} sizes="(min-width: 768px) 55vw, 100vw" className="w-full aspect-[4/3] object-cover" /></Link>}
                <div className="md:col-span-5">
                  <h3 className="text-2xl md:text-3xl leading-snug">{tr(noor.title)}</h3>
                  <p className="mt-4 leading-relaxed text-charcoal/80">{tr(noor.overview).split(/\n{2,}/)[0]}</p>
                  <div className="mt-6"><Btn to={`/courses/${noor.slug}`}>{ar ? 'تفاصيل الكورس' : 'See the course'}</Btn></div>
                </div>
              </div>
            )}
            <div className="grid md:grid-cols-12 gap-10 md:gap-12">
              {bio.length > 0 && (
                <div className="md:col-span-5">
                  <h3 className="text-2xl md:text-3xl">{ar ? 'البايوجيومتري' : 'BioGeometry'}</h3>
                  <ol className="mt-5 border-t border-sand">
                    {bio.map((b) => (
                      <li key={b.slug}><Link to={`/courses/${b.slug}`} className="group block py-4 border-b border-sand">
                        <span className="text-sm text-bronzedk">{tr(b.level)}{b.hours != null && <span className="text-sage">{ar ? '، ' : ', '}{num(b.hours, lang)} {t.hours}</span>}</span>
                        <span className="block mt-1 text-lg leading-snug group-hover:text-bronzedk">{tr(b.title)}</span>
                      </Link></li>
                    ))}
                  </ol>
                </div>
              )}
              {dip.length > 0 && (
                <div className="md:col-span-7">
                  <h3 className="text-2xl md:text-3xl">{tr(diploma.title)}</h3>
                  <div className="mt-5 grid sm:grid-cols-2 gap-x-8">
                    {[...new Set(dip.map((c) => c.semester))].map((s) => (
                      <div key={s} className="border-t border-sand py-4">
                        <p className="text-sm text-bronzedk">{t.semester} {num(s ?? '', lang)}</p>
                        <ul className="mt-1.5">
                          {dip.filter((c) => c.semester === s).map((c) => <li key={c.slug}><Link to={`/courses/${c.slug}`} className="block py-1 text-[15px] hover:text-bronzedk">{tr(c.title)}</Link></li>)}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3"><TextLink to="/academy#diploma">{ar ? 'نظام الدبلومة ومشروع التخرج' : 'How the diploma works'}</TextLink></div>
                </div>
              )}
            </div>
          </div>
        )}</Async>
      </Section>

      {upcoming.length > 0 && (
        <Section>
          <Heading ar="الفعاليات القادمة" en="Upcoming events" />
          <ul className="border-t border-sand">
            {upcoming.map((e) => (
              <li key={e.slug}><Link to={`/events/${e.slug}`} className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-6 py-4 border-b border-sand hover:text-bronzedk">
                <span className="text-lg">{tr(e.title)}</span><span className="text-sage">{fmtDates(e, lang)}</span>
              </Link></li>
            ))}
          </ul>
        </Section>
      )}

      {academy.steps.length > 0 && (
        <Section className="bg-sand/30">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8 md:mb-12">
            <Heading ar="كيف تسجّل" en="How to register" className="mb-0" />
            <Btn to="/book">{t.enrol}</Btn>
          </div>
          <Steps />
        </Section>
      )}

      <Section>
        <Heading ar="الاستشارات" en="Consultations" />
        <Async state={consults}>{(list) => <div className="grid md:grid-cols-3 gap-10">{list.map((c) => <ConsultCard key={c.slug} c={c} />)}</div>}</Async>
      </Section>

      {home.expertise.length > 0 && (
        <Section className="bg-charcoal text-ivory">
          <div className="grid lg:grid-cols-12 gap-x-12 gap-y-6 mb-10 md:mb-14">
            <Heading ar="من يدرّس لك" en="Who teaches you" light className="lg:col-span-5 mb-0" />
            <div className="lg:col-span-7">
              <p className="text-lg leading-relaxed text-ivory/85 max-w-[60ch]">{tr(profile.heroIntro)}</p>
              <Link to="/about" className="inline-block mt-4 py-1 text-sand border-b border-sand/50 hover:border-sand">{ar ? 'السيرة الكاملة للدكتور محمد الصاوي' : 'Dr Mohamed Elsawy’s full profile'}</Link>
            </div>
          </div>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            {home.expertise.map((x, i) => (
              <div key={i}>
                <dt className="text-xl text-sand">{tr(x.title)}</dt>
                <dd className="mt-3 text-[15px] leading-relaxed text-ivory/75">{tr(x.text)}</dd>
              </div>
            ))}
          </dl>
        </Section>
      )}

      {people.length > 0 && (
        <Section className="border-t border-sand/60">
          <h2 className="text-xl mb-5">{ar ? 'من ختام الكورسات' : 'At the end of our courses'}</h2>
          <Gallery items={people} uniform />
          <div className="mt-5"><TextLink to="/academy#photos">{ar ? 'كل صور المشاركين' : 'All participant photos'}</TextLink></div>
        </Section>
      )}

      {/* Research */}
      {withAbstract.length > 0 && (
        <section className="bg-[#030303] text-ivory">
          <div className="max-w-7xl mx-auto grid lg:grid-cols-12 items-stretch">
            {home.researchImageUrl && (
              <div className="lg:col-span-5 relative h-[70vw] max-h-[480px] lg:h-auto lg:max-h-none">
                <Img src={home.researchImageUrl} alt={t.name} sizes="(min-width: 1024px) 42vw, 100vw" className="absolute inset-0 w-full h-full object-contain lg:object-cover" />
              </div>
            )}
            <div className="lg:col-span-7 px-5 sm:px-8 lg:px-14 py-12 md:py-20">
              <Heading ar="الأبحاث" en="Research" light className="mb-4" />
              <p className="text-ivory/75 leading-relaxed max-w-[58ch]">{tr(home.researchIntro)}</p>
              <ul className="mt-8 border-t border-ivory/20">
                {withAbstract.map((r) => (
                  <li key={r.id}>
                    <Link to={`/academic#r${r.id}`} className="block py-4 border-b border-ivory/20 hover:text-sand transition-colors">
                      <span className="block leading-snug">{tr(r.title)}</span>
                      <span className="block mt-1.5 text-sm text-ivory/55">{[tr(r.col2), num(tr(r.col3), lang)].filter(Boolean).join(ar ? '، ' : ', ')}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-8"><Btn to="/academic" variant="bronze">{ar ? `كل الأبحاث (${num(papers.length, lang)})` : `All ${papers.length} papers`}</Btn></div>
            </div>
          </div>
        </section>
      )}

      {/* Architecture: the same building as a drawing, a model and a place */}
      {steps.length === 3 && (
        <Section>
          <div className="grid lg:grid-cols-12 gap-x-12 items-end mb-8 md:mb-12">
            <Heading ar="من الرسم إلى الشارع" en="From drawing to street" className="lg:col-span-5 mb-4 lg:mb-0" />
            <p className="lg:col-span-7 leading-relaxed text-charcoal/80 max-w-[62ch]">{tr(home.architectureIntro)}</p>
          </div>
          <ol className="grid gap-6 md:grid-cols-[3fr_4fr_6fr] md:gap-4 lg:gap-6 md:items-end">
            {steps.map((s, i) => (
              <li key={s.id}>
                <Link to="/architecture" className="group block">
                  <Img src={s.imageUrl} alt="" sizes="(min-width: 768px) 45vw, 100vw"
                    className={`w-full object-cover ${['aspect-[4/3] md:aspect-[3/4] object-top bg-white', 'aspect-[4/3] md:aspect-[4/5] bg-white', 'aspect-[4/3] md:aspect-[1/1]'][i]}`} />
                  <p className="mt-3 text-sm text-charcoal/75 group-hover:text-bronzedk md:min-h-12">{tr(s.caption)}</p>
                </Link>
              </li>
            ))}
          </ol>
          <div className="mt-8"><Btn to="/architecture" variant="outline">{ar ? 'شاهد الأعمال المعمارية' : 'See the architecture work'}</Btn></div>
        </Section>
      )}

      {/* Books */}
      {!!products.data?.length && (
        <Section className="bg-sand/30">
          <Heading ar="الكتب" en="Books" />
          <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
            {products.data.slice(0, 2).map((p) => (
              <Link key={p.slug} to={`/shop/${p.slug}`} className="group grid grid-cols-[2fr_3fr] gap-5 sm:gap-8 items-center">
                <Cover p={p} sizes="(min-width: 768px) 18vw, 40vw" />
                <span>
                  <span className="block text-xl md:text-2xl leading-snug group-hover:text-bronzedk transition-colors">{tr(p.title)}</span>
                  <span className="mt-3 text-[15px] leading-relaxed text-charcoal/75 line-clamp-5">{tr(p.description)}</span>
                </span>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
