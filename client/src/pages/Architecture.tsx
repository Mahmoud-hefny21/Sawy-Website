import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Async, Btn, Entries, Heading, Section, Tabs } from '../components/ui';
import { Gallery } from '../components/Gallery';

export default function Architecture() {
  const { ar, tr } = useLang();
  const { home, about } = useSettings().settings;
  const gallery = useApi(() => api.gallery().then((g) => g.filter((x) => x.album === 'architecture')));
  const [tab, setTab] = useState('photos');
  const tabs = ([['photos', ar ? 'الصور والرسومات' : 'Images'], ['projects', ar ? 'المشروعات' : 'Projects'], ['awards', ar ? 'الجوائز' : 'Awards']] as Array<[string, string]>)
    .filter(([id]) => id === 'photos' || about[id as 'projects' | 'awards'].length > 0);
  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="العمارة" en="Architecture" className="mb-4 md:mb-6" />
      <Tabs label={ar ? 'أقسام العمارة' : 'Architecture sections'} tabs={tabs} active={tab} onChange={setTab}>
        {tab === 'photos' && (
          <>
            <p className="mb-6 md:text-lg leading-relaxed text-charcoal/80 max-w-[62ch]">{tr(home.architectureIntro)}</p>
            <Async state={gallery} skeleton={6}>{(items) => <Gallery items={items} first={6} />}</Async>
          </>
        )}
        {tab === 'projects' && <Entries items={about.projects} />}
        {tab === 'awards' && <Entries items={about.awards} />}
      </Tabs>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <p>{ar ? 'لديك أرض أو مبنى يحتاج إلى رأي معماري؟' : 'Have a site or a building that needs an architect’s view?'}</p>
        <Btn to="/consultations#architectural">{ar ? 'احجز استشارة معمارية' : 'Book an architectural consultation'}</Btn>
      </div>
    </Section></div>
  );
}
