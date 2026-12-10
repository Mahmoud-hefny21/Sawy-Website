import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, useApi } from '../lib/api';
import { useRouter } from '../lib/router';
import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { Btn, Geo, Heading, Notice, Section } from '../components/ui';

type Field = 'name' | 'email' | 'phone' | 'topic' | 'message' | 'consent';
const EMPTY = { name: '', email: '', phone: '', message: '', consent: false, website: '' };

export default function Contact() {
  const { lang, t, ar } = useLang();
  const SITE = useSettings().settings.contact;
  const { loc } = useRouter();
  const initialTopic = loc.search.get('topic') ?? 'general';
  const [v, setV] = useState({ ...EMPTY, topic: initialTopic });
  const [err, setErr] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [serverError, setServerError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);

  const courses = useApi(() => api.courses());
  const consults = useApi(() => api.consultations());
  const events = useApi(() => api.events());
  const products = useApi(() => api.products());

  useEffect(() => { setV((x) => ({ ...x, topic: initialTopic })); }, [initialTopic]);

  const known = new Set(['general', ...(courses.data ?? []).map((c) => c.slug), ...(consults.data ?? []).map((c) => c.slug), ...(events.data ?? []).map((e) => e.slug), ...(products.data ?? []).map((p) => p.slug)]);

  const validate = () => {
    const e: Partial<Record<Field, string>> = {};
    if (v.name.trim().length < 2) e.name = t.required;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = ar ? 'أدخل بريدًا إلكترونيًا صحيحًا' : 'Enter a valid email address';
    if (v.phone.trim() && !/^[+\d][\d\s-]{6,24}$/.test(v.phone.trim())) e.phone = ar ? 'رقم الهاتف غير صالح' : 'Invalid phone number';
    if (v.message.trim().length < 10) e.message = ar ? 'الرسالة قصيرة جدًا (١٠ أحرف على الأقل)' : 'Message is too short (min 10 characters)';
    if (!v.consent) e.consent = t.required;
    return e;
  };

  const focusFirst = (fields: string[]) => {
    const first = (['name', 'email', 'phone', 'topic', 'message', 'consent'] as const).find((f) => fields.includes(f));
    if (first) formRef.current?.querySelector<HTMLElement>(`#f-${first}`)?.focus();
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError(undefined);
    const e = validate();
    setErr(e);
    if (Object.keys(e).length) return focusFirst(Object.keys(e));
    setStatus('sending');
    try {
      await api.createInquiry({ ...v, phone: v.phone.trim() || undefined, locale: lang });
      setStatus('sent');
    } catch (x) {
      setStatus('idle');
      const a = x as ApiError;
      if (a.code === 'validation') {
        const fe = Object.fromEntries(a.fields.map((f) => [f, ar ? 'قيمة غير صالحة' : 'Invalid value']));
        setErr(fe); focusFirst(a.fields);
      } else if (a.code === 'rate_limited') setServerError(ar ? 'محاولات كثيرة. حاول مرة أخرى بعد قليل.' : 'Too many attempts. Please try again shortly.');
      else setServerError(ar ? 'تعذّر الإرسال. تحقق من الاتصال وحاول مرة أخرى.' : 'Could not send. Check your connection and try again.');
    }
  };

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });
  const inputCls = (k: Field) => `w-full bg-transparent border px-4 py-3 focus:border-bronze outline-none ${err[k] ? 'border-red-700' : 'border-charcoal/30'}`;
  const ErrMsg = ({ k }: { k: Field }) => err[k] ? <p id={`e-${k}`} className="text-sm text-red-800 mt-1.5">{err[k]}</p> : null;
  const aria = (k: Field) => ({ 'aria-invalid': !!err[k], 'aria-describedby': err[k] ? `e-${k}` : undefined });

  return (
    <div className="fade"><Section>
      <div className="grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <Heading as="h1" ar="تواصل" en="Contact" />
          <p className="-mt-2 leading-relaxed text-charcoal/80">{ar ? 'للاستفسارات الأكاديمية، والمقررات، والاستشارات، والتعاون البحثي.' : 'For academic inquiries, courses, consultations and research collaboration.'}</p>
          <ul className="mt-8 md:mt-10 border-t border-sand">
            {([['الاستفسارات الأكاديمية والبحثية', 'Academic & research inquiries'], ['التسجيل في المقررات والدبلومة', 'Course & diploma registration'], ['حجز الاستشارات', 'Consultation bookings'], ['الفعاليات والتعاون', 'Events & collaboration']] as const).map(([a, e]) => (
              <li key={e} className="flex items-center gap-3 py-3.5 border-b border-sand text-sm"><span className="w-1.5 h-1.5 rounded-full bg-bronze shrink-0" />{ar ? a : e}</li>
            ))}
          </ul>
          {(SITE.email || SITE.phone) && (
            <dl className="mt-8 space-y-3 text-sm">
              {SITE.email && <div className="flex justify-between gap-4"><dt className="text-sage">{ar ? 'البريد الإلكتروني' : 'Email'}</dt><dd><a dir="ltr" href={`mailto:${SITE.email}`} className="hover:text-bronze">{SITE.email}</a></dd></div>}
              {SITE.phone && <div className="flex justify-between gap-4"><dt className="text-sage">{ar ? 'الهاتف' : 'Phone'}</dt><dd><a dir="ltr" href={`tel:${SITE.phone.replace(/\s/g, '')}`} className="hover:text-bronze">{SITE.phone}</a></dd></div>}
            </dl>
          )}
          <Geo className="w-56 mt-12 text-bronze/50 hidden lg:block" />
        </div>

        <div className="lg:col-span-7">
          {status === 'sent' ? (
            <div className="border border-bronze p-6 sm:p-10 fade" role="status">
              <Geo className="w-16 text-bronze" />
              <h2 className="h-display text-3xl mt-6">{ar ? 'تم استلام رسالتك' : 'Your message has been received'}</h2>
              <p className="mt-4 leading-relaxed">{ar ? 'حُفظ استفسارك وسيتم الرد عليك قريبًا. هذا ليس تأكيدًا لحجز أو تسجيل؛ سيتم التواصل معك للتأكيد.' : 'Your inquiry has been saved and you will receive a reply soon. This is not a booking or registration confirmation — you will be contacted to confirm.'}</p>
              <Btn className="mt-8" variant="outline" onClick={() => { setStatus('idle'); setV({ ...EMPTY, topic: 'general' }); setErr({}); }}>{ar ? 'رسالة جديدة' : 'New message'}</Btn>
            </div>
          ) : (
            <form ref={formRef} noValidate onSubmit={submit} className="space-y-6 border border-sand/80 p-5 sm:p-8 md:p-10 bg-ivory">
              {serverError && <div role="alert"><Notice tone="bronze">{serverError}</Notice></div>}
              <div className="grid sm:grid-cols-2 gap-6">
                <div><label htmlFor="f-name" className="block text-sm mb-2">{ar ? 'الاسم الكامل' : 'Full name'}<span className="text-bronze"> *</span></label>
                  <input id="f-name" autoComplete="name" value={v.name} onChange={set('name')} className={inputCls('name')} {...aria('name')} /><ErrMsg k="name" /></div>
                <div><label htmlFor="f-email" className="block text-sm mb-2">{ar ? 'البريد الإلكتروني' : 'Email'}<span className="text-bronze"> *</span></label>
                  <input id="f-email" type="email" dir="ltr" autoComplete="email" value={v.email} onChange={set('email')} className={inputCls('email')} style={{ textAlign: 'start' }} {...aria('email')} /><ErrMsg k="email" /></div>
              </div>
              <div className="grid sm:grid-cols-2 gap-6">
                <div><label htmlFor="f-phone" className="block text-sm mb-2">{ar ? 'الهاتف (اختياري)' : 'Phone (optional)'}</label>
                  <input id="f-phone" type="tel" dir="ltr" autoComplete="tel" value={v.phone} onChange={set('phone')} className={inputCls('phone')} style={{ textAlign: 'start' }} {...aria('phone')} /><ErrMsg k="phone" /></div>
                <div><label htmlFor="f-topic" className="block text-sm mb-2">{ar ? 'الموضوع' : 'Topic'}</label>
                  <select id="f-topic" value={v.topic} onChange={set('topic')} className={inputCls('topic')}>
                    <option value="general">{ar ? 'استفسار عام' : 'General inquiry'}</option>
                    {!known.has(v.topic) && <option value={v.topic}>{v.topic}</option>}
                    {!!consults.data?.length && <optgroup label={ar ? 'الاستشارات' : 'Consultations'}>{consults.data.map((c) => <option key={c.slug} value={c.slug}>{c.title[lang]}</option>)}</optgroup>}
                    {!!courses.data?.length && <optgroup label={ar ? 'التسجيل في مقرر' : 'Course registration'}>{courses.data.map((c) => <option key={c.slug} value={c.slug}>{c.title[lang]}</option>)}</optgroup>}
                    {!!products.data?.length && <optgroup label={ar ? 'المنتجات' : 'Products'}>{products.data.map((p) => <option key={p.slug} value={p.slug}>{p.title[lang]}</option>)}</optgroup>}
                    {!!events.data?.length && <optgroup label={ar ? 'الفعاليات' : 'Events'}>{events.data.filter((e) => e.status === 'upcoming').map((e) => <option key={e.slug} value={e.slug}>{e.title[lang]}</option>)}</optgroup>}
                  </select><ErrMsg k="topic" /></div>
              </div>
              <div><label htmlFor="f-message" className="block text-sm mb-2">{ar ? 'الرسالة' : 'Message'}<span className="text-bronze"> *</span></label>
                <textarea id="f-message" rows={5} value={v.message} onChange={set('message')} className={inputCls('message')} {...aria('message')} /><ErrMsg k="message" /></div>
              {/* Honeypot for bots — hidden from people and screen readers */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={v.website} onChange={set('website')} />
              <div>
                <label className="flex gap-3 items-start text-sm cursor-pointer">
                  <input id="f-consent" type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} className="mt-1 accent-bronze w-4 h-4" {...aria('consent')} />
                  {ar ? 'أوافق على استخدام بياناتي للرد على هذا الاستفسار فقط.' : 'I agree to my data being used only to respond to this inquiry.'}
                </label><ErrMsg k="consent" />
              </div>
              <Btn type="submit" className="w-full sm:w-auto" disabled={status === 'sending'}>{status === 'sending' ? t.sending : t.send}</Btn>
            </form>
          )}
        </div>
      </div>
    </Section></div>
  );
}
