import { API_BASE, ApiError } from '../lib/api';
import type { AboutItem, Album, Attendance, DayPart, GalleryItem, I18n, I18nList, Settings } from '../lib/types';

// ---------- Admin data shapes ----------
export type InquiryStatus = 'new' | 'read' | 'replied' | 'confirmed' | 'cancelled' | 'archived';
export interface Inquiry {
  id: string; kind: 'message' | 'booking'; attendance: Attendance | null; preferredDate: string | null; preferredTime: DayPart | null; name: string; email: string; phone: string | null; topic: string; message: string;
  locale: 'ar' | 'en'; status: InquiryStatus; notes: string | null; createdAt: string; updatedAt: string; topicTitle: I18n | null;
}
export interface AdminCourse {
  slug: string; program: 'wisdom-code' | 'biogeometry' | 'noor-maknoon'; semester: number | null; code: string | null; level: I18n | null;
  title: I18n; overview: I18n | null; syllabus: I18n[]; schedule: I18n | null; format: I18n | null; imageUrl: string | null; fileUrl: string | null;
  priceUsd: number | null; hours: number | null; nonMedical: boolean; sort: number; published: boolean; updatedAt?: string;
}
export interface AdminConsultation {
  slug: string; basis: 'evidence' | 'traditional' | 'philosophical'; title: I18n; intro: I18n;
  points: I18nList; areas: I18nList; outcomes: I18nList; note: I18n; fees: I18n | null; sort: number; published: boolean;
}
export interface AdminEvent {
  slug: string; status: 'upcoming' | 'past'; kind: I18n; title: I18n; summary: I18n | null; startsAt: string | null; endsAt: string | null;
  venue: I18n | null; feeUsd: number | null; imageUrl: string | null; sort: number; published: boolean;
}
export interface AdminProduct {
  slug: string; type: 'physical' | 'digital'; relatedCourseSlug: string | null; title: I18n; description: I18n | null; contents: I18n[];
  priceUsd: number | null; imageUrl: string | null; fileUrl: string | null; sort: number; published: boolean;
}
export type ResearchType = 'teaching' | 'supervision' | 'publication' | 'experiment' | 'collaboration';
export interface AdminResearch {
  id: number; type: ResearchType; status: 'completed' | 'ongoing' | null; title: I18n; col2: I18n | null; col3: I18n | null;
  url: string | null; authors: I18n | null; summary: I18n | null; sort: number; published: boolean;
}
export type AdminGalleryItem = GalleryItem & { sort: number; published: boolean };
export interface Overview {
  newInquiries: number; newBookings: number; courses: number; upcomingEvents: number; products: number; research: number;
  latest: Array<Pick<Inquiry, 'id' | 'kind' | 'name' | 'email' | 'topic' | 'topicTitle' | 'status' | 'createdAt'>>;
  upcoming: Array<{ slug: string; title: I18n; startsAt: string | null }>;
  missing: Array<{ kind: 'course' | 'product'; slug: string; title: I18n; missing: string[] }>;
}
export type { AboutItem, Album, Settings };

// ---------- Fetch wrapper (cookie session) ----------
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/admin${path}`, {
      method, credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network');
  }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth/login')) onUnauthorized();
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'unknown', data.fields ?? []);
  return data as T;
}

const resource = <T, K extends string | number>(base: string) => ({
  list: () => req<T[]>('GET', base),
  get: (k: K) => req<T>('GET', `${base}/${k}`),
  create: (d: Partial<T>) => req<T>('POST', base, d),
  update: (k: K, d: Partial<T>) => req<T>('PUT', `${base}/${k}`, d),
  remove: (k: K) => req<void>('DELETE', `${base}/${k}`),
});

export const adminApi = {
  login: (email: string, password: string) => req<{ ok: true }>('POST', '/auth/login', { email, password }),
  logout: () => req<{ ok: true }>('POST', '/auth/logout'),
  me: () => req<{ id: number; email: string; name: string }>('GET', '/auth/me'),
  changePassword: (current: string, next: string) => req<{ ok: true }>('POST', '/auth/password', { current, next }),
  config: () => req<{ cloudinary: boolean; mail: boolean }>('GET', '/config'),
  overview: () => req<Overview>('GET', '/overview'),

  inquiries: (q: Record<string, string>) => req<{ items: Inquiry[]; total: number; page: number; pageSize: number }>('GET', `/inquiries?${new URLSearchParams(q)}`),
  inquiryCsvUrl: (q: Record<string, string>) => `${API_BASE}/admin/inquiries/export.csv?${new URLSearchParams(q)}`,
  updateInquiry: (id: string, d: { status?: InquiryStatus; notes?: string | null }) => req<Inquiry>('PATCH', `/inquiries/${id}`, d),
  deleteInquiry: (id: string) => req<void>('DELETE', `/inquiries/${id}`),

  courses: resource<AdminCourse, string>('/courses'),
  consultations: resource<AdminConsultation, string>('/consultations'),
  events: resource<AdminEvent, string>('/events'),
  products: resource<AdminProduct, string>('/products'),
  research: resource<AdminResearch, number>('/research'),

  gallery: resource<AdminGalleryItem, number>('/gallery'),

  settings: () => req<Partial<Settings>>('GET', '/settings'),
  saveSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => req<Settings[K]>('PUT', `/settings/${key}`, value),

  /** Uploads a file straight to Cloudinary using a server-signed request. Returns the https URL. */
  async upload(file: File, folder: 'portraits' | 'documents' | 'courses' | 'events' | 'products' | 'gallery', onProgress?: (pct: number) => void) {
    const sig = await req<{ cloudName: string; apiKey: string; timestamp: number; folder: string; signature: string }>('POST', '/uploads/sign', { folder });
    const form = new FormData();
    form.append('file', file);
    form.append('api_key', sig.apiKey);
    form.append('timestamp', String(sig.timestamp));
    form.append('folder', sig.folder);
    form.append('signature', sig.signature);
    const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'raw';
    return new Promise<string>((resolve, reject) => {
      const x = new XMLHttpRequest();
      x.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/${kind}/upload`);
      x.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
      x.onload = () => {
        try {
          const r = JSON.parse(x.responseText);
          x.status < 300 && r.secure_url ? resolve(r.secure_url) : reject(new ApiError(x.status, r.error?.message ?? 'upload_failed'));
        } catch { reject(new ApiError(x.status, 'upload_failed')); }
      };
      x.onerror = () => reject(new ApiError(0, 'network'));
      x.send(form);
    });
  },
};
