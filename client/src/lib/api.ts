import { useEffect, useState } from 'react';
import type { BookingInput, Consultation, Course, EventItem, GalleryItem, InquiryInput, Product, ResearchItem, Settings } from './types';

const BASE = import.meta.env.VITE_API_URL ?? '/api';

export const API_BASE = BASE;

export class ApiError extends Error {
  constructor(public status: number, public code: string, public fields: string[] = []) { super(code); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(BASE + path, { headers: { 'Content-Type': 'application/json' }, ...init });
  } catch {
    throw new ApiError(0, 'network');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? 'unknown', body.fields ?? []);
  return body as T;
}

export const api = {
  courses: (program?: Course['program']) => request<Course[]>(`/courses${program ? `?program=${program}` : ''}`),
  course: (slug: string) => request<Course>(`/courses/${encodeURIComponent(slug)}`),
  consultations: () => request<Consultation[]>('/consultations'),
  events: () => request<EventItem[]>('/events'),
  event: (slug: string) => request<EventItem>(`/events/${encodeURIComponent(slug)}`),
  products: () => request<Product[]>('/products'),
  product: (slug: string) => request<Product>(`/products/${encodeURIComponent(slug)}`),
  research: () => request<ResearchItem[]>('/research'),
  gallery: () => request<GalleryItem[]>('/gallery'),
  settings: () => request<Partial<Settings>>('/settings'),
  createInquiry: (data: InquiryInput) =>
    request<{ id: string; receivedAt: string }>('/inquiries', { method: 'POST', body: JSON.stringify(data) }),
  createBooking: (data: BookingInput) => request<{ id: string }>('/inquiries/bookings', { method: 'POST', body: JSON.stringify(data) }),
};

export type AsyncState<T> = { data: T | undefined; loading: boolean; error: ApiError | undefined; reload: () => void };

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
  return { data: state.data, loading: state.loading, error: state.error, reload: () => setTick((t) => t + 1) };
}
