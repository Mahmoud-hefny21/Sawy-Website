// Initial content. Only facts given in the project brief are filled in;
// everything else is NULL so the site shows "pending confirmation".
type I18n = { ar: string; en: string };
type I18nList = { ar: string[]; en: string[] };

const SEMESTERS: Array<{ n: number; courses: Array<[string, string, string]> }> = [
  { n: 1, courses: [
    ['consciousness-awareness', 'الوعي والإدراك', 'Consciousness & Awareness'],
    ['letters-numbers', 'الحروف والأعداد', 'Letters & Numbers'],
    ['temperaments-humours', 'الأمزجة والأخلاط', 'Temperaments & Humours'],
    ['sacred-geometry-drawing', 'رسم الهندسة المقدسة', 'Sacred Geometry Drawing'],
  ]},
  { n: 2, courses: [
    ['spiritual-education-methods', 'مناهج التربية الروحية', 'Spiritual Education Methods'],
    ['radiesthesia-1', 'الراديستيزيا — المستوى الأول', 'Radiesthesia Level I'],
    ['islamic-patterns', 'الأنماط الإسلامية', 'Islamic Patterns'],
    ['harmonics-resonance', 'التوافقيات والرنين', 'Harmonics & Resonance'],
  ]},
  { n: 3, courses: [
    ['ascension-of-the-soul', 'معراج الروح', 'Ascension of the Soul'],
    ['radiesthesia-2', 'الراديستيزيا — المستوى الثاني', 'Radiesthesia Level II'],
    ['earth-energies', 'طاقات الأرض', 'Earth Energies'],
    ['design-principles', 'مبادئ التصميم', 'Design Principles'],
  ]},
  { n: 4, courses: [
    ['healing-body-mind-spirit', 'الشفاء (الجسد والعقل والروح)', 'Healing (Body, Mind & Spirit)'],
    ['energetic-communication-systems', 'أنظمة التواصل الطاقي', 'Energetic Communication Systems'],
    ['critical-thinking', 'التفكير النقدي وحل المشكلات', 'Critical Thinking & Problem Solving'],
    ['design-studio-1', 'استوديو التصميم ١', 'Design Studio I'],
  ]},
];

export interface CourseSeed {
  slug: string; program: 'wisdom-code' | 'biogeometry'; semester: number | null; code: string | null;
  level: I18n | null; title: I18n; price_usd: number | null; hours: number | null; non_medical: boolean; sort: number;
}

export const courses: CourseSeed[] = [
  { slug: 'biogeometry-foundation', program: 'biogeometry', semester: null, code: null,
    level: { ar: 'تأسيسي', en: 'Foundation' }, title: { ar: 'البايوجيومتري — المستوى التأسيسي', en: 'BioGeometry Foundation' },
    price_usd: null, hours: null, non_medical: false, sort: 1 },
  { slug: 'biogeometry-advanced', program: 'biogeometry', semester: null, code: null,
    level: { ar: 'متقدم', en: 'Advanced' }, title: { ar: 'البايوجيومتري — المستوى المتقدم', en: 'BioGeometry Advanced' },
    price_usd: null, hours: null, non_medical: false, sort: 2 },
  ...SEMESTERS.flatMap((s) => s.courses.map(([slug, ar, en], i): CourseSeed => ({
    slug, program: 'wisdom-code', semester: s.n, code: `WC ${s.n}0${i + 1}`, level: null,
    title: { ar, en }, price_usd: 750, hours: 30, non_medical: slug === 'healing-body-mind-spirit', sort: s.n * 10 + i,
  }))),
];

export interface ConsultSeed {
  slug: string; basis: 'evidence' | 'traditional' | 'philosophical';
  title: I18n; intro: I18n; points: I18nList; areas: I18nList; outcomes: I18nList; note: I18n; sort: number;
}

