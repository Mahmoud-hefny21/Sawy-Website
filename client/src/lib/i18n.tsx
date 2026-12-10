import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { I18n, Lang } from './types';

export const NAV: Array<[path: string, ar: string, en: string]> = [
  ['/', 'الرئيسية', 'Home'],
  ['/about', 'عن د. محمد الصاوي', 'About & CV'],
  ['/academic', 'الأكاديمية والبحث', 'Academic & Research'],
  ['/academy', 'الأكاديمية والمقررات', 'Academy & Courses'],
  ['/events', 'الفعاليات والندوات', 'Events & Seminars'],
  ['/shop', 'المنتجات والمتجر', 'Products & Shop'],
  ['/consultations', 'الاستشارات', 'Consultations'],
  ['/contact', 'تواصل', 'Contact'],
];

const STRINGS = {
  ar: { name: 'محمد الصاوي', tag: 'العمارة · البحث · التصميم الواعي · التعليم', explore: 'استكشف المقررات', book: 'احجز استشارة',
    soon: 'يُعلن قريبًا', comingSoon: 'قريبًا', image: 'صورة', price: 'السعر', hours: 'ساعة تدريسية', semester: 'الفصل',
    register: 'التسجيل في المقرر', back: 'رجوع', lang: 'English', langShort: 'EN', pending: 'قيد التأكيد',
    all: 'الكل', upcoming: 'القادمة', past: 'السابقة', overview: 'نظرة عامة', syllabus: 'المنهج', duration: 'المدة', send: 'إرسال', sending: 'جارٍ الإرسال…',
    required: 'هذا الحقل مطلوب', loading: 'جارٍ التحميل…', loadError: 'تعذّر تحميل المحتوى. تأكد من تشغيل الخادم.', retry: 'إعادة المحاولة',
    empty: 'لا يوجد محتوى بعد', physical: 'مادي', digital: 'رقمي' },
  en: { name: 'Mohamed Elsawy', tag: 'Architecture · Research · Conscious Design · Education', explore: 'Explore Courses', book: 'Book Consultation',
    soon: 'To be announced', comingSoon: 'Coming soon', image: 'Image', price: 'Price', hours: 'instructional hours', semester: 'Semester',
    register: 'Register for course', back: 'Back', lang: 'العربية', langShort: 'ع', pending: 'Pending confirmation',
    all: 'All', upcoming: 'Upcoming', past: 'Past', overview: 'Overview', syllabus: 'Syllabus', duration: 'Duration', send: 'Send', sending: 'Sending…',
    required: 'This field is required', loading: 'Loading…', loadError: 'Could not load content. Make sure the API server is running.', retry: 'Try again',
    empty: 'No content yet', physical: 'Physical', digital: 'Digital' },
};
export type Strings = typeof STRINGS.ar;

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
export const toArDigits = (v: string | number) => String(v).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
export const num = (v: string | number, lang: Lang) => (lang === 'ar' ? toArDigits(v) : String(v));
export const pad = (n: number, lang: Lang) => num(String(n).padStart(2, '0'), lang);

/** Price display: "٧٥٠ دولار" in Arabic, "$750" in English. */
export const money = (usd: number, lang: Lang) => (lang === 'ar' ? `${toArDigits(usd)} دولار` : `$${usd.toLocaleString('en-US')}`);
