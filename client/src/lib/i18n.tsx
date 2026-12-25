import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { I18n, Lang } from './types';

export const NAV: Array<[path: string, ar: string, en: string]> = [
  ['/', 'الرئيسية', 'Home'],
  ['/academy', 'البرامج', 'Programmes'],
  ['/consultations', 'الاستشارات', 'Consultations'],
  ['/events', 'الفعاليات', 'Events'],
  ['/shop', 'الكتب', 'Books'],
  ['/about', 'د. الصاوي', 'Dr Elsawy'],
  ['/contact', 'تواصل', 'Contact'],
];

/** Dr Elsawy's own pages: one menu entry, then these links on each of them. */
export const DR_NAV: typeof NAV = [
  ['/about', 'السيرة', 'Profile'],
  ['/academic', 'الأبحاث', 'Research'],
  ['/architecture', 'العمارة', 'Architecture'],
];

const STRINGS = {
  ar: { name: 'د. محمد الصاوي', explore: 'استكشف البرامج', book: 'احجز استشارة', enrol: 'احجز مكانك', onRequest: 'السعر عند الطلب',
    price: 'السعر', hours: 'ساعة تدريسية', semester: 'الفصل', register: 'سجّل في المقرر', lang: 'English', langShort: 'EN',
    all: 'الكل', upcoming: 'القادمة', past: 'السابقة', duration: 'المدة', send: 'إرسال', sending: 'جارٍ الإرسال…', whatsapp: 'اسأل على واتساب',
    required: 'هذا الحقل مطلوب', loading: 'جارٍ التحميل…', loadError: 'تعذّر تحميل المحتوى. تحقق من الاتصال ثم أعد المحاولة.', retry: 'إعادة المحاولة',
    empty: 'لا يوجد محتوى هنا الآن.', physical: 'مطبوع', digital: 'رقمي' },
  en: { name: 'Dr Mohamed Elsawy', explore: 'See programmes', book: 'Book a consultation', enrol: 'Book your place', onRequest: 'Price on request',
    price: 'Price', hours: 'teaching hours', semester: 'Semester', register: 'Register for this course', lang: 'العربية', langShort: 'ع',
    all: 'All', upcoming: 'Upcoming', past: 'Past', duration: 'Duration', send: 'Send', sending: 'Sending…', whatsapp: 'Ask on WhatsApp',
    required: 'This field is required', loading: 'Loading…', loadError: 'Could not load this content. Check your connection and try again.', retry: 'Try again',
    empty: 'Nothing here right now.', physical: 'Print', digital: 'Digital' },
};
type Strings = typeof STRINGS.ar;

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: Strings; tr: (o: I18n | null | undefined) => string; ar: boolean };
const LangCtx = createContext<Ctx>(null!);

const stored = (): Lang => { try { return localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch { return 'ar'; } };

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(stored);
  const setLang = (l: Lang) => { setLangState(l); try { localStorage.setItem('lang', l); } catch { /* storage unavailable */ } };
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);
  const tr = (o: I18n | null | undefined) => (o ? o[lang] : '');
  return <LangCtx.Provider value={{ lang, setLang, t: STRINGS[lang], tr, ar: lang === 'ar' }}>{children}</LangCtx.Provider>;
}

export const useLang = () => useContext(LangCtx);

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toArDigits = (v: string | number) => String(v).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
export const num = (v: string | number, lang: Lang) => (lang === 'ar' ? toArDigits(v) : String(v));

/** Price display: "٧٥٠ دولار" in Arabic, "$750" in English. */
export const money = (usd: number, lang: Lang) => (lang === 'ar' ? `${toArDigits(usd)} دولار` : `$${usd.toLocaleString('en-US')}`);
