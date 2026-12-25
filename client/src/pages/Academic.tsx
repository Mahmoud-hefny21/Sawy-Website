import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { num, useLang } from '../lib/i18n';
import { Link } from '../lib/router';
import { usePageTitle, useSettings } from '../lib/settings';
import type { ResearchItem, ResearchType } from '../lib/types';
import { Async, BackLink, Btn, Fold, Heading, Prose, Section, Tabs, Tag, TextLink } from '../components/ui';

const SECTIONS: Array<[type: ResearchType, ar: string, en: string]> = [
  ['publication', 'الأبحاث المنشورة', 'Published research'],
  ['supervision', 'الإشراف على الرسائل', 'Thesis supervision'],
  ['teaching', 'التدريس الجامعي', 'University teaching'],
  ['experiment', 'التجارب الجارية', 'Ongoing experiments'],
  ['collaboration', 'التعاون والتحكيم', 'Collaboration and refereeing'],
];

const FIRST = 3; // entries shown before "show all"

function Item({ r }: { r: ResearchItem }) {
  const { lang, ar, tr } = useLang();
  const other = ar ? r.title.en : r.title.ar;
  return (
    <li className="py-4 border-b border-sand/70 grid sm:grid-cols-[6.5rem_1fr] gap-x-6 gap-y-1">
      <span className="text-sm text-bronzedk tabular-nums sm:pt-1">{r.col3 && num(tr(r.col3), lang)}</span>
      <div className="max-w-[70ch]">
        <h3 className="text-lg leading-snug">{r.summary ? <Link to={`/research/${r.id}`} className="hover:text-bronzedk transition-colors">{tr(r.title)}</Link> : tr(r.title)}</h3>
        {r.type === 'publication' && other !== tr(r.title) && <p lang={ar ? 'en' : 'ar'} dir={ar ? 'ltr' : 'rtl'} className="mt-1 text-sm text-sage leading-relaxed max-sm:hidden" style={{ textAlign: ar ? 'right' : 'left' }}>{other}</p>}
        {r.authors && <p className={`mt-2 text-sm text-charcoal/75 ${r.summary ? 'max-sm:hidden' : ''}`}>{tr(r.authors)}</p>}
        {r.col2 && <p className="mt-1 text-sm text-charcoal/75">{tr(r.col2)}</p>}
        {r.type === 'supervision' && r.status === 'ongoing' && <p className="mt-2"><Tag tone="sage">{ar ? 'جارية' : 'Ongoing'}</Tag></p>}
        {r.summary && (
          <>
            <p className="mt-2 text-[15px] leading-relaxed text-charcoal/80 line-clamp-2 max-sm:hidden">{tr(r.summary)}</p>
            <TextLink to={`/research/${r.id}`} aria-label={`${ar ? 'اقرأ ملخص' : 'Read the abstract of'}: ${tr(r.title)}`} className="mt-2">{ar ? 'اقرأ الملخص' : 'Read the abstract'}</TextLink>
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
  const [showAll, setShowAll] = useState(false);
  const research = useApi(() => api.research());

  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الأبحاث والعمل الأكاديمي" en="Research & Academic Work" className="mb-6 md:mb-8" />
      <p className="mb-6 text-lg leading-relaxed text-charcoal/80 max-w-[62ch]">{tr(home.researchIntro)}</p>
      <Async state={research}>{(all) => {
        const tabs = SECTIONS.filter(([type]) => all.some((r) => r.type === type));
        const active = tab ?? tabs[0][0];
        const items = all.filter((r) => r.type === active);
        return (
          <Tabs label={ar ? 'أقسام العمل الأكاديمي' : 'Academic work sections'} active={active} onChange={(id) => { setTab(id as ResearchType); setShowAll(false); }}
              tabs={tabs.map(([type, a, e]) => [type, ar ? a : e, all.filter((r) => r.type === type).length])}>
              <ul className="-mt-6 md:-mt-8">{(showAll ? items : items.slice(0, FIRST)).map((r) => <Item key={r.id} r={r} />)}</ul>
              {!showAll && items.length > FIRST && <Btn variant="outline" className="mt-8" onClick={() => setShowAll(true)}>{ar ? `اعرض الكل (${num(items.length, lang)})` : `Show all ${items.length}`}</Btn>}
          </Tabs>
        );
      }}</Async>
    </Section></div>
  );
}

export function Paper({ id }: { id: string }) {
  const { lang, ar, tr } = useLang();
  const papers = useApi(() => api.research().then((all) => all.filter((r) => r.type === 'publication')));
  usePageTitle(tr(papers.data?.find((x) => String(x.id) === id)?.title));
  return (
    <div className="fade"><Section tight>
      <BackLink to="/academic">{ar ? 'كل الأبحاث' : 'All research'}</BackLink>
      <div className="mt-6">
        <Async state={papers} skeleton={1}>{(all) => {
          const r = all.find((x) => String(x.id) === id);
          if (!r) return <><Heading as="h1" ar="هذا البحث غير موجود" en="This paper was not found" /><Btn to="/academic">{ar ? 'تصفح كل الأبحاث' : 'Browse all research'}</Btn></>;
          const facts = ([
            [ar ? 'المؤلفون' : 'Authors', tr(r.authors)],
            [ar ? 'النشر' : 'Published in', tr(r.col2)],
            [ar ? 'السنة' : 'Year', num(tr(r.col3), lang)],
          ] as const).filter(([, v]) => v);
          const others = all.filter((x) => x.summary && x.id !== r.id).slice(0, 3);
          return (
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-14">
              <article className="lg:col-span-8">
                <h1 className="h-display text-2xl sm:text-3xl md:text-4xl leading-[1.35] text-balance">{tr(r.title)}</h1>
                {r.title.ar !== r.title.en && <p lang={ar ? 'en' : 'ar'} dir={ar ? 'ltr' : 'rtl'} className="mt-4 text-sage leading-relaxed" style={{ textAlign: ar ? 'right' : 'left' }}>{ar ? r.title.en : r.title.ar}</p>}
                <dl className="mt-5 border-t border-sand">
                  {facts.map(([k, v]) => <div key={k} className="flex gap-6 border-b border-sand py-2.5"><dt className="text-sage w-20 shrink-0">{k}</dt><dd>{v}</dd></div>)}
                </dl>
                {r.summary && <><h2 className="h-display text-2xl md:text-3xl mt-7 mb-3">{ar ? 'ملخص البحث' : 'Abstract'}</h2><Prose text={tr(r.summary)} className="md:text-lg" /></>}
                {r.url && <Btn href={r.url} variant="outline" className="mt-6">{ar ? 'صفحة البحث لدى الناشر' : 'Publisher’s page'}</Btn>}
              </article>
              {others.length > 0 && (
                <aside className="lg:col-span-4">
                  <div className="border-t border-sand"><Fold title={ar ? 'أبحاث أخرى' : 'More papers'}><ul>
                    {others.map((x) => <li key={x.id}><Link to={`/research/${x.id}`} className="block py-4 border-b border-sand leading-snug hover:text-bronzedk transition-colors">{tr(x.title)}</Link></li>)}
                  </ul></Fold></div>
                </aside>
              )}
            </div>
          );
        }}</Async>
      </div>
    </Section></div>
  );
}
