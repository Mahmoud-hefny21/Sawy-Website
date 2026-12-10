import { useState } from 'react';
import { api, useApi } from '../lib/api';
import { pad, useLang } from '../lib/i18n';
import type { ResearchItem, ResearchType } from '../lib/types';
import { ComingSoon, Heading, Section, Tag } from '../components/ui';

const SECTIONS: Array<{ type: ResearchType; ar: string; en: string; cols: { ar: string[]; en: string[] } }> = [
  { type: 'teaching', ar: 'التدريس الجامعي', en: 'University Teaching', cols: { ar: ['المقرر', 'الجامعة', 'المرحلة'], en: ['Course', 'University', 'Level'] } },
  { type: 'supervision', ar: 'الإشراف على الرسائل العلمية', en: 'Thesis Supervision', cols: { ar: ['العنوان', 'الدرجة', 'الحالة'], en: ['Title', 'Degree', 'Status'] } },
  { type: 'publication', ar: 'الأبحاث المنشورة والمؤتمرات', en: 'Published Research & Conferences', cols: { ar: ['العنوان', 'جهة النشر', 'السنة'], en: ['Title', 'Venue', 'Year'] } },
  { type: 'experiment', ar: 'التجارب العلمية الجارية', en: 'Ongoing Scientific Experiments', cols: { ar: ['التجربة', 'المنهجية', 'المرحلة'], en: ['Experiment', 'Methodology', 'Stage'] } },
  { type: 'collaboration', ar: 'التعاونات البحثية', en: 'Research Collaborations', cols: { ar: ['الشريك', 'المجال', 'الفترة'], en: ['Partner', 'Field', 'Period'] } },
];

export default function Academic() {
  const { lang, t, ar, tr } = useLang();
  const [tab, setTab] = useState(0);
  const research = useApi(() => api.research());
  const s = SECTIONS[tab];
  const rows = research.data?.filter((r) => r.type === s.type) ?? [];

  const third = (r: ResearchItem) => s.type === 'supervision' && r.status
    ? (r.status === 'completed' ? (ar ? 'مكتملة' : 'Completed') : (ar ? 'جارية' : 'Ongoing')) : tr(r.col3);
  const title = (r: ResearchItem) => r.url
    ? <a href={r.url} className="text-bronze border-b border-bronze/40" target="_blank" rel="noreferrer">{tr(r.title)}</a> : tr(r.title);

  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الأكاديمية والبحث" en="Academic & Research" />
      {/* Tabs scroll sideways on small screens instead of wrapping into a tall block */}
      <div className="-mx-5 sm:mx-0 px-5 sm:px-0 overflow-x-auto mb-10 border-b border-sand" role="tablist" aria-label={ar ? 'أقسام البحث' : 'Research sections'}>
        <div className="flex gap-1 w-max">
          {SECTIONS.map((x, i) => (
            <button key={x.type} role="tab" id={`tab-${x.type}`} aria-selected={tab === i} aria-controls="research-panel" onClick={() => setTab(i)}
              className={`px-4 min-h-12 text-sm whitespace-nowrap -mb-px border-b-2 transition-colors ${tab === i ? 'border-bronze text-bronze' : 'border-transparent hover:text-bronze'}`}>
              <span className="tabular-nums text-xs opacity-70">{pad(i + 1, lang)}</span> {ar ? x.ar : x.en}
            </button>
          ))}
        </div>
      </div>
      <div id="research-panel" role="tabpanel" aria-labelledby={`tab-${s.type}`} className="fade" key={s.type}>
        <Heading n={tab + 1} ar={s.ar} en={s.en} />
        {s.type === 'supervision' && rows.length > 0 && <div className="flex gap-2 mb-6"><Tag>{ar ? 'مكتملة' : 'Completed'}</Tag><Tag tone="sage">{ar ? 'جارية' : 'Ongoing'}</Tag></div>}
        {research.loading ? <div className="h-32 bg-sand/15 animate-pulse" role="status"><span className="sr-only">{t.loading}</span></div>
          : research.error ? <p className="text-sm text-bronze">{t.loadError}</p>
          : rows.length === 0 ? <ComingSoon>{ar ? 'تُنشر بيانات هذا القسم قريبًا.' : 'Entries for this section will be published soon.'}</ComingSoon>
          : (
            <>
              {/* Phones: stacked cards */}
              <ul className="md:hidden space-y-3">
                {rows.map((r) => (
                  <li key={r.id} className="border border-sand/80 p-4">
                    <p className="font-medium leading-snug">{title(r)}</p>
                    <p className="mt-2 text-sm text-sage">{[tr(r.col2), third(r)].filter(Boolean).join(' · ')}</p>
                  </li>
                ))}
              </ul>
              {/* Tablet and up: table */}
              <table className="hidden md:table w-full text-sm">
                <thead><tr className="text-sage border-b border-charcoal/30">{s.cols[lang].map((h) => <th key={h} className="text-start font-normal py-3 pe-4">{h}</th>)}</tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-b border-sand/70">
                      <td className="py-4 pe-4">{title(r)}</td><td className="py-4 pe-4">{tr(r.col2)}</td><td className="py-4 pe-4">{third(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
      </div>
    </Section></div>
  );
}
