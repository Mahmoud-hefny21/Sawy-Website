import { useEffect, useRef, useState } from 'react';
import { num, useLang } from '../lib/i18n';
import { sized } from '../lib/media';
import type { GalleryItem } from '../lib/types';
import { Btn, Img } from './ui';

const Play = () => (
  <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
    <span className="w-14 h-14 rounded-full bg-charcoal/75 grid place-items-center"><svg width="20" height="20" viewBox="0 0 24 24" fill="#FFFFFF"><path d="M8 5v14l11-7z" /></svg></span>
  </span>
);

/** Photos and videos that open full screen. `uniform` = equal 4:3 tiles that keep the top, where the faces are (people); otherwise each keeps its own shape (drawings). `first` = how many show before "show all" (four on smaller screens). */
export function Gallery({ items, uniform = false, first }: { items: GalleryItem[]; uniform?: boolean; first?: number }) {
  const { lang, ar, tr } = useLang();
  const [all, setAll] = useState(!first || items.length <= first);
  const [open, setOpen] = useState<number | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const item = open == null ? null : items[open];
  const step = (d: number) => setOpen((i) => (i == null ? i : (i + d + items.length) % items.length));

  useEffect(() => { if (open != null && !ref.current?.open) ref.current?.showModal(); }, [open]);

  const ctl = 'h-12 min-w-12 px-4 grid place-items-center text-sm text-ivory/80 hover:text-ivory hover:bg-ivory/10 transition-colors';
  return (
    <>
      <ul className={uniform ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3' : 'columns-2 lg:columns-3 gap-3 sm:gap-5'}>
        {(all ? items : items.slice(0, first)).map((g, i) => (
          <li key={g.id} className={`${!all && i > 3 ? 'max-lg:hidden' : ''} ${uniform ? '' : 'mb-5 sm:mb-7 break-inside-avoid'}`}>
            <button type="button" onClick={() => setOpen(i)} className="group block w-full text-start" aria-label={`${ar ? 'تكبير' : 'Enlarge'}: ${tr(g.caption)}`}>
              <span className="relative block overflow-hidden rounded-xl bg-sand/20">
                <Img src={g.imageUrl} alt={tr(g.caption)} sizes={uniform ? '(min-width: 1024px) 25vw, 50vw' : '(min-width: 1024px) 33vw, 50vw'}
                  className={`w-full ${uniform ? 'aspect-[4/3] object-cover object-top' : 'min-h-32'}`} />
                {g.videoUrl && <Play />}
              </span>
              {!uniform && g.caption && <span className="block mt-2.5 text-sm leading-relaxed text-charcoal/75 group-hover:text-bronzedk">{tr(g.caption)}</span>}
            </button>
          </li>
        ))}
      </ul>
      {!all && <Btn variant="outline" className="mt-4" onClick={() => setAll(true)}>{ar ? `كل الصور (${num(items.length, lang)})` : `All ${items.length} photos`}</Btn>}
      <dialog ref={ref} className="viewer" aria-label={ar ? 'عارض الصور' : 'Photo viewer'} onClose={() => setOpen(null)}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft') step(ar ? 1 : -1); if (e.key === 'ArrowRight') step(ar ? -1 : 1); }}>
        {item && (
          <div className="h-full flex flex-col">
            <div className="flex-1 min-h-0 p-3 sm:p-8 grid place-items-center" onClick={(e) => e.target === e.currentTarget && ref.current?.close()}>
              {item.videoUrl
                ? <video key={item.id} src={item.videoUrl} poster={sized(item.imageUrl, 1200)} controls autoPlay loop playsInline className="max-w-full max-h-full min-h-0" />
                : <img key={item.id} src={sized(item.imageUrl, 1600)} alt={tr(item.caption)} className="max-w-full max-h-full min-h-0 object-contain" />}
            </div>
            <div className="flex items-center gap-1 px-2 sm:px-6 pb-3">
              <p className="flex-1 text-sm px-2" aria-live="polite">{tr(item.caption)}</p>
              {items.length > 1 && <button type="button" className={ctl} onClick={() => step(-1)}>{ar ? 'السابق' : 'Previous'}</button>}
              {items.length > 1 && <button type="button" className={ctl} onClick={() => step(1)}>{ar ? 'التالي' : 'Next'}</button>}
              <button type="button" className={ctl} onClick={() => ref.current?.close()}>{ar ? 'إغلاق' : 'Close'}</button>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
