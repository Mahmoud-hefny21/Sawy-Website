import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Btn, Entries, Fold, Heading, Img, Prose, Section } from '../components/ui';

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
      <div className="grid grid-cols-[1fr_2fr] lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-x-5 gap-y-5 lg:gap-x-14">
        <div className="lg:col-span-4 lg:row-span-2">
          {profile.portraitUrl && <Img src={profile.portraitUrl} alt={t.name} eager sizes="(min-width: 1024px) 33vw, 33vw" className="w-full aspect-[4/5] object-cover object-top rounded-2xl" />}
          {profile.cvUrl && <Btn href={profile.cvUrl} className="mt-4 w-full">{ar ? 'السيرة (PDF)' : 'CV (PDF)'}</Btn>}
        </div>
        <Heading as="h1" ar="عن د. محمد الصاوي" en="About Dr Mohamed Elsawy" className="self-center lg:col-span-8" />
        <div className="max-lg:col-span-full lg:col-span-8">
          <p className="text-lg md:text-xl leading-relaxed max-w-[58ch]">{tr(profile.aboutIntro)}</p>
          <div className="mt-6 border-t border-sand">
            {about.biography && <Fold title={ar ? 'السيرة' : 'Biography'} group="cv"><Prose text={tr(about.biography)} /></Fold>}
            {LISTS.filter((b) => about[b.key].length > 0).map((b) => (
              <Fold key={b.key} title={ar ? b.ar : b.en} group="cv"><Entries items={about[b.key]} /></Fold>
            ))}
          </div>
          <Btn to="/contact" className="mt-7">{ar ? 'تواصل' : 'Get in touch'}</Btn>
        </div>
      </div>
    </Section></div>
  );
}
