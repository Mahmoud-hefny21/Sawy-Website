import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useLang } from '../../lib/i18n';
import { useApi, type ApiError } from '../../lib/api';
import { withDefaults } from '../../lib/settings';
import type { Settings } from '../../lib/types';
import { adminApi } from '../api';
import {
  AboutItemsEditor, Badge, Button, Card, emptyI18n, ErrorBox, errorText, I18nInput, inputCls, Loading, PageHeader, RowsEditor, SaveBar,
  TextInput, UploadField, useDraft, useL, useToast, useUnsavedWarning,
} from '../kit';

type Key = keyof Settings;
type Tab = Key | 'account';

/** One settings group (profile, about, home…) with its own save bar. */
function Group<K extends Key>({ k, initial, children }:
  { k: K; initial: Settings[K]; children: (v: Settings[K], set: <F extends keyof Settings[K]>(f: F, val: Settings[K][F]) => void, errs: string[]) => ReactNode }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const { draft, set, dirty, reset, commit } = useDraft<Settings[K]>(initial);
  const [saving, setSaving] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  useUnsavedWarning(dirty);
  if (!draft) return null;
  const save = async () => {
    setSaving(true); setErrs([]);
    try { commit(await adminApi.saveSetting(k, draft)); toast(L('تم الحفظ. التغييرات ظاهرة على الموقع الآن.', 'Saved. Changes are live on the website.')); }
    catch (e) { setErrs((e as ApiError).fields ?? []); toast(errorText(e, ar), 'error'); }
    finally { setSaving(false); }
  };
  return <>{children(draft, set, errs)}<SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={reset} /></>;
}

