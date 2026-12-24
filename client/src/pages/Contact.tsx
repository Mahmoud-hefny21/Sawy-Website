import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, useApi } from '../lib/api';
import { Link, useRouter } from '../lib/router';
import { useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { waLink } from '../lib/media';
import { aria, ErrMsg, Field, focusFirst, inputCls, isEmail, isPhone, sendError } from '../components/form';
import { Btn, Geo, Heading, Notice, Section } from '../components/ui';

const EMPTY = { name: '', email: '', phone: '', message: '', consent: false, website: '' };

export default function Contact() {
  const { lang, t, ar, tr } = useLang();
  const SITE = useSettings().settings.contact;
  const rows = ([
    [ar ? 'واتساب' : 'WhatsApp', SITE.whatsapp, SITE.whatsapp && waLink(SITE.whatsapp)],
    [ar ? 'الهاتف' : 'Phone', SITE.phone, SITE.phone && `tel:${SITE.phone.replace(/\s/g, '')}`],
    [ar ? 'البريد الإلكتروني' : 'Email', SITE.email, SITE.email && `mailto:${SITE.email}`],
    [ar ? 'الموقع' : 'Location', tr(SITE.location), null],
  ] as const).filter(([, v]) => v);
  const { loc } = useRouter();
  const initialTopic = loc.search.get('topic') ?? 'general';
  const [v, setV] = useState({ ...EMPTY, topic: initialTopic });
  const [err, setErr] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [serverError, setServerError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);

  const products = useApi(() => api.products());

  useEffect(() => { setV((x) => ({ ...x, topic: initialTopic })); }, [initialTopic]);

  const product = products.data?.find((p) => p.slug === initialTopic);

  const validate = () => {
    const e: Record<string, string> = {};
    if (v.name.trim().length < 2) e.name = t.required;
    if (!isEmail(v.email)) e.email = ar ? 'أدخل بريدًا إلكترونيًا صحيحًا' : 'Enter a valid email address';
    if (v.phone.trim() && !isPhone(v.phone)) e.phone = ar ? 'رقم الهاتف غير صالح' : 'Invalid phone number';
    if (v.message.trim().length < 10) e.message = ar ? 'الرسالة قصيرة جدًا (١٠ أحرف على الأقل)' : 'Message is too short (min 10 characters)';
    if (!v.consent) e.consent = t.required;
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setServerError(undefined);
    const e = validate();
    setErr(e);
    if (Object.keys(e).length) return focusFirst(formRef.current, Object.keys(e));
    setStatus('sending');
    try {
      await api.createInquiry({ ...v, phone: v.phone.trim() || undefined, locale: lang });
      setStatus('sent');
    } catch (x) {
      setStatus('idle');
      const a = x as ApiError;
      if (a.code === 'validation') {
        const fe = Object.fromEntries(a.fields.map((f) => [f, ar ? 'قيمة غير صالحة' : 'Invalid value']));
        setErr(fe); focusFirst(formRef.current, a.fields);
      } else setServerError(sendError(a, ar));
    }
  };

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  return (
    <div className="fade"><Section>
      <div className="grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <Heading as="h1" ar="تواصل" en="Contact" />
          <p className="-mt-2 leading-relaxed text-charcoal/80">{ar ? 'للاستفسارات العامة وطلب الكتب والتعاون البحثي.' : 'For general questions, book orders and research collaboration.'}</p>
          <p className="mt-3"><Link to="/book" className="text-bronzedk border-b border-bronze/50 py-1">{ar ? 'لحجز كورس أو استشارة، انتقل إلى صفحة الحجز' : 'To book a course or a consultation, use the booking page'}</Link></p>
          <dl className="mt-8 border-t border-sand">
            {rows.map(([label, value, href]) => (
              <div key={label} className="flex justify-between gap-4 py-4 border-b border-sand"><dt className="text-sage">{label}</dt>
                <dd>{href ? <a dir="ltr" href={href} className="hover:text-bronzedk">{value}</a> : value}</dd></div>
            ))}
          </dl>
          {SITE.whatsapp && <a href={waLink(SITE.whatsapp)} target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center justify-center min-h-12 px-6 border border-charcoal/40 text-sm hover:border-bronze hover:text-bronzedk transition-colors">{t.whatsapp}</a>}
        </div>

        <div className="lg:col-span-7">
          {status === 'sent' ? (
            <div className="border border-bronze p-6 sm:p-10 fade" role="status">
              <Geo className="w-16 text-bronze" />
              <h2 className="h-display text-3xl mt-6">{ar ? 'تم استلام رسالتك' : 'Your message has been received'}</h2>
              <p className="mt-4 leading-relaxed">{ar ? 'سنرد عليك على البريد الإلكتروني الذي أدخلته.' : 'We will reply to the email address you entered.'}</p>
              <Btn className="mt-8" variant="outline" onClick={() => { setStatus('idle'); setV({ ...EMPTY, topic: 'general' }); setErr({}); }}>{ar ? 'رسالة جديدة' : 'New message'}</Btn>
            </div>
          ) : (
            <form ref={formRef} noValidate onSubmit={submit} className="space-y-6 border border-sand/80 p-5 sm:p-8 md:p-10 bg-ivory">
              {serverError && <div role="alert"><Notice tone="bronze">{serverError}</Notice></div>}
              {!!products.data?.length && (
                <Field id="topic" label={ar ? 'الموضوع' : 'Topic'} error={err.topic}>
                  <select {...aria('topic', err.topic)} value={v.topic} onChange={set('topic')} className={inputCls(err.topic)}>
                    <option value="general">{ar ? 'استفسار عام' : 'General inquiry'}</option>
                    {!product && v.topic !== 'general' && <option value={v.topic}>{v.topic}</option>}
                    <optgroup label={ar ? 'طلب كتاب' : 'Order a book'}>{products.data.map((p) => <option key={p.slug} value={p.slug}>{tr(p.title)}</option>)}</optgroup>
                  </select>
                </Field>
              )}
              <Field id="name" label={ar ? 'الاسم الكامل' : 'Full name'} required error={err.name}>
                <input {...aria('name', err.name)} autoComplete="name" value={v.name} onChange={set('name')} className={inputCls(err.name)} />
              </Field>
              <div className="grid sm:grid-cols-2 gap-6">
                <Field id="email" label={ar ? 'البريد الإلكتروني' : 'Email'} required error={err.email}>
                  <input {...aria('email', err.email)} type="email" dir="ltr" autoComplete="email" value={v.email} onChange={set('email')} className={inputCls(err.email)} style={{ textAlign: ar ? 'right' : 'left' }} />
                </Field>
                <Field id="phone" label={ar ? 'الهاتف (اختياري)' : 'Phone (optional)'} error={err.phone}>
                  <input {...aria('phone', err.phone)} type="tel" dir="ltr" autoComplete="tel" value={v.phone} onChange={set('phone')} className={inputCls(err.phone)} style={{ textAlign: ar ? 'right' : 'left' }} />
                </Field>
              </div>
              <Field id="message" label={ar ? 'الرسالة' : 'Message'} required error={err.message}>
                <textarea {...aria('message', err.message)} rows={5} value={v.message} onChange={set('message')} className={inputCls(err.message)} />
              </Field>
              {/* Honeypot for bots — hidden from people and screen readers */}
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={v.website} onChange={set('website')} />
              <div>
                <label className="flex gap-3 items-start text-sm cursor-pointer">
                  <input {...aria('consent', err.consent)} type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} className="mt-1 accent-bronze w-4 h-4" />
                  {ar ? 'أوافق على استخدام بياناتي للرد على هذا الاستفسار فقط.' : 'I agree to my data being used only to respond to this inquiry.'}
                </label><ErrMsg id="consent" error={err.consent} />
              </div>
              <Btn type="submit" className="w-full sm:w-auto" disabled={status === 'sending'}>{status === 'sending' ? t.sending : t.send}</Btn>
            </form>
          )}
        </div>
      </div>
    </Section></div>
  );
}
