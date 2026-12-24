import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, ApiError, useApi } from '../lib/api';
import { useRouter } from '../lib/router';
import { money, num, useLang } from '../lib/i18n';
import { useSettings } from '../lib/settings';
import { waLink } from '../lib/media';
import type { Attendance, DayPart, I18n } from '../lib/types';
import { Async, Btn, Heading, Notice, Section } from '../components/ui';
import { Steps } from '../components/cards';
import { aria, ErrMsg, Field, focusFirst, inputCls, isEmail, isPhone, sendError } from '../components/form';

type Kind = 'course' | 'consultation' | 'event';
interface Option { kind: Kind; slug: string; title: I18n; group?: string; facts: string[] }
const EMPTY = { name: '', email: '', phone: '', message: '', attendance: 'in-person' as Attendance, preferredDate: '', preferredTime: '' as DayPart | '', consent: false, website: '' };

const day = (addDays: number) => new Date(Date.now() + addDays * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Cairo' });

export default function Book() {
  const { lang, t, ar, tr } = useLang();
  const { academy, contact, diploma } = useSettings().settings;
  const { loc } = useRouter();
  const wanted = loc.search.get('for') ?? '';
  const [kind, setKind] = useState<Kind | null>(null);
  const [slug, setSlug] = useState(wanted);
  const [v, setV] = useState(EMPTY);
  const [err, setErr] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ id: string; title: string }>();
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const options = useApi<Option[]>(async () => {
    const [courses, consults, events] = await Promise.all([api.courses(), api.consultations(), api.events()]);
    return [
      ...courses.map((c) => ({
        kind: 'course' as const, slug: c.slug, title: c.title,
        group: c.program === 'wisdom-code' ? tr(diploma.title) : ar ? 'الكورسات' : 'Courses',
        facts: [c.hours != null ? `${num(c.hours, lang)} ${t.hours}` : '', c.priceUsd != null ? money(c.priceUsd, lang) : t.onRequest, tr(c.schedule)],
      })),
      ...consults.map((c) => ({ kind: 'consultation' as const, slug: c.slug, title: c.title, facts: [tr(c.fees)] })),
      ...events.filter((e) => e.status === 'upcoming').map((e) => ({ kind: 'event' as const, slug: e.slug, title: e.title, facts: [tr(e.venue), e.feeUsd != null ? money(e.feeUsd, lang) : ''] })),
    ];
  }, [lang]);

  useEffect(() => { setSlug(wanted); setKind(null); }, [wanted]);
  useEffect(() => { if (done) { scrollTo({ top: 0, behavior: 'instant' }); doneRef.current?.focus({ preventScroll: true }); } }, [done]);

  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV({ ...v, [k]: e.target.value });

  const submit = async (ev: FormEvent, picked: Option | undefined) => {
    ev.preventDefault();
    setServerError(undefined);
    const e: Record<string, string> = {};
    if (!picked) e.topic = ar ? 'اختر ما تريد حجزه' : 'Choose what you want to book';
    if (v.name.trim().length < 2) e.name = t.required;
    if (!isPhone(v.phone)) e.phone = ar ? 'أدخل رقم هاتف صحيحًا لنؤكد الحجز عليه' : 'Enter a valid phone number so we can confirm';
    if (!isEmail(v.email)) e.email = ar ? 'أدخل بريدًا إلكترونيًا صحيحًا' : 'Enter a valid email address';
    if (v.preferredDate && (v.preferredDate < day(0) || v.preferredDate > day(365))) e.preferredDate = ar ? 'اختر يومًا خلال السنة القادمة' : 'Choose a day within the next year';
    if (!v.consent) e.consent = t.required;
    setErr(e);
    if (Object.keys(e).length || !picked) return focusFirst(formRef.current, Object.keys(e));
    setSending(true);
    try {
      const own = picked.kind === 'consultation'; // courses and events have their own dates
      const { id } = await api.createBooking({
        ...v, topic: picked.slug, locale: lang,
        preferredDate: (own && v.preferredDate) || null, preferredTime: (own && v.preferredTime) || null,
      });
      setDone({ id, title: tr(picked.title) });
    } catch (x) {
      const a = x as ApiError;
      if (a.code === 'validation' && a.fields.length) {
        setErr(Object.fromEntries(a.fields.map((f) => [f, ar ? 'قيمة غير صالحة' : 'Invalid value'])));
        focusFirst(formRef.current, a.fields);
      } else setServerError(sendError(a, ar));
    } finally { setSending(false); }
  };

  const choice = (on: boolean) => `min-h-12 px-4 flex items-center justify-center text-center border cursor-pointer transition-colors has-focus-visible:outline-2 has-focus-visible:outline-bronze ${on ? 'bg-charcoal text-ivory border-charcoal' : 'border-charcoal/30 hover:border-bronze'}`;

  if (done) {
    const text = ar ? `طلب حجز رقم ${done.id}: ${done.title}` : `Booking request ${done.id}: ${done.title}`;
    return (
      <Section>
        <div ref={doneRef} tabIndex={-1} role="status" className="max-w-2xl border border-bronze p-6 sm:p-10 outline-none fade">
          <h1 className="h-display text-3xl sm:text-4xl">{ar ? 'وصلنا طلب الحجز' : 'We have your booking request'}</h1>
          <p className="mt-6 text-sage">{ar ? 'رقم الحجز' : 'Booking number'}</p>
          <p className="h-display text-5xl text-bronzedk tabular-nums">{num(done.id, lang)}</p>
          <p className="mt-4 text-lg">{done.title}</p>
          <p className="mt-4 leading-relaxed text-charcoal/80">{ar ? 'الحجز غير مؤكد بعد. سنتواصل معك على رقم هاتفك لتأكيد الموعد وخطوات الدفع.' : 'Your place is not confirmed yet. We will contact you on your phone number to confirm the date and payment.'}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            {contact.whatsapp && <a href={waLink(contact.whatsapp, text)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center min-h-12 px-6 bg-charcoal text-ivory text-sm hover:bg-bronzedk transition-colors">{ar ? 'تابع الحجز على واتساب' : 'Follow up on WhatsApp'}</a>}
            <Btn variant="outline" onClick={() => { setDone(undefined); setSlug(''); setV((x) => ({ ...x, message: '', preferredDate: '', preferredTime: '' })); }}>{ar ? 'حجز آخر' : 'Book something else'}</Btn>
          </div>
        </div>
      </Section>
    );
  }

  return (
    <div className="fade"><Section>
      <Heading as="h1" ar="الحجز والتسجيل" en="Booking & Registration" />
      <div className="grid lg:grid-cols-12 gap-10 lg:gap-14">
        <aside className="lg:col-span-4 lg:order-2">
          <p className="leading-relaxed text-charcoal/80">{tr(academy.bookingIntro)}</p>
          <div className="mt-8 hidden lg:block"><Steps stacked /></div>
        </aside>
        <div className="lg:col-span-8">
          <Async state={options} skeleton={3}>{(all) => {
            const found = all.find((o) => o.slug === slug);
            const active = kind ?? found?.kind ?? 'course';
            const list = all.filter((o) => o.kind === active);
            const picked = found?.kind === active ? found : undefined;
            const kinds = ([['course', 'كورس', 'Course'], ['consultation', 'استشارة', 'Consultation'], ['event', 'فعالية', 'Event']] as const).filter(([k]) => all.some((o) => o.kind === k));
            const groups = [...new Set(list.map((o) => o.group))];
            return (
              <form ref={formRef} noValidate onSubmit={(e) => submit(e, picked)} className="space-y-7 border border-sand/80 p-5 sm:p-8 md:p-10">
                {serverError && <div role="alert"><Notice tone="bronze">{serverError}</Notice></div>}
                <fieldset>
                  <legend className="text-sm mb-2">{ar ? 'ماذا تريد أن تحجز؟' : 'What would you like to book?'}</legend>
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${kinds.length}, minmax(0, 1fr))` }}>
                    {kinds.map(([k, a, e]) => (
                      <label key={k} className={choice(active === k)}><input type="radio" name="kind" className="sr-only" checked={active === k} onChange={() => { setKind(k); setSlug(''); }} />{ar ? a : e}</label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <Field id="topic" required error={err.topic} label={active === 'course' ? (ar ? 'الكورس' : 'Course') : active === 'consultation' ? (ar ? 'نوع الاستشارة' : 'Type of consultation') : (ar ? 'الفعالية' : 'Event')}>
                    <select {...aria('topic', err.topic)} value={picked?.slug ?? ''} onChange={(e) => setSlug(e.target.value)} className={inputCls(err.topic)}>
                      <option value="">{ar ? 'اختر من القائمة' : 'Choose from the list'}</option>
                      {groups.map((g) => {
                        const opts = list.filter((o) => o.group === g).map((o) => <option key={o.slug} value={o.slug}>{tr(o.title)}</option>);
                        return g ? <optgroup key={g} label={g}>{opts}</optgroup> : opts;
                      })}
                    </select>
                  </Field>
                  {picked && picked.facts.some(Boolean) && <p className="mt-2 text-sm text-bronzedk">{picked.facts.filter(Boolean).join(ar ? '، ' : ', ')}</p>}
                </div>

                <fieldset>
                  <legend className="text-sm mb-2">{ar ? 'طريقة الحضور' : 'How will you attend?'}</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {([['in-person', 'حضوريًا', 'In person'], ['online', 'أونلاين', 'Online']] as const).map(([k, a, e]) => (
                      <label key={k} className={choice(v.attendance === k)}><input type="radio" name="attendance" className="sr-only" checked={v.attendance === k} onChange={() => setV({ ...v, attendance: k })} />{ar ? a : e}</label>
                    ))}
                  </div>
                </fieldset>

                {active === 'consultation' && (
                  <div className="grid sm:grid-cols-2 gap-6">
                    <Field id="preferredDate" label={ar ? 'اليوم المفضل (اختياري)' : 'Preferred day (optional)'} error={err.preferredDate}>
                      <input {...aria('preferredDate', err.preferredDate)} type="date" min={day(0)} max={day(365)} value={v.preferredDate} onChange={set('preferredDate')} className={`${inputCls(err.preferredDate)} min-h-12`} />
                    </Field>
                    <Field id="preferredTime" label={ar ? 'الوقت المفضل (اختياري)' : 'Preferred time (optional)'}>
                      <select {...aria('preferredTime')} value={v.preferredTime} onChange={set('preferredTime')} className={`${inputCls()} min-h-12`}>
                        <option value="">{ar ? 'أي وقت' : 'Any time'}</option>
                        <option value="morning">{ar ? 'صباحًا' : 'Morning'}</option>
                        <option value="afternoon">{ar ? 'بعد الظهر' : 'Afternoon'}</option>
                        <option value="evening">{ar ? 'مساءً' : 'Evening'}</option>
                      </select>
                    </Field>
                  </div>
                )}

                <Field id="name" label={ar ? 'الاسم الكامل' : 'Full name'} required error={err.name}>
                  <input {...aria('name', err.name)} autoComplete="name" value={v.name} onChange={set('name')} className={inputCls(err.name)} />
                </Field>
                <div className="grid sm:grid-cols-2 gap-6">
                  <Field id="phone" label={ar ? 'الهاتف أو واتساب' : 'Phone or WhatsApp'} required error={err.phone}>
                    <input {...aria('phone', err.phone)} type="tel" dir="ltr" autoComplete="tel" value={v.phone} onChange={set('phone')} className={inputCls(err.phone)} style={{ textAlign: ar ? 'right' : 'left' }} />
                  </Field>
                  <Field id="email" label={ar ? 'البريد الإلكتروني' : 'Email'} required error={err.email}>
                    <input {...aria('email', err.email)} type="email" dir="ltr" autoComplete="email" value={v.email} onChange={set('email')} className={inputCls(err.email)} style={{ textAlign: ar ? 'right' : 'left' }} />
                  </Field>
                </div>
                <Field id="message" label={ar ? 'ملاحظات (اختياري)' : 'Notes (optional)'}>
                  <textarea {...aria('message')} rows={3} maxLength={5000} value={v.message} onChange={set('message')} className={inputCls()} />
                </Field>
                {/* Honeypot for bots: hidden from people and screen readers */}
                <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={v.website} onChange={set('website')} />
                <div>
                  <label className="flex gap-3 items-start text-sm cursor-pointer">
                    <input {...aria('consent', err.consent)} type="checkbox" checked={v.consent} onChange={(e) => setV({ ...v, consent: e.target.checked })} className="mt-1 accent-bronze w-4 h-4" />
                    {ar ? 'أوافق على استخدام بياناتي لإتمام هذا الحجز فقط.' : 'I agree to my data being used only to handle this booking.'}
                  </label>
                  <ErrMsg id="consent" error={err.consent} />
                </div>
                <Btn type="submit" className="w-full sm:w-auto" disabled={sending}>{sending ? t.sending : ar ? 'أرسل طلب الحجز' : 'Send booking request'}</Btn>
              </form>
            );
          }}</Async>
        </div>
      </div>
    </Section></div>
  );
}