function Account() {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const config = useApi(() => adminApi.config());
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(undefined);
    if (next.length < 10) return setError(L('كلمة المرور الجديدة ١٠ أحرف على الأقل.', 'The new password must be at least 10 characters.'));
    if (next !== confirm) return setError(L('كلمتا المرور غير متطابقتين.', 'The passwords don’t match.'));
    setBusy(true);
    try { await adminApi.changePassword(cur, next); setCur(''); setNext(''); setConfirm(''); toast(L('تم تغيير كلمة المرور. تم تسجيل الخروج من الأجهزة الأخرى.', 'Password changed. Other devices were signed out.')); }
    catch (x) { setError((x as ApiError).fields?.includes('current') ? L('كلمة المرور الحالية غير صحيحة.', 'Current password is incorrect.') : errorText(x, ar)); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-5">
      <Card title={L('تغيير كلمة المرور', 'Change password')}>
        <form onSubmit={submit} className="space-y-4 max-w-md">
          {error && <p role="alert" className="text-sm bg-red-50 border border-red-200 text-red-900 px-3 py-2">{error}</p>}
          {([[L('كلمة المرور الحالية', 'Current password'), cur, setCur, 'current-password'], [L('كلمة المرور الجديدة', 'New password'), next, setNext, 'new-password'], [L('تأكيد كلمة المرور الجديدة', 'Confirm new password'), confirm, setConfirm, 'new-password']] as const).map(([label, v, setV, ac]) => (
            <label key={label} className="block"><span className="block text-sm font-medium mb-1.5">{label}</span>
              <input type="password" dir="ltr" autoComplete={ac} value={v} onChange={(e) => setV(e.target.value)} className={inputCls()} required /></label>
          ))}
          <Button type="submit" disabled={busy}>{busy ? L('جارٍ الحفظ…', 'Saving…') : L('تغيير كلمة المرور', 'Change password')}</Button>
        </form>
      </Card>
      <Card title={L('الخدمات المتصلة', 'Connected services')}>
        <ul className="space-y-3 text-sm">
          <li className="flex flex-wrap items-center gap-2">Cloudinary <span className="text-sage">— {L('رفع الصور والملفات', 'image & file uploads')}</span>
            {config.data && <Badge tone={config.data.cloudinary ? 'sage' : 'bronze'}>{config.data.cloudinary ? L('متصل', 'Connected') : L('غير مُعد', 'Not configured')}</Badge>}</li>
          <li className="flex flex-wrap items-center gap-2">Resend <span className="text-sage">— {L('تنبيهات البريد للاستفسارات الجديدة', 'email alerts for new inquiries')}</span>
            {config.data && <Badge tone={config.data.mail ? 'sage' : 'neutral'}>{config.data.mail ? L('متصل', 'Connected') : L('غير مفعّل (اختياري)', 'Off (optional)')}</Badge>}</li>
        </ul>
        <p className="mt-4 text-xs text-sage">{L('تُضبط هذه الخدمات من ملف server/.env ثم إعادة تشغيل الخادم.', 'These are configured in server/.env, then restart the server.')}</p>
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  const L = useL();
  const [tab, setTab] = useState<Tab>('academy');
  const s = useApi(() => adminApi.settings());
  // Memoised so each group's draft isn't reset on every render
  const data = useMemo<Settings | undefined>(() => s.data && withDefaults(s.data), [s.data]);
  if (s.loading && !s.data) return <Loading />;
  if (s.error || !data) return <ErrorBox error={s.error} retry={s.reload} />;
  const tabs: Array<[Tab, string]> = [['academy', L('الأكاديمية والحجز', 'Academy & booking')], ['profile', L('د. الصاوي', 'Dr Elsawy')], ['about', L('صفحة "عن"', 'About page')], ['home', L('الصفحة الرئيسية', 'Homepage')], ['diploma', L('الدبلومة', 'Diploma')], ['contact', L('بيانات التواصل', 'Contact details')], ['account', L('الحساب', 'Account')]];

  return (
    <>
      <PageHeader title={L('الإعدادات', 'Settings')} />
      <div className="-mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto mb-5 border-b border-sand" role="tablist">
        <div className="flex gap-1 w-max">
          {tabs.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`px-3 min-h-11 text-sm whitespace-nowrap -mb-px border-b-2 ${tab === k ? 'border-bronze text-bronze' : 'border-transparent hover:text-bronze'}`}>{label}</button>
          ))}
        </div>
      </div>

      {tab === 'academy' && (
        <Group k="academy" initial={data.academy}>{(v, set) => (
          <div className="space-y-5">
            <Card title={L('الأكاديمية', 'Academy')}>
              <div className="space-y-4">
                <I18nInput label={L('اسم الأكاديمية', 'Academy name')} value={v.name} onChange={(x) => set('name', x)} />
                <I18nInput label={L('النص التعريفي في أول الصفحة الرئيسية', 'Introduction at the top of the homepage')} multiline rows={3} value={v.intro} onChange={(x) => set('intro', x)} />
              </div>
            </Card>
            <Card title={L('الحجز والتسجيل', 'Booking & registration')}>
              <div className="space-y-5">
                <I18nInput label={L('مقدمة صفحة الحجز', 'Booking page introduction')} multiline rows={2} value={v.bookingIntro} onChange={(x) => set('bookingIntro', x)} />
                <RowsEditor label={L('خطوات التسجيل بالترتيب', 'Registration steps, in order')} rows={v.steps} onChange={(x) => set('steps', x)} addLabel={L('إضافة خطوة', 'Add step')} blank={() => ({ title: emptyI18n(), text: emptyI18n() })}
                  render={(r, setR) => (
                    <div className="space-y-3">
                      <I18nInput label={L('العنوان', 'Title')} value={r.title} onChange={(x) => setR({ ...r, title: x })} />
                      <I18nInput label={L('النص', 'Text')} multiline rows={2} value={r.text} onChange={(x) => setR({ ...r, text: x })} />
                    </div>
                  )} />
              </div>
            </Card>
          </div>
        )}</Group>
      )}

      {tab === 'profile' && (
        <Group k="profile" initial={data.profile}>{(v, set, errs) => (
          <div className="space-y-5">
            <Card title={L('الصورة والسيرة الذاتية', 'Portrait & CV')}>
              <div className="grid md:grid-cols-2 gap-5">
                <UploadField label={L('الصورة الشخصية', 'Portrait')} folder="portraits" value={v.portraitUrl} onChange={(x) => set('portraitUrl', x)} hint={L('صورة عمودية (3:4) بجودة عالية.', 'A high-quality portrait (3:4).')} />
                <UploadField label={L('السيرة الذاتية (PDF)', 'CV (PDF)')} folder="documents" kind="pdf" value={v.cvUrl} onChange={(x) => set('cvUrl', x)} />
              </div>
            </Card>
            <Card title={L('النصوص التعريفية', 'Introductions')}>
              <div className="space-y-4">
                <I18nInput label={L('السطر التعريفي أسفل الموقع', 'Line in the footer')} value={v.tagline} onChange={(x) => set('tagline', x)} />
                <I18nInput label={L('نبذة قسم "من يدرّس لك" في الرئيسية', 'Homepage: "Who teaches you" text')} multiline rows={3} value={v.heroIntro} onChange={(x) => set('heroIntro', x)} required error={errs.includes('heroIntro') ? L('مطلوب', 'Required') : undefined} />
                <I18nInput label={L('مقدمة صفحة "عن"', 'About page introduction')} multiline rows={3} value={v.aboutIntro} onChange={(x) => set('aboutIntro', x)} required error={errs.includes('aboutIntro') ? L('مطلوب', 'Required') : undefined} />
              </div>
            </Card>
          </div>
        )}</Group>
      )}

      {tab === 'about' && (
        <Group k="about" initial={data.about}>{(v, set) => (
          <div className="space-y-5">
            <Card title={L('السيرة', 'Biography')}>
              <I18nInput label={L('نص السيرة', 'Biography text')} multiline rows={8} value={v.biography} onChange={(x) => set('biography', x)} hint={L('اترك سطرًا فارغًا بين الفقرات.', 'Leave a blank line between paragraphs.')} />
            </Card>
            {([['qualifications', 'المؤهلات الأكاديمية', 'Academic qualifications'], ['appointments', 'المناصب والتعيينات', 'Appointments'], ['experience', 'الخبرات المهنية', 'Experience'], ['projects', 'مشروعات مختارة', 'Selected projects'], ['awards', 'الجوائز والتقديرات', 'Awards'], ['specializations', 'التخصصات', 'Specialisations']] as const).map(([key, a, e]) => (
              <Card key={key} title={L(a, e)}><AboutItemsEditor label={L('العناصر', 'Entries')} rows={v[key]} onChange={(x) => set(key, x)} /></Card>
            ))}
          </div>
        )}</Group>
      )}

      {tab === 'home' && (
        <Group k="home" initial={data.home}>{(v, set) => (
          <div className="space-y-5">
            <Card title={L('مجالات العمل', 'Areas of work')}>
              <RowsEditor label={L('تظهر عناوينها في قسم "من يدرّس لك"', 'Their titles appear under "Who teaches you"')} rows={v.expertise} onChange={(x) => set('expertise', x)} addLabel={L('إضافة مجال', 'Add area')} blank={() => ({ title: emptyI18n(), text: emptyI18n() })}
                render={(r, setR) => (
                  <div className="space-y-3">
                    <I18nInput label={L('العنوان', 'Title')} value={r.title} onChange={(x) => setR({ ...r, title: x })} />
                    <I18nInput label={L('النص', 'Text')} multiline rows={2} value={r.text} onChange={(x) => setR({ ...r, text: x })} />
                  </div>
                )} />
            </Card>
            <Card title={L('مقدمات الأقسام', 'Section introductions')}>
              <div className="space-y-4">
                <I18nInput label={L('العمارة', 'Architecture')} multiline rows={3} value={v.architectureIntro} onChange={(x) => set('architectureIntro', x)} />
                <I18nInput label={L('الأبحاث', 'Research')} multiline rows={3} value={v.researchIntro} onChange={(x) => set('researchIntro', x)} />
                <UploadField label={L('صورة قسم الأبحاث', 'Research section photo')} folder="portraits" value={v.researchImageUrl} onChange={(x) => set('researchImageUrl', x)} hint={L('الأنسب صورة بخلفية سوداء.', 'A photo on a black background works best.')} />
              </div>
            </Card>
          </div>
        )}</Group>
      )}

      {tab === 'diploma' && (
        <Group k="diploma" initial={data.diploma}>{(v, set) => (
          <div className="space-y-5">
            <Card title={L('الدبلومة', 'Diploma')}>
              <div className="space-y-4">
                <I18nInput label={L('اسم الدبلومة', 'Diploma name')} value={v.title} onChange={(x) => set('title', x)} />
                <I18nInput label={L('الوصف', 'Description')} multiline rows={5} value={v.intro} onChange={(x) => set('intro', x)} />
                <I18nInput label={L('تنبيه الاعتماد', 'Accreditation notice')} multiline rows={2} value={v.notice} onChange={(x) => set('notice', x)} />
              </div>
            </Card>
            <Card title={L('مشروع التخرج', 'Graduation project')}>
              <div className="space-y-4">
                <I18nInput label={L('العنوان', 'Title')} value={v.projectTitle} onChange={(x) => set('projectTitle', x)} />
                <I18nInput label={L('الوصف', 'Description')} multiline rows={4} value={v.projectText} onChange={(x) => set('projectText', x)} />
              </div>
            </Card>
            <Card title={L('فيديو تعريفي بالبايوجيومتري (صفحة الأكاديمية)', 'BioGeometry introduction video (Academy page)')}>
              <div className="grid md:grid-cols-2 gap-5">
                <UploadField label={L('الفيديو', 'Video')} folder="gallery" kind="video" value={v.videoUrl} onChange={(x) => set('videoUrl', x)} />
                <UploadField label={L('صورة الغلاف', 'Cover image')} folder="gallery" value={v.videoPosterUrl} onChange={(x) => set('videoPosterUrl', x)} />
              </div>
            </Card>
          </div>
        )}</Group>
      )}

      {tab === 'contact' && (
        <Group k="contact" initial={data.contact}>{(v, set, errs) => (
          <Card title={L('بيانات التواصل', 'Contact details')}>
            <div className="space-y-4">
              <p className="text-xs text-sage">{L('تظهر في التذييل وصفحة التواصل. الحقول الفارغة لا تظهر.', 'Shown in the footer and on the Contact page. Empty fields are hidden.')}</p>
              <div className="grid sm:grid-cols-3 gap-4">
                <TextInput label={L('البريد الإلكتروني', 'Email')} type="email" dir="ltr" value={v.email} onChange={(x) => set('email', x || null)} error={errs.includes('email') ? L('بريد غير صالح', 'Invalid email') : undefined} />
                <TextInput label={L('الهاتف', 'Phone')} type="tel" dir="ltr" value={v.phone} onChange={(x) => set('phone', x || null)} placeholder="+20 …" />
                <TextInput label="WhatsApp" type="tel" dir="ltr" value={v.whatsapp} onChange={(x) => set('whatsapp', x || null)} placeholder="+20 …" />
              </div>
              <I18nInput label={L('الموقع', 'Location')} value={v.location} onChange={(x) => set('location', x)} />
              <RowsEditor label={L('روابط التواصل الاجتماعي', 'Social links')} rows={v.social} onChange={(x) => set('social', x)} addLabel={L('إضافة رابط', 'Add link')} blank={() => ({ label: '', url: '' })}
                render={(r, setR) => (
                  <div className="grid sm:grid-cols-[160px_1fr] gap-2">
                    <input aria-label={L('الاسم', 'Label')} placeholder="LinkedIn" value={r.label} onChange={(e) => setR({ ...r, label: e.target.value })} className={inputCls()} />
                    <input aria-label="URL" placeholder="https://…" dir="ltr" value={r.url} onChange={(e) => setR({ ...r, url: e.target.value })} className={inputCls(errs.includes('social'))} />
                  </div>
                )} />
            </div>
          </Card>
        )}</Group>
      )}

      {tab === 'account' && <Account />}
    </>
  );
}