export const consultations: ConsultSeed[] = [
  { slug: 'architectural', basis: 'evidence', sort: 1,
    title: { ar: 'الاستشارات المعمارية والهندسية', en: 'Architectural & Engineering Consultations' },
    intro: { ar: 'استشارات مهنية في التصميم المعماري وتطوير المشروعات، مبنية على الأسس الهندسية والمعايير المهنية المعتمدة.', en: 'Professional consultancy in architectural design and project development, grounded in engineering principles and recognised professional standards.' },
    points: { ar: ['مراجعة وتطوير الفكرة التصميمية', 'التخطيط الفراغي والوظيفي', 'تحليل الموقع والتوجيه والإضاءة الطبيعية', 'مراجعة المخططات والتنسيق بين التخصصات'], en: ['Design concept review and development', 'Spatial and functional planning', 'Site analysis, orientation and daylighting', 'Drawing review and cross-discipline coordination'] },
    areas: { ar: ['المساكن', 'المكاتب', 'المباني التجارية', 'المشروعات المعمارية القائمة والمقترحة'], en: ['Homes', 'Offices', 'Commercial buildings', 'Existing and proposed projects'] },
    outcomes: { ar: ['وضوح في القرار التصميمي', 'كفاءة أعلى في استخدام الفراغ', 'توصيات قابلة للتنفيذ'], en: ['Clearer design decisions', 'More efficient use of space', 'Actionable recommendations'] },
    note: { ar: 'تعتمد هذه الخدمة على مناهج معمارية وهندسية قائمة على الأدلة.', en: 'This service relies on evidence-based architectural and engineering methods.' } },
  { slug: 'spatial-energy', basis: 'traditional', sort: 2,
    title: { ar: 'استشارات طاقة المكان والتناغم الهندسي', en: 'Spatial Energy & Geometric Harmony Consultations' },
    intro: { ar: 'خدمة شاملة واحدة تقرأ المكان من خلال عدة مدارس تقليدية وفلسفية، وتقترح تعديلات على التصميم والتنظيم الفراغي وفق المنهج المختار.', en: 'One comprehensive service that reads a space through several traditional and philosophical schools, and proposes design and spatial-organisation modifications according to the selected methodology.' },
    points: { ar: ['البايوجيومتري', 'الفنغ شوي', 'الفاستو شاسترا', 'الهندسة المقدسة', 'طاقات الأرض', 'التوجيه الفراغي والعلاقات الهندسية والنِّسَب', 'الضوء واللون والشكل وعلاقتها بالفراغ', 'تعديلات التصميم والتنظيم الفراغي وفق المنهج المختار'], en: ['BioGeometry', 'Feng Shui', 'Vastu Shastra', 'Sacred Geometry', 'Earth Energies', 'Spatial orientation, geometric relationships and proportions', 'Light, colour, form and their relationships with space', 'Design and spatial-organisation modifications per selected methodology'] },
    areas: { ar: ['المساكن', 'المكاتب', 'المباني التجارية', 'المشروعات المعمارية — القائمة والمقترحة'], en: ['Homes', 'Offices', 'Commercial buildings', 'Architectural projects — existing and proposed'] },
    outcomes: { ar: ['قراءة متكاملة للمكان وفق المنهج المختار', 'مقترحات تعديل تصميمية واضحة', 'تقرير مكتوب (يُحدَّد نطاقه لاحقًا)'], en: ['An integrated reading of the space per the selected method', 'Clear design modification proposals', 'Written report (scope to be defined)'] },
    note: { ar: 'تستند هذه المدارس إلى أطر تقليدية وفلسفية، وكثير من ادعاءاتها الطاقية لم يُتحقَّق منه علميًا. تُقدَّم بوصفها منظورًا تصميميًا ثقافيًا، ولا تُغني عن الاشتراطات الهندسية والإنشائية.', en: 'These schools draw on traditional and philosophical frameworks; many of their energy claims are not scientifically verified. They are offered as a cultural design perspective and do not replace engineering or structural requirements.' } },
  { slug: 'personal-energy', basis: 'philosophical', sort: 3,
    title: { ar: 'استشارات الطاقة الشخصية والنور الداخلي', en: 'Personal Energy & Inner Light Consultations' },
    intro: { ar: 'جلسات حوارية تركز على الوعي الذاتي والتوازن، عبر مقاربات فلسفية وروحية.', en: 'Reflective sessions focused on self-awareness and balance, through philosophical and spiritual approaches.' },
    points: { ar: ['تنمية الوعي الذاتي', 'التوازن في نمط الحياة', 'مقاربات فلسفية وروحية للتأمل'], en: ['Developing self-awareness', 'Balance in daily life', 'Philosophical and spiritual approaches to reflection'] },
    areas: { ar: ['جلسات فردية', 'حضوريًا أو عن بُعد (يُؤكَّد لاحقًا)'], en: ['Individual sessions', 'In person or online (to be confirmed)'] },
    outcomes: { ar: ['مساحة للتأمل والوضوح الشخصي', 'أدوات للتفكر اليومي'], en: ['Space for reflection and personal clarity', 'Tools for daily contemplation'] },
    note: { ar: 'هذه الخدمة ليست علاجًا طبيًا أو نفسيًا ولا تحل محل استشارة مختص مرخَّص.', en: 'This service is not medical or psychological treatment and does not replace a licensed professional.' } },
];

// No events are invented: add real ones in the database (events table) when they are confirmed.
export const events: Array<{ slug: string; status: 'upcoming' | 'past'; sort: number; kind: { ar: string; en: string }; title: { ar: string; en: string } }> = [];

/** Placeholder rows from earlier versions that the seed removes. */
export const removedEventSlugs = ['lecture-past-1', 'seminar-upcoming-1', 'workshop-upcoming-2'];

// Course-related products, listed as "coming soon" until a price is set in the database.
export const products = [
  { slug: 'drawing-toolkit', type: 'physical', related: 'sacred-geometry-drawing', sort: 1, title: { ar: 'أدوات الرسم الهندسي', en: 'Geometric Drawing Toolkit' } },
  { slug: 'course-workbook', type: 'digital', related: 'letters-numbers', sort: 2, title: { ar: 'كراسة مقرر الحروف والأعداد', en: 'Letters & Numbers Workbook' } },
  { slug: 'pendulum', type: 'physical', related: 'radiesthesia-1', sort: 3, title: { ar: 'أداة مقرر الراديستيزيا', en: 'Radiesthesia Course Tool' } },
  { slug: 'pattern-templates', type: 'digital', related: 'islamic-patterns', sort: 4, title: { ar: 'قوالب الأنماط الإسلامية', en: 'Islamic Pattern Templates' } },
] as const;

// Default site settings — all editable from the dashboard (Profile & Settings).
export const defaultSettings = {
  profile: {
    heroIntro: {
      ar: 'مساحة تلتقي فيها العمارة بالبحث العلمي والتأمل الفلسفي — عبر التدريس الجامعي، والمقررات التعليمية، والاستشارات المعمارية والمكانية.',
      en: 'Where architecture meets scientific research and philosophical reflection — through university teaching, educational programmes, and architectural and spatial consultancy.',
    },
    aboutIntro: {
      ar: 'معماري وباحث ومعلّم، يعمل عند تقاطع العمارة والبحث العلمي والتصميم الواعي والتعليم.',
      en: 'Architect, researcher and educator working where architecture, scientific research, conscious design and education meet.',
    },
    portraitUrl: null, cvUrl: null,
  },
  about: { biography: null, qualifications: [], appointments: [], experience: [], specializations: [] },
  contact: { email: null, phone: null, whatsapp: null, location: null, social: [] },
};
