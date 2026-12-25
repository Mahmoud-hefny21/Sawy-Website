import { useState } from 'react';
import { Link, useRouter } from '../../lib/router';
import { useLang } from '../../lib/i18n';
import { useApi, type ApiError } from '../../lib/api';
import { adminApi, type AdminCourse } from '../api';
import {
  Badge, Button, Card, emptyI18n, ErrorBox, errorText, I18nInput, Loading, PageHeader, RowsEditor, SaveBar, Select,
  TextInput, Toggle, UploadField, inputCls, useConfirm, useDraft, useL, useToast, useUnsavedWarning,
} from '../kit';

export function CoursesList() {
  const L = useL();
  const { lang } = useLang();
  const list = useApi(() => adminApi.courses.list());
  const [q, setQ] = useState('');
  if (list.loading && !list.data) return <Loading />;
  if (list.error || !list.data) return <ErrorBox error={list.error} retry={list.reload} />;

  const shown = list.data.filter((c) => !q || `${c.title.ar} ${c.title.en} ${c.code ?? ''}`.toLowerCase().includes(q.toLowerCase()));
  const groups: Array<[string, AdminCourse[]]> = [
    [L('البايوجيومتري', 'BioGeometry'), shown.filter((c) => c.program === 'biogeometry')],
    [L('نور مكنون', 'Noor Maknoon'), shown.filter((c) => c.program === 'noor-maknoon')],
    ...[1, 2, 3, 4, 5].map((s): [string, AdminCourse[]] => [L(`الدبلومة: الفصل ${s}`, `Diploma: semester ${s}`), shown.filter((c) => c.program === 'wisdom-code' && c.semester === s)]),
  ];

  return (
    <>
      <PageHeader title={L('المقررات', 'Courses')} subtitle={L('عدّل وصف كل مقرر ومنهجه وسعره ومواعيده.', 'Edit each course’s description, syllabus, price and schedule.')}
        actions={<Link to="/admin/courses/new" className="inline-flex items-center min-h-10 px-4 text-sm bg-charcoal text-ivory hover:bg-bronze">+ {L('مقرر جديد', 'New course')}</Link>} />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('بحث…', 'Search…')} aria-label={L('بحث', 'Search')} className={inputCls() + ' mb-5 max-w-sm'} />
      <div className="space-y-6">
        {groups.filter(([, items]) => items.length).map(([title, items]) => (
          <section key={title}>
            <h2 className="text-sm text-bronze mb-2">{title}</h2>
            <ul className="border border-sand divide-y divide-sand bg-white/50">
              {items.map((c) => {
                const missing = [!c.overview && L('الوصف', 'description'), !c.syllabus.length && L('المنهج', 'syllabus'), c.priceUsd == null && L('السعر', 'price')].filter(Boolean);
                return (
                  <li key={c.slug}>
                    <Link to={`/admin/courses/${c.slug}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 sm:p-4 hover:bg-sand/15">
                      {c.code && <span className="text-xs text-sage w-14 font-ui" dir="ltr">{c.code}</span>}
                      <span className="flex-1 min-w-[50%]">{c.title[lang]}</span>
                      {!c.published && <Badge tone="red">{L('مخفي', 'Hidden')}</Badge>}
                      {missing.length > 0 && <Badge tone="bronze">{L('ينقصه: ', 'Missing: ') + missing.join('، ')}</Badge>}
                      <span className="text-sm text-sage tabular-nums">{c.priceUsd != null ? `$${c.priceUsd}` : '—'}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

const blankCourse = (): AdminCourse => ({
  slug: '', program: 'biogeometry', semester: null, code: null, level: null, title: emptyI18n(), overview: null, syllabus: [],
  schedule: null, format: null, imageUrl: null, fileUrl: null, priceUsd: null, hours: null, nonMedical: false, sort: 0, published: true,
});

export function CourseEdit({ slug }: { slug: string | null }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const { navigate } = useRouter();
  const isNew = slug === null;
  const load = useApi(() => (isNew ? Promise.resolve(blankCourse()) : adminApi.courses.get(slug)), [slug]);
  const { draft: c, set, dirty, reset, commit } = useDraft(load.data);
  const [saving, setSaving] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  useUnsavedWarning(dirty);

  if (load.loading && !c) return <Loading />;
  if (load.error || !c) return <ErrorBox error={load.error} retry={load.reload} />;
  const err = (f: string) => (errs.includes(f) ? L('قيمة غير صالحة', 'Invalid value') : undefined);

  const save = async () => {
    setSaving(true); setErrs([]);
    try {
      const saved = isNew ? await adminApi.courses.create(c) : await adminApi.courses.update(slug, c);
      commit(saved);
      toast(L('تم الحفظ.', 'Saved.'));
      if (isNew || saved.slug !== slug) navigate(`/admin/courses/${saved.slug}`);
    } catch (e) {
      setErrs((e as ApiError).fields ?? []);
      toast(errorText(e, ar), 'error');
    } finally { setSaving(false); }
  };
  const del = async () => {
    if (!(await confirm({ title: L('حذف هذا المقرر؟', 'Delete this course?'), body: L('سيختفي من الموقع نهائيًا. يمكنك بدلًا من ذلك إخفاؤه.', 'It will be removed from the website permanently. You can hide it instead.'), confirm: L('حذف', 'Delete'), danger: true }))) return;
    try { await adminApi.courses.remove(slug!); toast(L('تم الحذف.', 'Deleted.')); navigate('/admin/courses'); }
    catch (e) { toast(errorText(e, ar), 'error'); }
  };

  return (
    <>
      <Link to="/admin/courses" className="text-sm text-sage hover:text-bronze">{ar ? '→' : '←'} {L('المقررات', 'Courses')}</Link>
      <PageHeader title={isNew ? L('مقرر جديد', 'New course') : c.title[ar ? 'ar' : 'en'] || slug!}
        actions={!isNew && <a href={`/courses/${slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-10 px-4 text-sm border border-charcoal/30 hover:border-bronze">{L('معاينة ↗', 'Preview ↗')}</a>} />

      <div className="space-y-5">
        <Card title={L('المعلومات الأساسية', 'Basics')}>
          <div className="space-y-4">
            <I18nInput label={L('عنوان المقرر', 'Course title')} value={c.title} onChange={(v) => set('title', v)} required error={err('title')} />
            <div className="grid sm:grid-cols-2 gap-4">
              <TextInput label={L('الرابط (slug)', 'URL slug')} dir="ltr" value={c.slug} onChange={(v) => set('slug', v.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                hint={`/courses/${c.slug || '…'}`} error={err('slug')} required />
              <Select label={L('البرنامج', 'Programme')} value={c.program} onChange={(v) => { set('program', v); set('semester', v === 'wisdom-code' ? c.semester ?? 1 : null); }}
                options={[['wisdom-code', L('الدبلومة', 'Diploma')], ['biogeometry', L('البايوجيومتري', 'BioGeometry')], ['noor-maknoon', L('نور مكنون', 'Noor Maknoon')]]} />
            </div>
            {c.program === 'wisdom-code' ? (
              <div className="grid sm:grid-cols-3 gap-4">
                <Select label={L('الفصل', 'Semester')} value={String(c.semester ?? 1) as '1'} onChange={(v) => set('semester', Number(v))}
                  options={[1, 2, 3, 4, 5].map((n) => [String(n) as '1', String(n)])} />
                <TextInput label={L('الكود', 'Code')} dir="ltr" value={c.code} onChange={(v) => set('code', v || null)} placeholder="WC 101" />
                <TextInput label={L('الترتيب', 'Order')} type="number" value={c.sort} onChange={(v) => set('sort', Number(v) || 0)} />
              </div>
            ) : (
              <div className="grid sm:grid-cols-[1fr_140px] gap-4">
                <I18nInput label={L('المستوى', 'Level')} value={c.level} onChange={(v) => set('level', v)} />
                <TextInput label={L('الترتيب', 'Order')} type="number" value={c.sort} onChange={(v) => set('sort', Number(v) || 0)} />
              </div>
            )}
          </div>
        </Card>

        <Card title={L('السعر والمواعيد', 'Price & schedule')}>
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <TextInput label={L('السعر (دولار)', 'Price (USD)')} type="number" dir="ltr" value={c.priceUsd} onChange={(v) => set('priceUsd', v === '' ? null : Number(v))}
                hint={L('اتركه فارغًا ليظهر "السعر عند الطلب".', 'Leave empty to show "Price on request".')} error={err('priceUsd')} />
              <TextInput label={L('عدد الساعات', 'Instructional hours')} type="number" dir="ltr" value={c.hours} onChange={(v) => set('hours', v === '' ? null : Number(v))} error={err('hours')} />
            </div>
            <I18nInput label={L('المواعيد', 'Schedule')} value={c.schedule} onChange={(v) => set('schedule', v)} hint={L('مثال: كل سبت، ٦–٩ مساءً، يبدأ ١٠ يناير', 'e.g. Saturdays 6–9 pm, starts 10 January')} />
            <I18nInput label={L('نظام الدراسة', 'Format')} value={c.format} onChange={(v) => set('format', v)} hint={L('مثال: حضوري في القاهرة / أونلاين عبر Zoom', 'e.g. In person in Cairo / Online via Zoom')} />
          </div>
        </Card>

        <Card title={L('المحتوى', 'Content')}>
          <div className="space-y-5">
            <I18nInput label={L('نظرة عامة', 'Overview')} multiline rows={6} value={c.overview} onChange={(v) => set('overview', v)} hint={L('اترك سطرًا فارغًا بين الفقرات.', 'Leave a blank line between paragraphs.')} />
            <RowsEditor label={L('المنهج — الوحدات', 'Syllabus — modules')} rows={c.syllabus} onChange={(r) => set('syllabus', r)} addLabel={L('إضافة وحدة', 'Add module')} blank={emptyI18n}
              render={(m, setM) => (
                <div className="grid md:grid-cols-2 gap-2">
                  <input aria-label="العربية" placeholder="العربية" dir="rtl" value={m.ar} onChange={(e) => setM({ ...m, ar: e.target.value })} className={inputCls() + ' font-ar'} />
                  <input aria-label="English" placeholder="English" dir="ltr" value={m.en} onChange={(e) => setM({ ...m, en: e.target.value })} className={inputCls() + ' font-ui'} />
                </div>
              )} />
            <UploadField label={L('صورة المقرر', 'Course image')} folder="courses" value={c.imageUrl} onChange={(v) => set('imageUrl', v)}
              hint={c.program === 'noor-maknoon' ? L('هي أيضًا الصورة الكبيرة في أول الصفحة الرئيسية.', 'Also the large photo at the top of the homepage.') : undefined} />
            <UploadField label={L('ملف المقرر (PDF)', 'Course file (PDF)')} folder="courses" kind="pdf" value={c.fileUrl} onChange={(v) => set('fileUrl', v)} />
          </div>
        </Card>

        <Card title={L('النشر', 'Publishing')}>
          <div className="space-y-4">
            <Toggle label={L('منشور على الموقع', 'Published on the website')} checked={c.published} onChange={(v) => set('published', v)} />
            <Toggle label={L('إظهار تنبيه "ليس تدريبًا طبيًا"', 'Show the "not medical training" notice')} checked={c.nonMedical} onChange={(v) => set('nonMedical', v)} />
          </div>
        </Card>
      </div>

      <SaveBar dirty={dirty || isNew} saving={saving} onSave={save} onDiscard={isNew ? undefined : reset}
        extra={!isNew && <Button variant="ghost" className="text-red-800" onClick={del}>{L('حذف', 'Delete')}</Button>} />
    </>
  );
}
