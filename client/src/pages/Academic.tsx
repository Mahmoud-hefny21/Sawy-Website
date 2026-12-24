import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { num, useLang } from '../lib/i18n';
import { Link } from '../lib/router';
import { useSettings } from '../lib/settings';
import type { ResearchItem, ResearchType } from '../lib/types';
import { Async, BackLink, Heading, Prose, Section, Tag } from '../components/ui';

const SECTIONS: Array<[type: ResearchType, ar: string, en: string]> = [
  ['publication', 'الأبحاث المنشورة', 'Published research'],
  ['supervision', 'الإشراف على الرسائل', 'Thesis supervision'],
  ['teaching', 'التدريس الجامعي', 'University teaching'],
  ['experiment', 'التجارب الجارية', 'Ongoing experiments'],
  ['collaboration', 'التعاون والتحكيم', 'Collaboration and refereeing'],
];

function Item({ r }: { r: ResearchItem }) {
  const { lang, ar, tr } = useLang();
  const other = ar ? r.title.en : r.title.ar;
  return (
    <li className="py-6 border-b border-sand/70 grid sm:grid-cols-[6.5rem_1fr] gap-x-6 gap-y-1">
      <span className="text-sm text-bronzedk tabular-nums sm:pt-1">{r.col3 && num(tr(r.col3), lang)}</span>
      <div className="max-w-[70ch]">
        <h3 className="text-lg leading-snug">{r.summary ? <Link to={`/research/${r.id}`} className="hover:text-bronzedk transition-colors">{tr(r.title)}</Link> : tr(r.title)}</h3>
        {r.type === 'publication' && other !== tr(r.title) && <p lang={ar ? 'en' : 'ar'} dir={ar ? 'ltr' : 'rtl'} className="mt-1 text-sm text-sage leading-relaxed" style={{ textAlign: ar ? 'right' : 'left' }}>{other}</p>}
        {r.authors && <p className="mt-2 text-sm text-charcoal/75">{tr(r.authors)}</p>}
        {r.col2 && <p className="mt-1 text-sm text-charcoal/75">{tr(r.col2)}</p>}
        {r.type === 'supervision' && r.status === 'ongoing' && <p className="mt-2"><Tag tone="sage">{ar ? 'جارية' : 'Ongoing'}</Tag></p>}
        {r.summary && (
          <>
            <p className="mt-3 text-[15px] leading-relaxed text-charcoal/80 line-clamp-2">{tr(r.summary)}</p>
            <Link to={`/research/${r.id}`} aria-label={`${ar ? 'اقرأ ملخص' : 'Read the abstract of'}: ${tr(r.title)}`} className="inline-block mt-2 py-1 text-bronzedk border-b border-bronze/50 hover:border-bronzedk">{ar ? 'اقرأ الملخص' : 'Read the abstract'}</Link>
          </>
        )}
        {r.url && !r.summary && <a href={r.url} target="_blank" rel="noreferrer" className="inline-block mt-2 py-1 text-sm text-bronzedk border-b border-bronze/50 hover:border-bronzedk">{ar ? 'صفحة البحث لدى الناشر' : 'Publisher’s page'}</a>}
      </div>
    </li>
  );
}

export default function Academic() {
  const { lang, ar, tr } = useLang();
  const { home } = useSettings().settings;
  const [tab, setTab] = useState<ResearchType | null>(null);
  const research = useApi(() => api.research());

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
              {all.filter((r) => r.type === active).map((r) => <Item key={r.id} r={r} />)}
            </ul>
          </>
        );
      }}</Async>
    </Section></div>
  );
}

export function Paper({ id }: { id: string }) {
  const { lang, ar, tr } = useLang();
  const papers = useApi(() => api.research().then((all) => all.filter((r) => r.type === 'publication')));
  return (
    <div className="fade"><Section tight>
      <BackLink to="/academic" />
      <div className="mt-6">
        <Async state={papers} skeleton={1}>{(all) => {
          const r = all.find((x) => String(x.id) === id);
          if (!r) return <Heading as="h1" ar="هذا البحث غير موجود" en="This paper was not found" />;
          const facts = ([
            [ar ? 'المؤلفون' : 'Authors', tr(r.authors)],
            [ar ? 'النشر' : 'Published in', tr(r.col2)],
            [ar ? 'السنة' : 'Year', num(tr(r.col3), lang)],
          ] as const).filter(([, v]) => v);
          const others = all.filter((x) => x.summary && x.id !== r.id).slice(0, 5);
          return (
            <div className="grid lg:grid-cols-12 gap-12 lg:gap-14">
              <article className="lg:col-span-8">
                <h1 className="h-display text-3xl sm:text-4xl md:text-5xl leading-[1.3] text-balance">{tr(r.title)}</h1>
                {r.title.ar !== r.title.en && <p lang={ar ? 'en' : 'ar'} dir={ar ? 'ltr' : 'rtl'} className="mt-4 text-sage leading-relaxed" style={{ textAlign: ar ? 'right' : 'left' }}>{ar ? r.title.en : r.title.ar}</p>}
                <dl className="mt-8 border-t border-sand">
                  {facts.map(([k, v]) => <div key={k} className="flex gap-6 border-b border-sand py-3"><dt className="text-sage w-20 shrink-0">{k}</dt><dd>{v}</dd></div>)}
                </dl>
                {r.summary && <><h2 className="h-display text-2xl md:text-3xl mt-10 mb-4">{ar ? 'ملخص البحث' : 'Abstract'}</h2><Prose text={tr(r.summary)} className="text-lg" /></>}
                {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="mt-8 inline-flex items-center justify-center min-h-12 px-6 border border-charcoal/40 text-sm hover:border-bronze hover:text-bronzedk transition-colors">{ar ? 'صفحة البحث لدى الناشر' : 'Publisher’s page'}</a>}
              </article>
              {others.length > 0 && (
                <aside className="lg:col-span-4">
                  <h2 className="h-display text-2xl mb-4">{ar ? 'أبحاث أخرى' : 'More papers'}</h2>
                  <ul className="border-t border-sand">
                    {others.map((x) => <li key={x.id}><Link to={`/research/${x.id}`} className="block py-4 border-b border-sand leading-snug hover:text-bronzedk transition-colors">{tr(x.title)}</Link></li>)}
                  </ul>
                </aside>
              )}
            </div>
          );
        }}</Async>
      </div>
    </Section></div>
  );
}
