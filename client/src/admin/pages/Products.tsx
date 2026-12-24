import { useState } from 'react';
import { Link, useRouter } from '../../lib/router';
import { useLang } from '../../lib/i18n';
import type { ApiError } from '../../lib/api';
import { adminApi, type AdminProduct } from '../api';
import {
  Badge, Button, Card, EmptyState, emptyI18n, ErrorBox, errorText, I18nInput, Loading, PageHeader, RowsEditor, SaveBar, Select,
  TextInput, Toggle, UploadField, useConfirm, useDraft, useL, useLoad, useToast, useUnsavedWarning,
} from '../kit';
import { sized } from '../../lib/media';
import { slugify } from './Events';

export function ProductsList() {
  const L = useL();
  const { lang } = useLang();
  const list = useLoad(() => adminApi.products.list());
  if (list.loading && !list.data) return <Loading />;
  if (list.error || !list.data) return <ErrorBox error={list.error} retry={list.reload} />;
  const add = <Link to="/admin/products/new" className="inline-flex items-center min-h-10 px-4 text-sm bg-charcoal text-ivory hover:bg-bronze">+ {L('منتج جديد', 'New product')}</Link>;
  return (
    <>
      <PageHeader title={L('الكتب والمنتجات', 'Books & products')} subtitle={L('المنتج بدون سعر يظهر "السعر عند الطلب".', 'A product without a price shows "Price on request".')} actions={add} />
      {list.data.length === 0 ? <EmptyState action={add}>{L('لا توجد منتجات بعد.', 'No products yet.')}</EmptyState> : (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.data.map((p) => (
            <li key={p.slug}>
              <Link to={`/admin/products/${p.slug}`} className="flex gap-3 border border-sand bg-white/50 p-3 hover:border-bronze h-full">
                {p.imageUrl ? <img src={sized(p.imageUrl, 200)} alt="" className="w-16 h-16 object-cover shrink-0" /> : <div className="w-16 h-16 bg-sand/30 shrink-0" />}
                <div className="min-w-0">
                  <p className="font-medium leading-snug">{p.title[lang]}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Badge>{p.type === 'digital' ? L('رقمي', 'Digital') : L('مادي', 'Physical')}</Badge>
                    {p.priceUsd != null ? <Badge tone="sage">${p.priceUsd}</Badge> : <Badge tone="bronze">{L('بدون سعر', 'No price')}</Badge>}
                    {!p.published && <Badge tone="red">{L('مخفي', 'Hidden')}</Badge>}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const blankProduct = (): AdminProduct => ({
  slug: '', type: 'physical', relatedCourseSlug: null, title: emptyI18n(), description: null, contents: [], priceUsd: null, imageUrl: null, fileUrl: null, sort: 0, published: true,
});

export function ProductEdit({ slug }: { slug: string | null }) {
  const L = useL();
  const { ar, lang } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const { navigate } = useRouter();
  const isNew = slug === null;
  const load = useLoad(() => (isNew ? Promise.resolve(blankProduct()) : adminApi.products.get(slug)), [slug]);
  const courses = useLoad(() => adminApi.courses.list());
  const { draft: p, set, setDraft, dirty, reset, commit } = useDraft(load.data);
  const [saving, setSaving] = useState(false);
  const [errs, setErrs] = useState<string[]>([]);
  useUnsavedWarning(dirty);
  if (load.loading && !p) return <Loading />;
  if (load.error || !p) return <ErrorBox error={load.error} retry={load.reload} />;
  const err = (f: string) => (errs.includes(f) ? L('قيمة غير صالحة', 'Invalid value') : undefined);

  const save = async () => {
    setSaving(true); setErrs([]);
    try {
      const saved = isNew ? await adminApi.products.create(p) : await adminApi.products.update(slug, p);
      commit(saved); toast(L('تم الحفظ.', 'Saved.'));
      if (isNew || saved.slug !== slug) navigate(`/admin/products/${saved.slug}`);
    } catch (x) { setErrs((x as ApiError).fields ?? []); toast(errorText(x, ar), 'error'); }
    finally { setSaving(false); }
  };
  const del = async () => {
    if (!(await confirm({ title: L('حذف هذا المنتج؟', 'Delete this product?'), body: L('لا يمكن التراجع عن الحذف.', 'This cannot be undone.'), confirm: L('حذف', 'Delete'), danger: true }))) return;
    try { await adminApi.products.remove(slug!); toast(L('تم الحذف.', 'Deleted.')); navigate('/admin/products'); }
    catch (x) { toast(errorText(x, ar), 'error'); }
  };

  return (
    <>
      <Link to="/admin/products" className="text-sm text-sage hover:text-bronze">{ar ? '→' : '←'} {L('المنتجات', 'Products')}</Link>
      <PageHeader title={isNew ? L('منتج جديد', 'New product') : p.title[lang] || slug!}
        actions={!isNew && <a href={`/shop/${slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-10 px-4 text-sm border border-charcoal/30 hover:border-bronze">{L('معاينة ↗', 'Preview ↗')}</a>} />
      <div className="space-y-5">
        <Card title={L('المعلومات الأساسية', 'Basics')}>
          <div className="space-y-4">
            <I18nInput label={L('اسم المنتج', 'Product name')} value={p.title} required error={err('title')}
              onChange={(v) => setDraft({ ...p, title: v, slug: isNew && (!p.slug || p.slug === slugify(p.title.en)) ? slugify(v.en) : p.slug })} />
            <div className="grid sm:grid-cols-2 gap-4">
              <TextInput label={L('الرابط (slug)', 'URL slug')} dir="ltr" value={p.slug} onChange={(v) => set('slug', v.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} hint={`/shop/${p.slug || '…'}`} error={err('slug')} required />
              <Select label={L('النوع', 'Type')} value={p.type} onChange={(v) => set('type', v)} options={[['physical', L('مطبوع أو مادي', 'Print or physical')], ['digital', L('رقمي', 'Digital')]]} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <TextInput label={L('السعر (دولار)', 'Price (USD)')} type="number" dir="ltr" value={p.priceUsd} onChange={(v) => set('priceUsd', v === '' ? null : Number(v))} hint={L('اتركه فارغًا ليظهر "السعر عند الطلب".', 'Leave empty to show "Price on request".')} error={err('priceUsd')} />
              <Select label={L('مقرر مرتبط', 'Related course')} value={p.relatedCourseSlug ?? ''} onChange={(v) => set('relatedCourseSlug', v || null)}
                options={[['', L('— بدون —', '— None —')], ...(courses.data ?? []).map((c): [string, string] => [c.slug, c.title[lang]])]} />
            </div>
          </div>
        </Card>
        <Card title={L('الوصف والصورة', 'Description & image')}>
          <div className="space-y-4">
            <I18nInput label={L('الوصف', 'Description')} multiline rows={5} value={p.description} onChange={(v) => set('description', v)} hint={L('المواصفات، الشحن أو صيغة الملف…', 'Specifications, shipping or file format…')} />
            <RowsEditor label={L('محتويات الكتاب (الأبواب أو الفصول)', 'Book contents (parts or chapters)')} rows={p.contents} onChange={(r) => set('contents', r)} addLabel={L('إضافة فصل', 'Add chapter')} blank={emptyI18n}
              render={(r, setR) => <I18nInput label={L('العنوان', 'Title')} value={r} onChange={(x) => setR(x)} />} />
            <UploadField label={L('صورة المنتج', 'Product image')} folder="products" value={p.imageUrl} onChange={(v) => set('imageUrl', v)} />
            <UploadField label={L('ملف الكتاب أو المنتج (PDF)', 'Book or product file (PDF)')} folder="products" kind="pdf" value={p.fileUrl} onChange={(v) => set('fileUrl', v)} />
            <div className="grid sm:grid-cols-2 gap-4 items-end">
              <TextInput label={L('الترتيب', 'Order')} type="number" value={p.sort} onChange={(v) => set('sort', Number(v) || 0)} />
              <Toggle label={L('منشور على الموقع', 'Published on the website')} checked={p.published} onChange={(v) => set('published', v)} />
            </div>
          </div>
        </Card>
      </div>
      <SaveBar dirty={dirty || isNew} saving={saving} onSave={save} onDiscard={isNew ? undefined : reset}
        extra={!isNew && <Button variant="ghost" className="text-red-800" onClick={del}>{L('حذف', 'Delete')}</Button>} />
    </>
  );
}
