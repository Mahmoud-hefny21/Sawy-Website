// Shapes returned by the Express API (server/src/routes/content.ts)
export type Lang = 'ar' | 'en';
export type I18n = { ar: string; en: string };
export type I18nList = { ar: string[]; en: string[] };

export interface Course {
  slug: string;
  program: 'wisdom-code' | 'biogeometry' | 'noor-maknoon';
  semester: number | null;
  code: string | null;
  level: I18n | null;
  title: I18n;
  overview: I18n | null;
  syllabus: I18n[];
  schedule: I18n | null;
  format: I18n | null;
  imageUrl: string | null;
  fileUrl: string | null;
  priceUsd: number | null;
  hours: number | null;
  nonMedical: boolean;
}

export type Basis = 'evidence' | 'traditional' | 'philosophical';
export interface Consultation {
  slug: string; basis: Basis; title: I18n; intro: I18n;
  points: I18nList; areas: I18nList; outcomes: I18nList; note: I18n; fees: I18n | null;
}

export interface EventItem {
  slug: string; status: 'upcoming' | 'past'; kind: I18n; title: I18n; summary: I18n | null;
  startsAt: string | null; endsAt: string | null; venue: I18n | null; feeUsd: number | null; imageUrl: string | null;
}

export interface Product {
  slug: string; type: 'physical' | 'digital'; title: I18n; description: I18n | null; contents: I18n[];
  priceUsd: number | null; imageUrl: string | null; fileUrl: string | null; relatedCourse: { slug: string; title: I18n } | null;
}

export type ResearchType = 'teaching' | 'supervision' | 'publication' | 'experiment' | 'collaboration';
export interface ResearchItem {
  id: number; type: ResearchType; status: 'completed' | 'ongoing' | null;
  title: I18n; col2: I18n | null; col3: I18n | null; url: string | null;
  authors: I18n | null; summary: I18n | null;
}

export type Album = 'architecture' | 'courses' | 'noor-maknoon';
export interface GalleryItem { id: number; album: Album; imageUrl: string; videoUrl: string | null; caption: I18n | null }

export interface InquiryInput {
  name: string; email: string; phone?: string; topic: string; message: string;
  consent: boolean; locale: Lang; website?: string;
}

export type Attendance = 'in-person' | 'online';
export type DayPart = 'morning' | 'afternoon' | 'evening';
export interface BookingInput extends Omit<InquiryInput, 'phone'> {
  phone: string; attendance: Attendance; preferredDate: string | null; preferredTime: DayPart | null;
}

// Site settings (editable in the dashboard → Profile & Settings)
export interface AboutItem { year: string; ar: string; en: string }
export interface Settings {
  profile: { tagline: I18n; heroIntro: I18n; aboutIntro: I18n; portraitUrl: string | null; cvUrl: string | null };
  about: { biography: I18n | null; qualifications: AboutItem[]; appointments: AboutItem[]; experience: AboutItem[]; specializations: AboutItem[]; projects: AboutItem[]; awards: AboutItem[] };
  home: { expertise: Array<{ title: I18n; text: I18n }>; architectureIntro: I18n; researchIntro: I18n; researchImageUrl: string | null };
  diploma: { title: I18n; intro: I18n; notice: I18n | null; projectTitle: I18n; projectText: I18n | null; videoUrl: string | null; videoPosterUrl: string | null };
  academy: { name: I18n; intro: I18n; bookingIntro: I18n; steps: Array<{ title: I18n; text: I18n }> };
  contact: { email: string | null; phone: string | null; whatsapp: string | null; location: I18n | null; social: Array<{ label: string; url: string }> };
}
