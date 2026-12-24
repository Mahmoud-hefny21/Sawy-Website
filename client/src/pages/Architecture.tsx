import { api, useApi } from '../lib/api';
import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Async, Btn, Entries, Heading, Section } from '../components/ui';
import { Gallery } from '../components/Gallery';

export default function Architecture() {
  const { ar, tr } = useLang();
  const { home, about } = useSettings().settings;
  const gallery = useApi(() => api.gallery().then((g) => g.filter((x) => x.album === 'architecture')));
  return (
    <div className="fade">
      <Section>
        <Heading as="h1" ar="العمارة" en="Architecture" />
        <p className="-mt-2 mb-10 md:mb-14 text-lg leading-relaxed text-charcoal/80 max-w-[62ch]">{tr(home.architectureIntro)}</p>
        <Async state={gallery} skeleton={6}>{(items) => <Gallery items={items} />}</Async>
      </Section>
      {(about.projects.length > 0 || about.awards.length > 0) && (
        <Section className="bg-sand/20 border-t border-sand/60">
          <div className="grid lg:grid-cols-2 gap-14">
            {about.projects.length > 0 && <div><Heading ar="مشروعات مختارة" en="Selected projects" className="mb-5" /><Entries items={about.projects} /></div>}
            <div>
              {about.awards.length > 0 && <><Heading ar="الجوائز والتقديرات" en="Awards" className="mb-5" /><Entries items={about.awards} /></>}
              <p className="mt-10 leading-relaxed text-charcoal/80 max-w-[55ch]">{ar ? 'لديك أرض أو مبنى أو فكرة تحتاج إلى رأي معماري؟' : 'Have a site, a building or an idea that needs an architect’s view?'}</p>
              <div className="mt-4"><Btn to="/consultations#architectural">{ar ? 'احجز استشارة معمارية' : 'Book an architectural consultation'}</Btn></div>
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}
