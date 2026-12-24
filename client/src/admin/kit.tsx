import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { useLang } from '../lib/i18n';
import { sized } from '../lib/media';
import type { ApiError } from '../lib/api';
import type { AboutItem, I18n, I18nList } from '../lib/types';
import { adminApi } from './api';

// ======================= helpers =======================
/** Pick Arabic or English UI text for the dashboard. */
export function useL() {
  const { ar } = useLang();
  return (a: string, e: string) => (ar ? a : e);
}
export const emptyI18n = (): I18n => ({ ar: '', en: '' });
export const fmtDateTime = (iso: string, ar: boolean) =>
  new Date(iso).toLocaleString(ar ? 'ar-EG' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });

/** Warn before leaving the page with unsaved changes. */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    addEventListener('beforeunload', h);
    return () => removeEventListener('beforeunload', h);
  }, [dirty]);
}

/** Turn an API error into a readable message. */
export function errorText(e: unknown, ar: boolean): string {
  const x = e as ApiError;
  const m: Record<string, [string, string]> = {
    network: ['تعذّر الاتصال بالخادم.', 'Could not reach the server.'],
    validation: ['بعض الحقول غير صالحة — راجع الحقول المحددة.', 'Some fields are invalid — check the highlighted fields.'],
    duplicate: ['هذا الرابط (slug) مستخدم بالفعل.', 'This slug is already in use.'],
    not_found: ['العنصر غير موجود.', 'Item not found.'],
    rate_limited: ['محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.', 'Too many attempts. Please wait and try again.'],
    cloudinary_not_configured: ['Cloudinary غير مُعد. أضف مفاتيحه في ملف ‎.env ثم أعد تشغيل الخادم.', 'Cloudinary is not configured. Add its keys to .env and restart the server.'],
  };
  const pair = m[x?.code] ?? ['حدث خطأ غير متوقع.', 'Something went wrong.'];
  return ar ? pair[0] : pair[1];
}

// ======================= toasts =======================
type Toast = { id: number; text: string; tone: 'ok' | 'error' };
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast['tone'] = 'ok') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, text, tone }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), tone === 'error' ? 6000 : 3000);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-20 inset-x-4 sm:inset-x-auto sm:end-6 z-[60] flex flex-col gap-2 items-stretch sm:items-end" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`fade px-4 py-3 text-sm shadow-lg border ${t.tone === 'error' ? 'bg-[#fbeeee] border-red-300 text-red-900' : 'bg-charcoal border-charcoal text-ivory'}`}>{t.text}</div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

