import type { ReactNode } from 'react';
import { ApiError } from '../lib/api';

// Shared by the contact form and the booking form
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v: string) => /^[+\d][\d\s-]{6,24}$/.test(v.trim());

export const inputCls = (error?: string) => `w-full rounded-lg bg-ivory border px-4 py-3 focus:border-bronze focus:ring-3 focus:ring-gold/35 outline-none transition-shadow ${error ? 'border-red-700' : 'border-charcoal/45'}`;
export const aria = (id: string, error?: string) => ({ id: `f-${id}`, 'aria-invalid': !!error, 'aria-describedby': error ? `e-${id}` : undefined });

export const ErrMsg = ({ id, error }: { id: string; error?: string }) => (error ? <p id={`e-${id}`} className="text-sm text-red-800 mt-1.5">{error}</p> : null);

export function Field({ id, label, required, error, children }: { id: string; label: string; required?: boolean; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={`f-${id}`} className="block text-sm mb-2">{label}{required && <span className="text-bronze"> *</span>}</label>
      {children}
      <ErrMsg id={id} error={error} />
    </div>
  );
}

/** Focuses the first field with an error, in page order. */
export const focusFirst = (form: HTMLFormElement | null, fields: string[]) =>
  form?.querySelector<HTMLElement>(fields.map((f) => `#f-${f}`).join(','))?.focus();

export const sendError = (e: ApiError, ar: boolean) => (e.code === 'rate_limited'
  ? (ar ? 'محاولات كثيرة. حاول مرة أخرى بعد قليل.' : 'Too many attempts. Please try again shortly.')
  : (ar ? 'تعذّر الإرسال. تحقق من الاتصال وحاول مرة أخرى.' : 'Could not send. Check your connection and try again.'));
