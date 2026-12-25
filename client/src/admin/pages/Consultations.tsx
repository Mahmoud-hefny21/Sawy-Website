import { useState } from 'react';
import { Link } from '../../lib/router';
import { useLang } from '../../lib/i18n';
import { useApi, type ApiError } from '../../lib/api';
import { adminApi } from '../api';
import { Badge, Card, ErrorBox, errorText, I18nInput, I18nListInput, Loading, PageHeader, SaveBar, Toggle, useDraft, useL, useToast, useUnsavedWarning } from '../kit';

const BASIS: Record<string, [string, string]> = {
  evidence: ['قائم على الأدلة', 'Evidence-based'], traditional: ['تقليدي وفلسفي', 'Traditional & philosophical'], philosophical: ['فلسفي وروحي', 'Philosophical & spiritual'],
};

export function ConsultationsList() {
  const L = useL();
  const { lang, ar } = useLang();
  const list = useApi(() => adminApi.consultations.list());
  if (list.loading && !list.data) return <Loading />;
  if (list.error || !list.data) return <ErrorBox error={list.error} retry={list.reload} />;
  return (
    <>
      <PageHeader title={L('الاستشارات', 'Consultations')} subtitle={L('الخدمات الثلاث الرئيسية. يمكن تعديل نصوصها ورسومها.', 'The three main services. Edit their texts and fees.')} />
      <ul className="grid md:grid-cols-3 gap-3">
        {list.data.map((c, i) => (
          <li key={c.slug}>
            <Link to={`/admin/consultations/${c.slug}`} className="block h-full border border-sand bg-white/50 p-5 hover:border-bronze">
              <span className="h-display text-3xl text-bronze">0{i + 1}</span>
              <p className="mt-2 font-medium leading-snug">{c.title[lang]}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge tone={c.basis === 'evidence' ? 'sage' : 'bronze'}>{BASIS[c.basis][ar ? 0 : 1]}</Badge>
                {!c.fees && <Badge>{L('بدون رسوم محددة', 'No fees set')}</Badge>}
                {!c.published && <Badge tone="red">{L('مخفي', 'Hidden')}</Badge>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ConsultationEdit({ slug }: { slug: string }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const load = useApi(() => adminApi.consultations.get(slug), [slug]);
  const { draft: c, set, dirty, reset, commit } = useDraft(load.data);
  const [saving, setSaving] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  useUnsavedWarning(dirty);
  if (load.loading && !c) return <Loading />;
  if (load.error || !c) return <ErrorBox error={load.error} retry={load.reload} />;
  const err = (f: string) => (errs.includes(f) ? L('مطلوب', 'Required') : undefined);

  const save = async () => {
    setSaving(true); setErrs([]);
    try { commit(await adminApi.consultations.update(slug, c)); toast(L('تم الحفظ.', 'Saved.')); }
    catch (e) { setErrs((e as ApiError).fields ?? []); toast(errorText(e, ar), 'error'); }
    finally { setSaving(false); }
  };

  return (
    <>
      <Link to="/admin/consultations" className="text-sm text-sage hover:text-bronze">{ar ? '→' : '←'} {L('الاستشارات', 'Consultations')}</Link>
      <PageHeader title={c.title[ar ? 'ar' : 'en']} subtitle={BASIS[c.basis][ar ? 0 : 1]}
        actions={<a href={`/consultations#${slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-10 px-4 text-sm border border-charcoal/30 hover:border-bronze">{L('معاينة ↗', 'Preview ↗')}</a>} />
      <div className="space-y-5">
        <Card title={L('العنوان والمقدمة', 'Title & introduction')}>
          <div className="space-y-4">
            <I18nInput label={L('العنوان', 'Title')} value={c.title} onChange={(v) => set('title', v)} required error={err('title')} />
            <I18nInput label={L('المقدمة', 'Introduction')} multiline rows={3} value={c.intro} onChange={(v) => set('intro', v)} required error={err('intro')} />
          </div>
        </Card>
        <Card title={L('التفاصيل', 'Details')}>
          <div className="space-y-5">
            <I18nListInput label={L('المحاور', 'Scope')} value={c.points} onChange={(v) => set('points', v)} />
            <I18nListInput label={L('مجالات التطبيق', 'Application areas')} value={c.areas} onChange={(v) => set('areas', v)} />
            <I18nListInput label={L('النتائج المتوقعة', 'Expected outcomes')} value={c.outcomes} onChange={(v) => set('outcomes', v)} />
          </div>
        </Card>
        <Card title={L('الرسوم والملاحظة المهنية', 'Fees & professional note')}>
          <div className="space-y-4">
            <I18nInput label={L('الرسوم والمدة', 'Fees & duration')} value={c.fees} onChange={(v) => set('fees', v)} hint={L('مثال: ١٥٠ دولار للجلسة (٩٠ دقيقة). اتركه فارغًا ليظهر "تُحدد الرسوم والمدة حسب الحالة".', 'e.g. $150 per session (90 min). Leave empty to show "Fees and duration depend on the case".')} />
            <I18nInput label={L('ملاحظة مهنية', 'Professional note')} multiline rows={3} value={c.note} onChange={(v) => set('note', v)} required error={err('note')}
              hint={c.basis !== 'evidence' ? L('أبقِ التوضيح بأن هذا المنهج تقليدي/فلسفي وليس علاجًا طبيًا.', 'Keep the clarification that this method is traditional/philosophical and not medical treatment.') : undefined} />
            <Toggle label={L('منشورة على الموقع', 'Published on the website')} checked={c.published} onChange={(v) => set('published', v)} />
          </div>
        </Card>
      </div>
      <SaveBar dirty={dirty} saving={saving} onSave={save} onDiscard={reset} />
    </>
  );
}
