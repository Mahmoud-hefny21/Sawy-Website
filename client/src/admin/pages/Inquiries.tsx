import { useEffect, useState } from 'react';
import { useRouter } from '../../lib/router';
import { useLang } from '../../lib/i18n';
import { adminApi, type Inquiry, type InquiryStatus } from '../api';
import { Badge, Button, EmptyState, ErrorBox, errorText, fmtDateTime, inputCls, Loading, PageHeader, useConfirm, useL, useLoad, useToast } from '../kit';

export const STATUS_LABEL: Record<InquiryStatus, [string, string]> = {
  new: ['جديد', 'New'], read: ['مقروء', 'Read'], replied: ['تم الرد', 'Replied'], archived: ['مؤرشف', 'Archived'],
};
export const STATUS_TONE: Record<InquiryStatus, 'dark' | 'neutral' | 'sage' | 'bronze'> = { new: 'dark', read: 'neutral', replied: 'sage', archived: 'bronze' };

const TOPIC_GROUPS: Record<string, [string, string]> = {
  general: ['استفسار عام', 'General inquiry'], architectural: ['استشارة معمارية', 'Architectural consultation'],
  'spatial-energy': ['استشارة طاقة المكان', 'Spatial energy consultation'], 'personal-energy': ['استشارة الطاقة الشخصية', 'Personal energy consultation'],
};
/** Readable topic: the course/consultation/event/product title, or a general label. */
export const topicLabel = (t: string, ar: boolean, title?: { ar: string; en: string } | null) =>
  TOPIC_GROUPS[t]?.[ar ? 0 : 1] ?? (title ? title[ar ? 'ar' : 'en'] || title.ar || title.en : t);

