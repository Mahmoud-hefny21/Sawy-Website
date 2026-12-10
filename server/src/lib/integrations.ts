import { createHash } from 'node:crypto';

// ---------- Cloudinary (signed direct uploads from the browser) ----------
// The browser uploads straight to Cloudinary; the server only signs the request,
// so the API secret never leaves the server and files never pass through Express.

export function cloudinaryConfigured() {
  return !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

export function signCloudinaryUpload(folder: string) {
  const timestamp = Math.floor(Date.now() / 1000);
  const params: Record<string, string | number> = { folder, timestamp };
  // Signature = SHA-1 of the alphabetically sorted params + API secret (Cloudinary spec)
  const toSign = Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&');
  const signature = createHash('sha1').update(toSign + process.env.CLOUDINARY_API_SECRET).digest('hex');
  return {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME!, apiKey: process.env.CLOUDINARY_API_KEY!,
    timestamp, folder, signature,
  };
}

// ---------- Email alerts (Resend) — optional ----------
export function mailConfigured() {
  return !!(process.env.RESEND_API_KEY && process.env.ALERT_EMAIL_TO);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export async function sendInquiryAlert(i: { name: string; email: string; phone?: string; topic: string; message: string }) {
  if (!mailConfigured()) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ALERT_EMAIL_FROM || 'Website <onboarding@resend.dev>',
        to: process.env.ALERT_EMAIL_TO!.split(',').map((s) => s.trim()),
        reply_to: i.email,
        subject: `New inquiry: ${i.topic} — ${i.name}`,
        html: `<p><b>${esc(i.name)}</b> &lt;${esc(i.email)}&gt;${i.phone ? ` · ${esc(i.phone)}` : ''}</p>
               <p>Topic: ${esc(i.topic)}</p><p style="white-space:pre-wrap">${esc(i.message)}</p>`,
      }),
    });
    if (!res.ok) console.error('[mail] Resend error', res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error('[mail] failed', (err as Error).message);
    return false;
  }
}
