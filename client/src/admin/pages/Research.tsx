import { useState } from 'react';
import { useLang } from '../../lib/i18n';
import { useApi, type ApiError } from '../../lib/api';
import { adminApi, type AdminResearch } from '../api';
import type { ResearchType } from '../../lib/types';
import { Badge, Button, Card, EmptyState, emptyI18n, ErrorBox, errorText, I18nInput, Loading, PageHeader, Select, TextInput, Toggle, useConfirm, useL, useToast } from '../kit';

const TYPES: Array<{ type: ResearchType; ar: string; en: string; col2: [string, string]; col3: [string, string] }> = [
  { type: 'teaching', ar: 'التدريس الجامعي', en: 'University Teaching', col2: ['الجامعة', 'University'], col3: ['المرحلة', 'Level'] },
  { type: 'supervision', ar: 'الإشراف على الرسائل', en: 'Thesis Supervision', col2: ['الدرجة', 'Degree'], col3: ['السنة', 'Year'] },
  { type: 'publication', ar: 'الأبحاث والمؤتمرات', en: 'Publications & Conferences', col2: ['جهة النشر', 'Venue'], col3: ['السنة', 'Year'] },
  { type: 'experiment', ar: 'التجارب الجارية', en: 'Ongoing Experiments', col2: ['المنهجية', 'Methodology'], col3: ['المرحلة', 'Stage'] },
  { type: 'collaboration', ar: 'التعاونات البحثية', en: 'Collaborations', col2: ['المجال', 'Field'], col3: ['الفترة', 'Period'] },
];

const blank = (type: ResearchType): AdminResearch => ({ id: 0, type, status: type === 'supervision' ? 'ongoing' : null, title: emptyI18n(), col2: null, col3: null, url: null, authors: null, summary: null, sort: 0, published: true });

