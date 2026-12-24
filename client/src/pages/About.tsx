import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Btn, Entries, Heading, Img, Prose, Section } from '../components/ui';

const LISTS = [
  { key: 'qualifications', ar: 'المؤهلات الأكاديمية', en: 'Education' },
  { key: 'appointments', ar: 'المناصب الأكاديمية', en: 'Academic positions' },
  { key: 'experience', ar: 'الخبرات المهنية', en: 'Professional experience' },
  { key: 'projects', ar: 'مشروعات مختارة', en: 'Selected projects' },
  { key: 'awards', ar: 'الجوائز والتقديرات', en: 'Awards' },
  { key: 'specializations', ar: 'التخصصات', en: 'Specialisations' },
] as const;

export default function About() {
  const { t, ar, tr } = useLang();
  const { profile, about } = useSettings().settings;
  return (
    <div className="fade"><Section>
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14">
        <aside className="lg:col-span-4">
          <div className="lg:sticky lg:top-28 max-w-xs lg:max-w-none">
            {profile.portraitUrl && <Img src={profile.portraitUrl} alt={t.name} eager className="w-full h-auto" />}
            {profile.cvUrl && <a href={profile.cvUrl} target="_blank" rel="noreferrer" className="mt-4 flex items-center justify-center min-h-12 bg-charcoal text-ivory text-sm hover:bg-bronzedk transition-colors">{ar ? 'تحميل السيرة الذاتية (PDF)' : 'Download CV (PDF)'}</a>}
          </div>
        </aside>
        <div className="lg:col-span-8">
          <Heading as="h1" ar="عن د. محمد الصاوي" en="About Dr Mohamed Elsawy" />
          <p className="text-xl leading-relaxed max-w-[58ch]">{tr(profile.aboutIntro)}</p>
          {about.biography && <Prose text={tr(about.biography)} className="mt-6 text-charcoal/85" />}
          <div className="mt-14 space-y-14">
            {LISTS.filter((b) => about[b.key].length > 0).map((b) => (
              <section key={b.key}>
                <Heading ar={b.ar} en={b.en} className="mb-5" />
                <Entries items={about[b.key]} />
              </section>
            ))}
          </div>
          <div className="mt-14"><Btn to="/contact">{ar ? 'تواصل' : 'Get in touch'}</Btn></div>
        </div>
      </div>
    </Section></div>
  );
}
