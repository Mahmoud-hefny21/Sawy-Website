import { useEffect, useState } from 'react';
import { api, useApi } from '../lib/api';
import { num, useLang } from '../lib/i18n';
import { useRouter } from '../lib/router';
import { useSettings } from '../lib/settings';
import type { ResearchItem, ResearchType } from '../lib/types';
import { Async, Heading, Prose, Section, Tag } from '../components/ui';

const SECTIONS: Array<[type: ResearchType, ar: string, en: string]> = [
  ['publication', 'الأبحاث المنشورة', 'Published research'],
  ['supervision', 'الإشراف على الرسائل', 'Thesis supervision'],
  ['teaching', 'التدريس الجامعي', 'University teaching'],
  ['experiment', 'التجارب الجارية', 'Ongoing experiments'],
  ['collaboration', 'التعاون والتحكيم', 'Collaboration and refereeing'],
];

function Item({ r, open }: { r: ResearchItem; open: boolean }) {
  const { lang, ar, tr } = useLang();
  const other = ar ? r.title.en : r.title.ar;
  return (
    <li id={`r${r.id}`} className="py-6 border-b border-sand/70 grid sm:grid-cols-[6.5rem_1fr] gap-x-6 gap-y-1 scroll-mt-24">
      <span className="text-sm text-bronzedk tabular-nums sm:pt-1">{r.col3 && num(tr(r.col3), lang)}</span>
      <div className="max-w-[70ch]">
        <h3 className="text-lg leading-snug">{tr(r.title)}</h3>
        {r.type === 'publication' && other !== tr(r.title) && <p lang={ar ? 'en' : 'ar'} dir={ar ? 'ltr' : 'rtl'} className="mt-1 text-sm text-sage leading-relaxed" style={{ textAlign: ar ? 'right' : 'left' }}>{other}</p>}
        {r.authors && <p className="mt-2 text-sm text-charcoal/75">{tr(r.authors)}</p>}
        {r.col2 && <p className="mt-1 text-sm text-charcoal/75">{tr(r.col2)}</p>}
        {r.type === 'supervision' && r.status === 'ongoing' && <p className="mt-2"><Tag tone="sage">{ar ? 'جارية' : 'Ongoing'}</Tag></p>}
        {r.summary && (
          <details open={open} className="mt-3 group">
            <summary className="cursor-pointer w-fit py-1.5 text-sm text-bronzedk marker:text-bronze">{ar ? 'ملخص البحث' : 'Abstract'}</summary>
            <Prose text={tr(r.summary)} className="mt-2 text-[15px] text-charcoal/85" />
          </details>
        )}
        {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="inline-block mt-2 py-1 text-sm text-bronzedk border-b border-bronze/50 hover:border-bronzedk">{ar ? 'صفحة البحث لدى الناشر' : 'Publisher’s page'}</a>}
      </div>
    </li>
  );
}

export default function Academic() {
  const { lang, ar, tr } = useLang();
  const { loc } = useRouter();
  const { home } = useSettings().settings;
  const [tab, setTab] = useState<ResearchType | null>(null);
  const research = useApi(() => api.research());

  useEffect(() => { if (loc.hash && research.data) document.getElementById(loc.hash)?.scrollIntoView(); }, [loc.hash, research.data]);

  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الأبحاث والعمل الأكاديمي" en="Research & Academic Work" />
      <p className="-mt-2 mb-10 text-lg leading-relaxed text-charcoal/80 max-w-[62ch]">{tr(home.researchIntro)}</p>
      <Async state={research}>{(all) => {
        const tabs = SECTIONS.filter(([type]) => all.some((r) => r.type === type));
        const active = tab ?? tabs[0]?.[0];
        return (
          <>
            {/* Tabs scroll sideways on small screens instead of wrapping into a tall block */}
            <div className="-mx-5 sm:mx-0 px-5 sm:px-0 overflow-x-auto border-b border-sand" role="tablist" aria-label={ar ? 'أقسام العمل الأكاديمي' : 'Academic work sections'}>
              <div className="flex gap-1 w-max">
                {tabs.map(([type, a, e]) => (
                  <button key={type} role="tab" id={`tab-${type}`} aria-selected={active === type} aria-controls="research-panel" onClick={() => setTab(type)}
                    className={`px-4 min-h-12 whitespace-nowrap border-b-2 transition-colors ${active === type ? 'border-bronze text-bronzedk' : 'border-transparent hover:text-bronzedk'}`}>
                    {ar ? a : e} <span className="text-sm text-sage tabular-nums">{num(all.filter((r) => r.type === type).length, lang)}</span>
                  </button>
                ))}
              </div>
            </div>
            <ul id="research-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
              {all.filter((r) => r.type === active).map((r) => <Item key={r.id} r={r} open={loc.hash === `r${r.id}`} />)}
            </ul>
          </>
        );
      }}</Async>
    </Section></div>
  );
}
