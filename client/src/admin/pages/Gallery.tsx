import { useState } from 'react';
import { useLang } from '../../lib/i18n';
import { sized } from '../../lib/media';
import { useApi, type ApiError } from '../../lib/api';
import { adminApi, type AdminGalleryItem } from '../api';
import type { Album } from '../../lib/types';
import { Badge, Button, Card, EmptyState, ErrorBox, errorText, I18nInput, Loading, PageHeader, Select, TextInput, Toggle, UploadField, useConfirm, useL, useToast } from '../kit';

const ALBUMS: Array<[Album, string, string]> = [
  ['architecture', 'العمارة', 'Architecture'], ['courses', 'ختام الكورسات', 'End of courses'], ['noor-maknoon', 'نور مكنون', 'Noor Maknoon'],
];

function Editor({ item, onSaved, onCancel }: { item: AdminGalleryItem; onSaved: () => void; onCancel: () => void }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const [d, setD] = useState(item);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true);
    try {
      if (d.id) await adminApi.gallery.update(d.id, d); else await adminApi.gallery.create(d);
      toast(L('تم الحفظ.', 'Saved.')); onSaved();
    } catch (e) {
      toast((e as ApiError).fields?.includes('imageUrl') ? L('أضف صورة أولًا.', 'Add an image first.') : errorText(e, ar), 'error');
    } finally { setSaving(false); }
  };
  return (
    <Card className="border-bronze" title={d.id ? L('تعديل', 'Edit') : L('إضافة صورة أو فيديو', 'Add a photo or video')}>
      <div className="space-y-4">
        <div className="grid md:grid-cols-2 gap-5">
          <UploadField label={L('الصورة', 'Image')} folder="gallery" value={d.imageUrl || null} onChange={(v) => setD({ ...d, imageUrl: v ?? '' })} hint={L('للفيديو: هذه صورة الغلاف.', 'For a video, this is its cover.')} />
          <UploadField label={L('فيديو (اختياري)', 'Video (optional)')} folder="gallery" kind="video" value={d.videoUrl} onChange={(v) => setD({ ...d, videoUrl: v })} />
        </div>
        <I18nInput label={L('التعليق', 'Caption')} value={d.caption} onChange={(v) => setD({ ...d, caption: v })} />
        <div className="grid sm:grid-cols-[1fr_120px] gap-4">
          <Select label={L('الألبوم', 'Album')} value={d.album} onChange={(v) => setD({ ...d, album: v })} options={ALBUMS.map(([k, a, e]) => [k, L(a, e)])} />
          <TextInput label={L('الترتيب', 'Order')} type="number" value={d.sort} onChange={(v) => setD({ ...d, sort: Number(v) || 0 })} />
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

export default function Gallery() {
  const L = useL();
  const { lang, ar } = useLang();
  const toast = useToast();
  const confirm = useConfirm();
  const [album, setAlbum] = useState<Album>('architecture');
  const [editing, setEditing] = useState<AdminGalleryItem | null>(null);
  const list = useApi(() => adminApi.gallery.list());
  if (list.loading && !list.data) return <Loading />;
  if (list.error || !list.data) return <ErrorBox error={list.error} retry={list.reload} />;
  const items = list.data.filter((g) => g.album === album);
  const add = () => setEditing({ id: 0, album, imageUrl: '', videoUrl: null, caption: null, sort: Math.max(0, ...items.map((g) => g.sort)) + 1, published: true });

  const del = async (g: AdminGalleryItem) => {
    if (!(await confirm({ title: L('حذف هذه الصورة؟', 'Delete this photo?'), body: L('ستختفي من الموقع.', 'It will disappear from the website.'), confirm: L('حذف', 'Delete'), danger: true }))) return;
    try { await adminApi.gallery.remove(g.id); toast(L('تم الحذف.', 'Deleted.')); setEditing(null); list.reload(); }
    catch (e) { toast(errorText(e, ar), 'error'); }
  };

  return (
    <>
      <PageHeader title={L('الصور والفيديو', 'Photos & video')}
        subtitle={L('في الصفحة الرئيسية: الصورة الثالثة في ألبوم العمارة، وآخر صورة في ألبوم نور مكنون، وأول أربع صور من ختام الكورسات.', 'On the homepage: the third Architecture photo, the last Noor Maknoon photo and the first four end-of-course photos.')}
        actions={<Button onClick={add}>+ {L('إضافة', 'Add')}</Button>} />
      <div className="flex gap-1 mb-5 border-b border-sand overflow-x-auto" role="tablist">
        {ALBUMS.map(([k, a, e]) => (
          <button key={k} role="tab" aria-selected={album === k} onClick={() => { setAlbum(k); setEditing(null); }}
            className={`px-3 min-h-11 text-sm whitespace-nowrap border-b-2 ${album === k ? 'border-bronze text-bronze' : 'border-transparent hover:text-bronze'}`}>
            {L(a, e)} <span className="text-xs text-sage tabular-nums">({list.data!.filter((g) => g.album === k).length})</span>
          </button>
        ))}
      </div>
      {editing && <div className="mb-5"><Editor key={editing.id || 'new'} item={editing} onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); list.reload(); }} /></div>}
      {items.length === 0 ? !editing && <EmptyState action={<Button variant="outline" onClick={add}>+ {L('إضافة أول صورة', 'Add the first photo')}</Button>}>{L('لا توجد صور في هذا الألبوم.', 'No photos in this album.')}</EmptyState> : (
        <ul className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {items.map((g) => (
            <li key={g.id} className="border border-sand bg-white/50 flex flex-col">
              <img src={sized(g.imageUrl, 400)} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover" />
              <div className="p-3 flex-1 flex flex-col gap-2">
                <p className="text-sm leading-snug flex-1">{g.caption?.[lang]}</p>
                <div className="flex flex-wrap gap-1.5">{g.videoUrl && <Badge>{L('فيديو', 'Video')}</Badge>}{!g.published && <Badge tone="red">{L('مخفي', 'Hidden')}</Badge>}</div>
                <div className="flex gap-1">
                  <Button variant="outline" onClick={() => { setEditing(g); scrollTo({ top: 0, behavior: 'smooth' }); }}>{L('تعديل', 'Edit')}</Button>
                  <Button variant="ghost" className="text-red-800" onClick={() => del(g)}>{L('حذف', 'Delete')}</Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
