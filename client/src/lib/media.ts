/** Adds Cloudinary's automatic format, quality and width to an image link. Other links pass through unchanged. */
export const sized = (url: string, w: number) =>
  url.replace(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d+\/|elsawy\/)/, `$1f_auto,q_auto,c_limit,w_${w}/`);

export const srcSet = (url: string) => (sized(url, 1) === url ? undefined : [400, 800, 1200, 1600].map((w) => `${sized(url, w)} ${w}w`).join(', '));

/** wa.me link with an optional ready-written message. Egyptian numbers typed without a country code (01…) get one. */
export const waLink = (phone: string, text?: string) =>
  `https://wa.me/${phone.replace(/\D/g, '').replace(/^(00|0(?=1\d{9}$))/, (z) => (z === '0' ? '20' : ''))}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
