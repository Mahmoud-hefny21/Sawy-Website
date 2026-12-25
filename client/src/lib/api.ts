import { useEffect, useState } from 'react';
import type { BookingInput, Consultation, Course, EventItem, GalleryItem, InquiryInput, Product, ResearchItem, Settings } from './types';

export const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export class ApiError extends Error {
  constructor(public status: number, public code: string, public fields: string[] = []) { super(code); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API_BASE + path, { headers: { 'Content-Type': 'application/json' }, ...init });
  } catch {
    throw new ApiError(0, 'network');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? 'unknown', body.fields ?? []);
  return body as T;
}

// Public content is read once per visit, so moving between pages and going back is instant.
// shortcut: entries live 10 minutes, use per-item invalidation if visitors ever need live updates
const cache = new Map<string, { at: number; data: Promise<unknown> }>();
function read<T>(path: string): Promise<T> {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < 600_000) return hit.data as Promise<T>;
  const data = request<T>(path);
  cache.set(path, { at: Date.now(), data });
  data.catch(() => cache.delete(path)); // a failed load is tried again next time
  return data;
}
/** After editing in the dashboard, the site must show the new content. */
export const clearContentCache = () => cache.clear();

export const api = {
  courses: () => read<Course[]>('/courses'),
  course: (slug: string) => read<Course>(`/courses/${encodeURIComponent(slug)}`),
  consultations: () => read<Consultation[]>('/consultations'),
  events: () => read<EventItem[]>('/events'),
  event: (slug: string) => read<EventItem>(`/events/${encodeURIComponent(slug)}`),
  products: () => read<Product[]>('/products'),
  product: (slug: string) => read<Product>(`/products/${encodeURIComponent(slug)}`),
  research: () => read<ResearchItem[]>('/research'),
  gallery: () => read<GalleryItem[]>('/gallery'),
  settings: () => request<Partial<Settings>>('/settings'),
  createInquiry: (data: InquiryInput) =>
    request<{ id: string; receivedAt: string }>('/inquiries', { method: 'POST', body: JSON.stringify(data) }),
  createBooking: (data: BookingInput) => request<{ id: string }>('/inquiries/bookings', { method: 'POST', body: JSON.stringify(data) }),
};

/** Ask for the content together with the settings, not after them, so the first page fills sooner and the next ones open at once. */
export function warmUp() {
  for (const load of [api.courses, api.gallery, api.events, api.products]) load();
  addEventListener('load', () => { api.consultations(); api.research(); }); // not on the home page: after everything else
}

export type AsyncState<T> = { data: T | undefined; loading: boolean; error: ApiError | undefined; reload: () => void; setData: (data: T) => void };

/** Fetch on mount / when deps change. Ignores responses from stale requests. */
export function useApi<T>(fn: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
  const [state, setState] = useState<{ data?: T; loading: boolean; error?: ApiError }>({ loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    fn().then(
      (data) => alive && setState({ data, loading: false }),
      (error: ApiError) => alive && setState({ loading: false, error }),
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { data: state.data, loading: state.loading, error: state.error, reload: () => setTick((t) => t + 1), setData: (data) => setState({ data, loading: false }) };
}