function Editor({ item, onSaved, onCancel }: { item: AdminResearch; onSaved: () => void; onCancel: () => void }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const [d, setD] = useState(item);
  const [saving, setSaving] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  const t = TYPES.find((x) => x.type === d.type)!;
  const save = async () => {
    setSaving(true); setErrs([]);
    try {
      if (d.id) await adminApi.research.update(d.id, d); else await adminApi.research.create(d);
      toast(L('تم الحفظ.', 'Saved.')); onSaved();
    } catch (e) { setErrs((e as ApiError).fields ?? []); toast(errorText(e, ar), 'error'); }
    finally { setSaving(false); }
  };
  return (
    <Card className="border-bronze" title={d.id ? L('تعديل عنصر', 'Edit entry') : L('عنصر جديد', 'New entry')}>
      <div className="space-y-4">
        <I18nInput label={L('العنوان', 'Title')} value={d.title} onChange={(v) => setD({ ...d, title: v })} required error={errs.includes('title') ? L('مطلوب', 'Required') : undefined} />
        <div className="grid sm:grid-cols-2 gap-4">
          <I18nInput label={L(t.col2[0], t.col2[1])} value={d.col2} onChange={(v) => setD({ ...d, col2: v })} />
          <I18nInput label={L(t.col3[0], t.col3[1])} value={d.col3} onChange={(v) => setD({ ...d, col3: v })} />
        </div>
        {d.type === 'publication' && (
          <>
            <I18nInput label={L('المؤلفون', 'Authors')} value={d.authors} onChange={(v) => setD({ ...d, authors: v })} />
            <I18nInput label={L('ملخص البحث', 'Abstract')} multiline rows={8} value={d.summary} onChange={(v) => setD({ ...d, summary: v })} hint={L('الملخص فقط، وليس نص البحث الكامل. اترك سطرًا فارغًا بين الفقرات.', 'The abstract only, not the full paper. Leave a blank line between paragraphs.')} />
          </>
        )}
        <div className="grid sm:grid-cols-[1fr_120px_200px] gap-4">
          <TextInput label={L('رابط (اختياري)', 'Link (optional)')} dir="ltr" value={d.url} onChange={(v) => setD({ ...d, url: v || null })} placeholder="https://doi.org/…" error={errs.includes('url') ? L('رابط غير صالح', 'Invalid link') : undefined} />
          <TextInput label={L('الترتيب', 'Order')} type="number" value={d.sort} onChange={(v) => setD({ ...d, sort: Number(v) || 0 })} />
          {d.type === 'supervision' && <Select label={L('الحالة', 'Status')} value={d.status ?? 'ongoing'} onChange={(v) => setD({ ...d, status: v })} options={[['ongoing', L('جارية', 'Ongoing')], ['completed', L('مكتملة', 'Completed')]]} />}
        </div>
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <Toggle label={L('منشور', 'Published')} checked={d.published} onChange={(v) => setD({ ...d, published: v })} />
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onCancel}>{L('إلغاء', 'Cancel')}</Button>
            <Button onClick={save} disabled={saving}>{saving ? L('جارٍ الحفظ…', 'Saving…') : L('حفظ', 'Save')}</Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export default function Research() {
  const L = useL();
  const { lang, ar } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const [tab, setTab] = useState<ResearchType>('publication');
  const [editing, setEditing] = useState<AdminResearch | null>(null);
  const list = useApi(() => adminApi.research.list());
  if (list.loading && !list.data) return <Loading />;
  if (list.error || !list.data) return <ErrorBox error={list.error} retry={list.reload} />;
  const items = list.data.filter((r) => r.type === tab);

  const del = async (r: AdminResearch) => {
    if (!(await confirm({ title: L('حذف هذا العنصر؟', 'Delete this entry?'), confirm: L('حذف', 'Delete'), danger: true }))) return;
    try { await adminApi.research.remove(r.id); toast(L('تم الحذف.', 'Deleted.')); list.reload(); }
    catch (e) { toast(errorText(e, ar), 'error'); }
  };

  return (
    <>
      <PageHeader title={L('الأكاديمية والبحث', 'Academic & Research')} subtitle={L('تظهر هذه البيانات في صفحة "الأكاديمية والبحث".', 'These entries appear on the Academic & Research page.')}
        actions={<Button onClick={() => setEditing(blank(tab))}>+ {L('إضافة', 'Add entry')}</Button>} />
      <div className="-mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto mb-5 border-b border-sand" role="tablist">
        <div className="flex gap-1 w-max">
          {TYPES.map((t) => {
            const n = list.data!.filter((r) => r.type === t.type).length;
            return (
              <button key={t.type} role="tab" aria-selected={tab === t.type} onClick={() => { setTab(t.type); setEditing(null); }}
                className={`px-3 min-h-11 text-sm whitespace-nowrap -mb-px border-b-2 ${tab === t.type ? 'border-bronze text-bronze' : 'border-transparent hover:text-bronze'}`}>
                {ar ? t.ar : t.en} <span className="text-xs text-sage tabular-nums">({n})</span>
              </button>
            );
          })}
        </div>
      </div>
      {editing && <div className="mb-5"><Editor key={editing.id || 'new'} item={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} /></div>}
      {items.length === 0 ? (
        !editing && <EmptyState action={<Button variant="outline" onClick={() => setEditing(blank(tab))}>+ {L('إضافة أول عنصر', 'Add the first entry')}</Button>}>{L('لا توجد عناصر في هذا القسم.', 'No entries in this section.')}</EmptyState>
      ) : (
        <ul className="border border-sand divide-y divide-sand bg-white/50">
          {items.map((r) => (
            <li key={r.id} className="p-3 sm:p-4 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[60%]">
                <p className="font-medium leading-snug">{r.title[lang] || r.title.ar || r.title.en}</p>
                <p className="text-xs text-sage mt-0.5">{[r.col2?.[lang], r.col3?.[lang]].filter(Boolean).join(' · ')}</p>
              </div>
              {r.status && <Badge tone={r.status === 'completed' ? 'sage' : 'bronze'}>{r.status === 'completed' ? L('مكتملة', 'Completed') : L('جارية', 'Ongoing')}</Badge>}
              {!r.published && <Badge tone="red">{L('مخفي', 'Hidden')}</Badge>}
              <div className="flex gap-1">
                <Button variant="outline" onClick={() => setEditing(r)}>{L('تعديل', 'Edit')}</Button>
                <Button variant="ghost" className="text-red-800" onClick={() => del(r)}>{L('حذف', 'Delete')}</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
