import { useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useLang } from '../../lib/i18n';
import type { ApiError } from '../../lib/api';
import { DEFAULT_SETTINGS } from '../../lib/settings';
import { adminApi, type Settings } from '../api';
import {
  AboutItemsEditor, Badge, Button, Card, ErrorBox, errorText, I18nInput, inputCls, Loading, PageHeader, RowsEditor, SaveBar,
  TextInput, UploadField, useDraft, useL, useLoad, useToast, useUnsavedWarning,
} from '../kit';

type Tab = 'profile' | 'about' | 'contact' | 'account';

/** One settings group (profile / about / contact) with its own save bar. */
function Group<K extends 'profile' | 'about' | 'contact'>({ k, initial, children }:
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
  const config = useLoad(() => adminApi.config());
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
  const [tab, setTab] = useState<Tab>('profile');
  const s = useLoad(() => adminApi.settings());
  // Memoised so each group's draft isn't reset on every render
  const data = useMemo<Settings | undefined>(() => s.data && {
    profile: { ...DEFAULT_SETTINGS.profile, ...s.data.profile },
    about: { ...DEFAULT_SETTINGS.about, ...s.data.about },
    contact: { ...DEFAULT_SETTINGS.contact, ...s.data.contact },
  }, [s.data]);
  if (s.loading && !s.data) return <Loading />;
  if (s.error || !data) return <ErrorBox error={s.error} retry={s.reload} />;
  const tabs: Array<[Tab, string]> = [['profile', L('الملف الشخصي', 'Profile')], ['about', L('صفحة "عن"', 'About page')], ['contact', L('بيانات التواصل', 'Contact details')], ['account', L('الحساب', 'Account')]];

  return (
    <>
      <PageHeader title={L('الملف والإعدادات', 'Profile & Settings')} />
      <div className="-mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto mb-5 border-b border-sand" role="tablist">
        <div className="flex gap-1 w-max">
          {tabs.map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={`px-3 min-h-11 text-sm whitespace-nowrap -mb-px border-b-2 ${tab === k ? 'border-bronze text-bronze' : 'border-transparent hover:text-bronze'}`}>{label}</button>
          ))}
        </div>
      </div>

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
                <I18nInput label={L('مقدمة الصفحة الرئيسية', 'Homepage introduction')} multiline rows={3} value={v.heroIntro} onChange={(x) => set('heroIntro', x)} required error={errs.includes('heroIntro') ? L('مطلوب', 'Required') : undefined} />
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
            {([['qualifications', 'المؤهلات الأكاديمية', 'Academic qualifications'], ['appointments', 'المناصب والتعيينات', 'Appointments'], ['experience', 'الخبرات المهنية', 'Experience'], ['specializations', 'التخصصات', 'Specializations']] as const).map(([key, a, e]) => (
              <Card key={key} title={L(a, e)}><AboutItemsEditor label={L('العناصر', 'Entries')} rows={v[key]} onChange={(x) => set(key, x)} /></Card>
            ))}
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