// ======================= confirm dialog =======================
type ConfirmOpts = { title: string; body?: string; confirm: string; danger?: boolean };
const ConfirmCtx = createContext<(o: ConfirmOpts) => Promise<boolean>>(async () => false);
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const L = useL();
  const btnRef = useRef<HTMLButtonElement>(null);
  const ask = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setState({ ...o, resolve })), []);
  const close = (v: boolean) => { state?.resolve(v); setState(null); };
  useEffect(() => {
    if (!state) return;
    btnRef.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close(false);
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      {state && (
        <div className="fixed inset-0 z-[70] bg-charcoal/40 flex items-end sm:items-center justify-center p-4" onClick={() => close(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="cf-title" className="fade bg-ivory w-full max-w-md p-6 border border-sand shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 id="cf-title" className="text-lg font-medium">{state.title}</h2>
            {state.body && <p className="mt-2 text-sm text-charcoal/75 leading-relaxed">{state.body}</p>}
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <Button variant="ghost" onClick={() => close(false)}>{L('إلغاء', 'Cancel')}</Button>
              <Button ref={btnRef} variant={state.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{state.confirm}</Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmCtx.Provider>
  );
}
export const useConfirm = () => useContext(ConfirmCtx);

// ======================= primitives =======================
type BtnVariant = 'primary' | 'ghost' | 'danger' | 'outline';
export function Button({ variant = 'primary', className = '', ref, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; ref?: Ref<HTMLButtonElement> }) {
  const v = {
    primary: 'bg-charcoal text-ivory border-charcoal hover:bg-bronze hover:border-bronze',
    outline: 'border-charcoal/30 hover:border-bronze hover:text-bronze bg-ivory',
    ghost: 'border-transparent hover:bg-sand/30',
    danger: 'bg-red-800 text-white border-red-800 hover:bg-red-900',
  }[variant];
  return <button ref={ref} type="button" className={`inline-flex items-center justify-center gap-2 min-h-10 px-4 text-sm border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${v} ${className}`} {...rest} />;
}

export const inputCls = (invalid?: boolean) =>
  `w-full bg-white/70 border px-3 py-2.5 text-sm outline-none focus:border-bronze focus:bg-white transition-colors ${invalid ? 'border-red-600' : 'border-charcoal/20'}`;

export function Field({ label, hint, error, children, id, required }: { label: string; hint?: string; error?: string; children: ReactNode; id?: string; required?: boolean }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium mb-1.5">{label}{required && <span className="text-bronze"> *</span>}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-sage">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

export function TextInput({ label, value, onChange, hint, error, type = 'text', dir, required, placeholder }:
  { label: string; value: string | number | null | undefined; onChange: (v: string) => void; hint?: string; error?: string; type?: string; dir?: 'ltr' | 'rtl'; required?: boolean; placeholder?: string }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} id={id} required={required}>
      <input id={id} type={type} dir={dir} value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls(!!error)} aria-invalid={!!error} />
    </Field>
  );
}

export function Select<T extends string>({ label, value, onChange, options, hint }:
  { label: string; value: T; onChange: (v: T) => void; options: Array<[T, string]>; hint?: string }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} id={id}>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={inputCls()}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </Field>
  );
}

export function Toggle({ label, checked, onChange, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <button id={id} type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-bronze' : 'bg-charcoal/20'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'start-[22px]' : 'start-0.5'}`} />
      </button>
      <label htmlFor={id} className="text-sm cursor-pointer">
        {label}{hint && <span className="block text-xs text-sage mt-0.5">{hint}</span>}
      </label>
    </div>
  );
}

/** Arabic + English side by side (stacked on phones). */
export function I18nInput({ label, value, onChange, multiline, rows = 4, required, error, hint }:
  { label: string; value: I18n | null | undefined; onChange: (v: I18n) => void; multiline?: boolean; rows?: number; required?: boolean; error?: string; hint?: string }) {
  const v = value ?? emptyI18n();
  const idA = useId(), idE = useId();
  const box = (lang: 'ar' | 'en', id: string) => {
    const common = { id, dir: lang === 'ar' ? 'rtl' : 'ltr', lang, value: v[lang], 'aria-invalid': !!error,
      className: inputCls(!!error) + (lang === 'ar' ? ' font-ar' : ' font-ui'),
      onChange: (e: { target: { value: string } }) => onChange({ ...v, [lang]: e.target.value }) } as const;
    return multiline ? <textarea rows={rows} {...common} /> : <input {...common} />;
  };
  return (
    <fieldset>
      <legend className="block text-sm font-medium mb-1.5">{label}{required && <span className="text-bronze"> *</span>}</legend>
      <div className="grid md:grid-cols-2 gap-2">
        <div><label htmlFor={idA} className="block text-[11px] tracking-wide text-sage mb-1">العربية</label>{box('ar', idA)}</div>
        <div><label htmlFor={idE} className="block text-[11px] tracking-wide text-sage mb-1">English</label>{box('en', idE)}</div>
      </div>
      {hint && !error && <p className="mt-1 text-xs text-sage">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </fieldset>
  );
}

/** Bilingual bullet list: one item per line. */
export function I18nListInput({ label, value, onChange, hint }: { label: string; value: I18nList; onChange: (v: I18nList) => void; hint?: string }) {
  const L = useL();
  return (
    <I18nInput label={label} multiline rows={Math.max(4, value.ar.length + 1, value.en.length + 1)}
      hint={hint ?? L('عنصر واحد في كل سطر.', 'One item per line.')}
      value={{ ar: value.ar.join('\n'), en: value.en.join('\n') }}
      onChange={(v) => onChange({ ar: v.ar.split('\n'), en: v.en.split('\n') })} />
  );
}

/** Reorderable list of rows (syllabus modules, CV entries…). */
export function RowsEditor<T>({ label, rows, onChange, blank, render, addLabel }:
  { label: string; rows: T[]; onChange: (r: T[]) => void; blank: () => T; render: (row: T, set: (r: T) => void, i: number) => ReactNode; addLabel: string }) {
  const L = useL();
  const move = (i: number, d: number) => { const r = [...rows]; [r[i], r[i + d]] = [r[i + d], r[i]]; onChange(r); };
  return (
    <fieldset>
      <legend className="block text-sm font-medium mb-2">{label}</legend>
      <ol className="space-y-2">
        {rows.map((row, i) => (
          <li key={i} className="border border-sand bg-white/40 p-3 flex gap-3">
            <span className="text-xs text-bronze tabular-nums pt-2 w-5 shrink-0">{i + 1}</span>
            <div className="flex-1 min-w-0">{render(row, (r) => onChange(rows.map((x, k) => (k === i ? r : x))), i)}</div>
            <div className="flex flex-col gap-1 shrink-0">
              <IconBtn label={L('أعلى', 'Move up')} disabled={i === 0} onClick={() => move(i, -1)}>↑</IconBtn>
              <IconBtn label={L('أسفل', 'Move down')} disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓</IconBtn>
              <IconBtn label={L('حذف', 'Remove')} onClick={() => onChange(rows.filter((_, k) => k !== i))}>✕</IconBtn>
            </div>
          </li>
        ))}
      </ol>
      <Button variant="outline" className="mt-2" onClick={() => onChange([...rows, blank()])}>+ {addLabel}</Button>
    </fieldset>
  );
}
const IconBtn = ({ label, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button type="button" aria-label={label} title={label} className="w-8 h-8 text-sm border border-sand hover:border-bronze hover:text-bronze disabled:opacity-30 disabled:hover:border-sand disabled:hover:text-current" {...rest}>{children}</button>
);

export function AboutItemsEditor({ label, rows, onChange }: { label: string; rows: AboutItem[]; onChange: (r: AboutItem[]) => void }) {
  const L = useL();
  return (
    <RowsEditor label={label} rows={rows} onChange={onChange} addLabel={L('إضافة عنصر', 'Add entry')} blank={() => ({ year: '', ar: '', en: '' })}
      render={(r, set) => (
        <div className="grid gap-2 md:grid-cols-[110px_1fr_1fr]">
          <input aria-label={L('السنة', 'Year')} placeholder={L('السنة', 'Year')} dir="ltr" value={r.year} onChange={(e) => set({ ...r, year: e.target.value })} className={inputCls()} />
          <input aria-label="العربية" placeholder="العربية" dir="rtl" value={r.ar} onChange={(e) => set({ ...r, ar: e.target.value })} className={inputCls() + ' font-ar'} />
          <input aria-label="English" placeholder="English" dir="ltr" value={r.en} onChange={(e) => set({ ...r, en: e.target.value })} className={inputCls() + ' font-ui'} />
        </div>
      )} />
  );
}

/** Upload to Cloudinary, or paste a link. Shows a preview for images. */
export function UploadField({ label, value, onChange, folder, kind = 'image', hint }:
  { label: string; value: string | null; onChange: (url: string | null) => void; folder: Parameters<typeof adminApi.upload>[1]; kind?: 'image' | 'pdf' | 'video'; hint?: string }) {
  const L = useL();
  const { ar } = useLang();
  const toast = useToast();
  const [pct, setPct] = useState<number | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const id = useId();
  useEffect(() => { adminApi.config().then((c) => setConfigured(c.cloudinary), () => setConfigured(false)); }, []);

  const pick = async (f: File | undefined) => {
    if (!f) return;
    const { ok, wrong, max } = {
      image: { ok: f.type.startsWith('image/'), wrong: L('اختر ملف صورة.', 'Choose an image file.'), max: 10 },
      video: { ok: f.type.startsWith('video/'), wrong: L('اختر ملف فيديو.', 'Choose a video file.'), max: 50 },
      pdf: { ok: f.type === 'application/pdf', wrong: L('اختر ملف PDF.', 'Choose a PDF file.'), max: 20 },
    }[kind];
    if (!ok) return toast(wrong, 'error');
    if (f.size > max * 1024 * 1024) return toast(L(`الحد الأقصى ${max} ميجابايت.`, `Maximum size is ${max} MB.`), 'error');
    setPct(0);
    try {
      const url = await adminApi.upload(f, folder, setPct);
      onChange(url);
      toast(L('تم الرفع. لا تنسَ الحفظ.', 'Uploaded. Remember to save.'));
    } catch (e) {
      toast(errorText(e, ar) === errorText({}, ar) ? L('فشل الرفع.', 'Upload failed.') : errorText(e, ar), 'error');
    } finally {
      setPct(null);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Field label={label} id={id} hint={hint}>
      <div className="border border-dashed border-charcoal/25 p-3 bg-white/40">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          {value && kind === 'image' && <img src={sized(value, 300)} alt="" className="w-full sm:w-28 h-28 object-cover border border-sand" />}
          {value && kind !== 'image' && <a href={value} target="_blank" rel="noreferrer" className="text-sm text-bronze underline break-all">{L('عرض الملف الحالي', 'View current file')}</a>}
          <div className="flex flex-wrap gap-2">
            <input ref={fileRef} id={id} type="file" className="sr-only" accept={kind === 'pdf' ? 'application/pdf' : `${kind}/*`} onChange={(e) => pick(e.target.files?.[0])} disabled={!configured || pct != null} />
            <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={!configured || pct != null}>
              {pct != null ? `${L('جارٍ الرفع', 'Uploading')} ${pct}%` : value ? L('استبدال', 'Replace') : L('رفع ملف', 'Upload')}
            </Button>
            {value && <Button variant="ghost" onClick={() => onChange(null)}>{L('إزالة', 'Remove')}</Button>}
          </div>
        </div>
        {configured === false && <p className="mt-2 text-xs text-bronze">{L('الرفع غير متاح: أضف مفاتيح Cloudinary في ملف ‎.env. يمكنك لصق رابط بدلًا من ذلك:', 'Uploads unavailable: add the Cloudinary keys to .env. You can paste a link instead:')}</p>}
        <input dir="ltr" placeholder="https://…" aria-label={L('أو الصق رابطًا', 'Or paste a link')} value={value ?? ''} onChange={(e) => onChange(e.target.value.trim() || null)} className={inputCls() + ' mt-2 text-xs'} />
      </div>
    </Field>
  );
}

// ======================= layout bits =======================
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div>
        <h1 className="h-display text-3xl md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-sage">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export const Card = ({ children, className = '', title }: { children: ReactNode; className?: string; title?: string }) => (
  <section className={`bg-white/60 border border-sand p-4 sm:p-6 ${className}`}>
    {title && <h2 className="text-base font-medium mb-4 pb-3 border-b border-sand">{title}</h2>}
    {children}
  </section>
);

export const Badge = ({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'bronze' | 'sage' | 'red' | 'dark' }) => {
  const c = { neutral: 'bg-sand/30 text-charcoal/80', bronze: 'bg-bronze/15 text-bronzedk', sage: 'bg-sage/15 text-sage', red: 'bg-red-100 text-red-800', dark: 'bg-charcoal text-ivory' }[tone];
  return <span className={`inline-flex items-center text-[11px] px-2 py-0.5 whitespace-nowrap ${c}`}>{children}</span>;
};

/** Sticky save bar shown at the bottom of editors. */
export function SaveBar({ dirty, saving, onSave, onDiscard, extra }: { dirty: boolean; saving: boolean; onSave: () => void; onDiscard?: () => void; extra?: ReactNode }) {
  const L = useL();
  return (
    <div className="sticky bottom-0 z-20 -mx-4 sm:-mx-6 lg:-mx-10 mt-8 px-4 sm:px-6 lg:px-10 py-3 bg-ivory/95 backdrop-blur border-t border-sand flex flex-wrap items-center gap-3">
      <span className={`text-sm ${dirty ? 'text-bronze' : 'text-sage'}`}>{dirty ? L('تغييرات غير محفوظة', 'Unsaved changes') : L('كل التغييرات محفوظة', 'All changes saved')}</span>
      <div className="ms-auto flex flex-wrap gap-2">
        {extra}
        {onDiscard && dirty && <Button variant="ghost" onClick={onDiscard} disabled={saving}>{L('تراجع', 'Discard')}</Button>}
        <Button onClick={onSave} disabled={!dirty || saving}>{saving ? L('جارٍ الحفظ…', 'Saving…') : L('حفظ', 'Save')}</Button>
      </div>
    </div>
  );
}

export const Loading = () => {
  const L = useL();
  return <div className="space-y-3" role="status"><span className="sr-only">{L('جارٍ التحميل…', 'Loading…')}</span>{[1, 2, 3].map((i) => <div key={i} className="h-14 bg-sand/20 animate-pulse" />)}</div>;
};

export function ErrorBox({ error, retry }: { error: unknown; retry?: () => void }) {
  const { ar } = useLang();
  const L = useL();
  return (
    <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm flex flex-wrap items-center gap-3 justify-between">
      <span className="text-red-900">{errorText(error, ar)}</span>
      {retry && <Button variant="outline" onClick={retry}>{L('إعادة المحاولة', 'Try again')}</Button>}
    </div>
  );
}

export const EmptyState = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="border border-dashed border-sand p-8 text-center text-sm text-sage">
    <p>{children}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/** Generic loader for one async value. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    fn().then((data) => alive && setState({ data, loading: false }), (error) => alive && setState({ error, loading: false }));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1), setData: (d: T) => setState({ data: d, loading: false }) };
}

/** Editable copy of a record with dirty tracking. */
export function useDraft<T>(initial: T | undefined) {
  const [draft, setDraft] = useState<T | undefined>(initial);
  const [base, setBase] = useState<T | undefined>(initial);
  useEffect(() => { setDraft(initial); setBase(initial); }, [initial]);
  const dirty = draft !== undefined && JSON.stringify(draft) !== JSON.stringify(base);
  return {
    draft, setDraft, dirty,
    set: <K extends keyof T>(k: K, v: T[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d)),
    reset: () => setDraft(base),
    commit: (saved: T) => { setBase(saved); setDraft(saved); },
  };
}
