import { useState } from 'react';
import { Link, useRouter } from '../../lib/router';
import { useLang } from '../../lib/i18n';
import type { ApiError } from '../../lib/api';
import { adminApi, type AdminEvent } from '../api';
import {
  Badge, Button, Card, EmptyState, emptyI18n, ErrorBox, errorText, fmtDateTime, I18nInput, Loading, PageHeader, SaveBar, Select,
  TextInput, Toggle, UploadField, useConfirm, useDraft, useL, useLoad, useToast, useUnsavedWarning,
} from '../kit';

// <input type="datetime-local"> works in the browser's local time; the API stores ISO (UTC).
const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);
const isPast = (e: AdminEvent) => e.status === 'past' || (!!(e.endsAt ?? e.startsAt) && new Date(e.endsAt ?? e.startsAt!) < new Date());

export function EventsList() {
  const L = useL();
  const { lang, ar } = useLang();
  const list = useLoad(() => adminApi.events.list());
  if (list.loading && !list.data) return <Loading />;
  if (list.error || !list.data) return <ErrorBox error={list.error} retry={list.reload} />;
  const add = <Link to="/admin/events/new" className="inline-flex items-center min-h-10 px-4 text-sm bg-charcoal text-ivory hover:bg-bronze">+ {L('فعالية جديدة', 'New event')}</Link>;
  return (
    <>
      <PageHeader title={L('الفعاليات والندوات', 'Events & Seminars')} subtitle={L('الفعاليات القادمة تنتقل إلى "السابقة" تلقائيًا بعد موعدها.', 'Upcoming events move to "Past" automatically after their date.')} actions={add} />
      {list.data.length === 0 ? <EmptyState action={add}>{L('لا توجد فعاليات بعد.', 'No events yet.')}</EmptyState> : (
        <ul className="border border-sand divide-y divide-sand bg-white/50">
          {list.data.map((e) => (
            <li key={e.slug}>
              <Link to={`/admin/events/${e.slug}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 sm:p-4 hover:bg-sand/15">
                <span className="flex-1 min-w-[55%]">{e.title[lang]}</span>
                <Badge tone={isPast(e) ? 'neutral' : 'bronze'}>{isPast(e) ? L('سابقة', 'Past') : L('قادمة', 'Upcoming')}</Badge>
                {!e.published && <Badge tone="red">{L('مخفية', 'Hidden')}</Badge>}
                <span className="text-xs text-sage w-full sm:w-auto">{e.startsAt ? fmtDateTime(e.startsAt, ar) : L('بدون موعد', 'No date')}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const blankEvent = (): AdminEvent => ({
  slug: '', status: 'upcoming', kind: { ar: 'ندوة', en: 'Seminar' }, title: emptyI18n(), summary: null, startsAt: null, endsAt: null,
  venue: null, feeUsd: null, imageUrl: null, sort: 0, published: true,
});

export function EventEdit({ slug }: { slug: string | null }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const { navigate } = useRouter();
  const isNew = slug === null;
  const load = useLoad(() => (isNew ? Promise.resolve(blankEvent()) : adminApi.events.get(slug)), [slug]);
  const { draft: e, set, setDraft, dirty, reset, commit } = useDraft(load.data);
  const [saving, setSaving] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  useUnsavedWarning(dirty);
  if (load.loading && !e) return <Loading />;
  if (load.error || !e) return <ErrorBox error={load.error} retry={load.reload} />;
  const err = (f: string) => (errs.includes(f) ? L('قيمة غير صالحة', 'Invalid value') : undefined);

  const setTitle = (v: AdminEvent['title']) => setDraft({
    ...e, title: v,
    // Suggest a slug from the English title for new events
    slug: isNew && (!e.slug || e.slug === slugify(e.title.en)) ? slugify(v.en) : e.slug,
  });
  const save = async () => {
    setSaving(true); setErrs([]);
    try {
      const saved = isNew ? await adminApi.events.create(e) : await adminApi.events.update(slug, e);
      commit(saved); toast(L('تم الحفظ.', 'Saved.'));
      if (isNew || saved.slug !== slug) navigate(`/admin/events/${saved.slug}`);
    } catch (x) { setErrs((x as ApiError).fields ?? []); toast(errorText(x, ar), 'error'); }
    finally { setSaving(false); }
  };
  const del = async () => {
    if (!(await confirm({ title: L('حذف هذه الفعالية؟', 'Delete this event?'), body: L('لا يمكن التراجع عن الحذف.', 'This cannot be undone.'), confirm: L('حذف', 'Delete'), danger: true }))) return;
    try { await adminApi.events.remove(slug!); toast(L('تم الحذف.', 'Deleted.')); navigate('/admin/events'); }
    catch (x) { toast(errorText(x, ar), 'error'); }
  };

  return (
    <>
      <Link to="/admin/events" className="text-sm text-sage hover:text-bronze">{ar ? '→' : '←'} {L('الفعاليات', 'Events')}</Link>
      <PageHeader title={isNew ? L('فعالية جديدة', 'New event') : e.title[ar ? 'ar' : 'en'] || slug!}
        actions={!isNew && <a href={`/events/${slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-10 px-4 text-sm border border-charcoal/30 hover:border-bronze">{L('معاينة ↗', 'Preview ↗')}</a>} />
      <div className="space-y-5">
        <Card title={L('المعلومات الأساسية', 'Basics')}>
          <div className="space-y-4">
            <I18nInput label={L('العنوان', 'Title')} value={e.title} onChange={setTitle} required error={err('title')} />
            <div className="grid sm:grid-cols-2 gap-4">
              <I18nInput label={L('النوع', 'Type')} value={e.kind} onChange={(v) => set('kind', v)} hint={L('ندوة، ورشة عمل، محاضرة…', 'Seminar, workshop, lecture…')} error={err('kind')} />
              <TextInput label={L('الرابط (slug)', 'URL slug')} dir="ltr" value={e.slug} onChange={(v) => set('slug', v.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} hint={`/events/${e.slug || '…'}`} error={err('slug')} required />
            </div>
          </div>
        </Card>
        <Card title={L('الموعد والمكان', 'Date & venue')}>
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <TextInput label={L('يبدأ', 'Starts')} type="datetime-local" dir="ltr" value={toLocalInput(e.startsAt)} onChange={(v) => set('startsAt', fromLocalInput(v))} error={err('startsAt')} hint={L('بتوقيت جهازك', 'In your device’s time zone')} />
              <TextInput label={L('ينتهي (اختياري)', 'Ends (optional)')} type="datetime-local" dir="ltr" value={toLocalInput(e.endsAt)} onChange={(v) => set('endsAt', fromLocalInput(v))} error={err('endsAt')} />
            </div>
            <I18nInput label={L('المكان', 'Venue')} value={e.venue} onChange={(v) => set('venue', v)} hint={L('أو "أونلاين عبر Zoom"', 'or "Online via Zoom"')} />
            <div className="grid sm:grid-cols-2 gap-4">
              <TextInput label={L('الرسوم (دولار)', 'Fee (USD)')} type="number" dir="ltr" value={e.feeUsd} onChange={(v) => set('feeUsd', v === '' ? null : Number(v))} hint={L('اتركه فارغًا إن لم تُحدد.', 'Leave empty if not set.')} error={err('feeUsd')} />
              <Select label={L('الحالة', 'Status')} value={e.status} onChange={(v) => set('status', v)}
                options={[['upcoming', L('قادمة', 'Upcoming')], ['past', L('سابقة (أرشيف)', 'Past (archive)')]]} hint={L('تتحول إلى سابقة تلقائيًا بعد موعدها.', 'Switches to past automatically after its date.')} />
            </div>
          </div>
        </Card>
        <Card title={L('التفاصيل', 'Details')}>
          <div className="space-y-4">
            <I18nInput label={L('عن الفعالية', 'About the event')} multiline rows={6} value={e.summary} onChange={(v) => set('summary', v)} hint={L('المتحدثون والبرنامج… اترك سطرًا فارغًا بين الفقرات.', 'Speakers, programme… Leave a blank line between paragraphs.')} />
            <UploadField label={L('صورة الفعالية', 'Event image')} folder="events" value={e.imageUrl} onChange={(v) => set('imageUrl', v)} />
            <Toggle label={L('منشورة على الموقع', 'Published on the website')} checked={e.published} onChange={(v) => set('published', v)} />
          </div>
        </Card>
      </div>
      <SaveBar dirty={dirty || isNew} saving={saving} onSave={save} onDiscard={isNew ? undefined : reset}
        extra={!isNew && <Button variant="ghost" className="text-red-800" onClick={del}>{L('حذف', 'Delete')}</Button>} />
    </>
  );
}

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
