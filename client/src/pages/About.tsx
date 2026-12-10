import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import type { AboutItem } from '../lib/types';
import { Btn, ComingSoon, Heading, Portrait, Section } from '../components/ui';

const LISTS: Array<{ key: 'qualifications' | 'appointments' | 'experience' | 'specializations'; ar: string; en: string }> = [
  { key: 'qualifications', ar: 'المؤهلات الأكاديمية', en: 'Academic Qualifications' },
  { key: 'appointments', ar: 'المناصب والتعيينات', en: 'Appointments' },
  { key: 'experience', ar: 'الخبرات المهنية', en: 'Experience' },
  { key: 'specializations', ar: 'التخصصات', en: 'Specializations' },
];

function Items({ items }: { items: AboutItem[] }) {
  const { ar } = useLang();
  return (
    <ul className="-mt-2 border-t border-sand/70">
      {items.map((it, k) => (
        <li key={k} className="flex flex-col sm:flex-row gap-1 sm:gap-6 py-4 border-b border-sand/70">
          {it.year && <span className="sm:w-28 shrink-0 text-sm text-bronze tabular-nums" dir="ltr" style={{ textAlign: ar ? 'right' : 'left' }}>{it.year}</span>}
          <span className="leading-relaxed">{(ar ? it.ar : it.en) || it.ar || it.en}</span>
        </li>
      ))}
    </ul>
  );
}

export default function About() {
  const { ar, tr } = useLang();
  const { profile, about } = useSettings().settings;
  const soon = <ComingSoon>{ar ? 'تُنشر تفاصيل هذا القسم قريبًا.' : 'Details for this section will be published soon.'}</ComingSoon>;

  return (
    <div className="fade"><Section>
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-12">
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-24 grid sm:grid-cols-[200px_1fr] lg:grid-cols-1 gap-6 items-end">
            <Portrait src={profile.portraitUrl} className="w-[60%] max-w-[220px] sm:w-full mx-auto sm:mx-0" />
            <div className="border border-sand p-5">
              <p className="text-sm text-charcoal/80">{ar ? 'السيرة الذاتية الكاملة' : 'Full curriculum vitae'}</p>
              {profile.cvUrl
                ? <a href={profile.cvUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center justify-center gap-2 min-h-12 w-full bg-charcoal text-ivory text-sm hover:bg-bronze transition-colors">{ar ? 'تحميل السيرة الذاتية (PDF)' : 'Download CV (PDF)'}</a>
                : <p className="mt-2 text-sm text-sage italic">{ar ? 'متاحة للتحميل قريبًا' : 'Available for download soon'}</p>}
            </div>
          </div>
        </aside>
        <div className="lg:col-span-8">
          <Heading as="h1" ar="عن د. محمد الصاوي" en="About Mohamed Elsawy" />
          <p className="-mt-2 text-lg leading-relaxed text-charcoal/80 max-w-2xl">{tr(profile.aboutIntro)}</p>
          <div className="mt-12 space-y-12 md:space-y-14">
            <div>
              <Heading n={1} ar="السيرة الذاتية" en="Biography" />
              {about.biography
                ? <div className="-mt-2 space-y-4 leading-relaxed text-charcoal/85">{tr(about.biography).split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}</div>
                : soon}
            </div>
            {LISTS.map((b, i) => (
              <div key={b.key}>
                <Heading n={i + 2} ar={b.ar} en={b.en} />
                {about[b.key]?.length ? <Items items={about[b.key]} /> : soon}
              </div>
            ))}
          </div>
          <div className="mt-14 flex flex-wrap gap-3"><Btn to="/contact">{ar ? 'تواصل' : 'Get in touch'}</Btn></div>
        </div>
      </div>
    </Section></div>
  );
}