function Detail({ item, onChange, onDelete, onClose }: { item: Inquiry; onChange: (i: Inquiry) => void; onDelete: () => void; onClose: () => void }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const [notes, setNotes] = useState(item.notes ?? '');
  const [busy, setBusy] = useState(false);
  useEffect(() => setNotes(item.notes ?? ''), [item.id, item.notes]);

  const patch = async (d: { status?: InquiryStatus; notes?: string | null }, msg?: string) => {
    setBusy(true);
    try { onChange(await adminApi.updateInquiry(item.id, d)); dispatchEvent(new Event('inquiries-changed')); if (msg) toast(msg); }
    catch (e) { toast(errorText(e, ar), 'error'); }
    finally { setBusy(false); }
  };
  const del = async () => {
    if (!(await confirm({ title: L('حذف هذا الاستفسار؟', 'Delete this inquiry?'), body: L('لا يمكن التراجع عن الحذف.', 'This cannot be undone.'), confirm: L('حذف', 'Delete'), danger: true }))) return;
    try { await adminApi.deleteInquiry(item.id); dispatchEvent(new Event('inquiries-changed')); toast(L('تم الحذف.', 'Deleted.')); onDelete(); }
    catch (e) { toast(errorText(e, ar), 'error'); }
  };
  const replySubject = encodeURIComponent(`Re: ${topicLabel(item.topic, item.locale === 'ar', item.topicTitle)}`);

  return (
    <div className="bg-white/70 border border-sand p-4 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-xl font-medium break-words">{item.name}</h2>
          <p className="text-xs text-sage mt-1">{fmtDateTime(item.createdAt, ar)} · {item.locale === 'ar' ? 'العربية' : 'English'}</p>
        </div>
        <button onClick={onClose} className="w-10 h-10 grid place-items-center hover:bg-sand/30 shrink-0" aria-label={L('إغلاق', 'Close')}>✕</button>
      </div>
      <dl className="mt-4 grid gap-2 text-sm">
        <div className="flex gap-2"><dt className="text-sage w-20 shrink-0">{L('البريد', 'Email')}</dt><dd><a dir="ltr" href={`mailto:${item.email}?subject=${replySubject}`} className="text-bronze break-all">{item.email}</a></dd></div>
        {item.phone && <div className="flex gap-2"><dt className="text-sage w-20 shrink-0">{L('الهاتف', 'Phone')}</dt><dd className="flex flex-wrap gap-3">
          <a dir="ltr" href={`tel:${item.phone.replace(/\s/g, '')}`} className="text-bronze">{item.phone}</a>
          <a href={`https://wa.me/${item.phone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="text-sage underline">WhatsApp</a></dd></div>}
        <div className="flex gap-2"><dt className="text-sage w-20 shrink-0">{L('الموضوع', 'Topic')}</dt><dd>{topicLabel(item.topic, ar, item.topicTitle)}</dd></div>
      </dl>
      <div className="mt-4 p-4 bg-ivory border border-sand text-sm leading-relaxed whitespace-pre-wrap break-words" dir="auto">{item.message}</div>

      <div className="mt-5">
        <p className="text-sm font-medium mb-2">{L('الحالة', 'Status')}</p>
        <div className="flex flex-wrap gap-2" role="group">
          {(Object.keys(STATUS_LABEL) as InquiryStatus[]).map((s) => (
            <button key={s} disabled={busy} aria-pressed={item.status === s} onClick={() => item.status !== s && patch({ status: s }, L('تم تحديث الحالة.', 'Status updated.'))}
              className={`px-3 min-h-9 text-sm border ${item.status === s ? 'bg-charcoal text-ivory border-charcoal' : 'border-sand hover:border-bronze'}`}>{STATUS_LABEL[s][ar ? 0 : 1]}</button>
          ))}
        </div>
      </div>
      <div className="mt-5">
        <label htmlFor="inq-notes" className="text-sm font-medium block mb-2">{L('ملاحظات داخلية', 'Private notes')}</label>
        <textarea id="inq-notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputCls()} placeholder={L('لا تظهر للزائر', 'Not visible to the visitor')} />
        <div className="mt-2 flex flex-wrap gap-2 justify-between">
          <Button variant="outline" disabled={busy || notes === (item.notes ?? '')} onClick={() => patch({ notes: notes || null }, L('تم حفظ الملاحظات.', 'Notes saved.'))}>{L('حفظ الملاحظات', 'Save notes')}</Button>
          <Button variant="ghost" className="text-red-800" onClick={del}>{L('حذف', 'Delete')}</Button>
        </div>
      </div>
    </div>
  );
}

export default function Inquiries() {
  const L = useL();
  const { ar } = useLang();
  const { loc } = useRouter();
  const [filters, setFilters] = useState({ status: '', q: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [qInput, setQInput] = useState('');
  const [openId, setOpenId] = useState<string | null>(loc.search.get('open'));
  const query = Object.fromEntries(Object.entries({ ...filters, page: String(page) }).filter(([, v]) => v));
  const list = useLoad(() => adminApi.inquiries(query), [JSON.stringify(query)]);

  // Debounced search box
  useEffect(() => { const t = setTimeout(() => { setFilters((f) => ({ ...f, q: qInput.trim() })); setPage(1); }, 350); return () => clearTimeout(t); }, [qInput]);

  const items = list.data?.items ?? [];
  const open = items.find((i) => i.id === openId);
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.pageSize)) : 1;

  // Opening a "new" inquiry marks it as read
  useEffect(() => {
    if (open?.status === 'new') adminApi.updateInquiry(open.id, { status: 'read' }).then((u) => { list.setData({ ...list.data!, items: items.map((i) => (i.id === u.id ? u : i)) }); dispatchEvent(new Event('inquiries-changed')); }, () => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id]);

  const replace = (u: Inquiry) => list.setData({ ...list.data!, items: items.map((i) => (i.id === u.id ? u : i)) });
  const setF = (k: keyof typeof filters, v: string) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };
  const csvQuery = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));

  return (
    <>
      <PageHeader title={L('الاستفسارات', 'Inquiries')} subtitle={L('رسائل نموذج التواصل وطلبات التسجيل والحجز.', 'Contact form messages, registrations and booking requests.')}
        actions={<a href={adminApi.inquiryCsvUrl(csvQuery)} className="inline-flex items-center min-h-10 px-4 text-sm border border-charcoal/30 hover:border-bronze hover:text-bronze bg-ivory">{L('تصدير CSV', 'Export CSV')}</a>} />

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_160px_150px_150px] mb-4">
        <input type="search" value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder={L('بحث بالاسم أو البريد أو النص…', 'Search name, email or message…')} aria-label={L('بحث', 'Search')} className={inputCls()} />
        <select value={filters.status} onChange={(e) => setF('status', e.target.value)} aria-label={L('الحالة', 'Status')} className={inputCls()}>
          <option value="">{L('كل الحالات', 'All statuses')}</option>
          {(Object.keys(STATUS_LABEL) as InquiryStatus[]).map((s) => <option key={s} value={s}>{STATUS_LABEL[s][ar ? 0 : 1]}</option>)}
        </select>
        <input type="date" value={filters.from} onChange={(e) => setF('from', e.target.value)} aria-label={L('من تاريخ', 'From date')} className={inputCls()} />
        <input type="date" value={filters.to} onChange={(e) => setF('to', e.target.value)} aria-label={L('إلى تاريخ', 'To date')} className={inputCls()} />
      </div>

      {list.error ? <ErrorBox error={list.error} retry={list.reload} /> : list.loading && !list.data ? <Loading /> : (
        <div className={`grid gap-4 ${open ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]' : ''}`}>
          <div className={open ? 'hidden lg:block' : ''}>
            {items.length === 0 ? <EmptyState>{L('لا توجد نتائج.', 'No results.')}</EmptyState> : (
              <ul className="border border-sand divide-y divide-sand bg-white/50">
                {items.map((i) => (
                  <li key={i.id}>
                    <button onClick={() => setOpenId(i.id)} aria-current={i.id === openId}
                      className={`w-full text-start p-3 sm:p-4 flex gap-3 items-start transition-colors ${i.id === openId ? 'bg-sand/30' : 'hover:bg-sand/15'}`}>
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${i.status === 'new' ? 'bg-bronze' : 'bg-transparent'}`} aria-hidden="true" />
                      <span className="flex-1 min-w-0">
                        <span className="flex items-center gap-2"><span className={`truncate ${i.status === 'new' ? 'font-semibold' : ''}`}>{i.name}</span><Badge tone={STATUS_TONE[i.status]}>{STATUS_LABEL[i.status][ar ? 0 : 1]}</Badge></span>
                        <span className="block text-xs text-sage mt-0.5 truncate">{topicLabel(i.topic, ar, i.topicTitle)} · {fmtDateTime(i.createdAt, ar)}</span>
                        <span className="block text-sm text-charcoal/70 mt-1 truncate" dir="auto">{i.message}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {list.data && list.data.total > list.data.pageSize && (
              <div className="flex items-center justify-between mt-3 text-sm">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>{L('السابق', 'Previous')}</Button>
                <span className="text-sage tabular-nums">{page} / {totalPages}</span>
                <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>{L('التالي', 'Next')}</Button>
              </div>
            )}
            {list.data && <p className="mt-2 text-xs text-sage">{L(`الإجمالي: ${list.data.total}`, `Total: ${list.data.total}`)}</p>}
          </div>
          {open && <Detail item={open} onChange={replace} onClose={() => setOpenId(null)} onDelete={() => { setOpenId(null); list.reload(); }} />}
        </div>
      )}
    </>
  );
}
