import { normalizeWhatsapp } from "@/lib/validation/audit-request";

/** "0803 123 4567" → "+234 803 123 4567"; text that isn't a phone stays. */
export function formatPhone(raw: string) {
  const phone = normalizeWhatsapp(raw);
  if (!phone) return raw.trim();
  const local = /^\+234(\d{3})(\d{3})(\d{4})$/.exec(phone);
  return local ? `+234 ${local[1]} ${local[2]} ${local[3]}` : phone;
}

/**
 * "https://www.Crestgate.com.ng/" → "www.crestgate.com.ng", as printed on the
 * card, or null if it isn't a web address. Only plain http(s) links pass.
 */
export function normalizeWebsite(raw: string): string | null {
  const text = raw.trim();
  if (/\s/.test(text)) return null;
  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  let url: URL;
  try {
    url = new URL(hasScheme ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(url.protocol)) return null;
  if (url.username || url.password || url.port) return null;
  if (!/^(?:[a-z0-9-]+\.)+(?:[a-z]{2,}|xn--[a-z0-9-]+)$/.test(url.hostname)) {
    return null;
  }
  const rest = `${url.pathname}${url.search}${url.hash}`;
  return `${url.hostname}${rest === "/" ? "" : rest}`;
}

/** The link behind a website as printed. */
export function websiteUrl(website: string) {
  return `https://${website}`;
}

/** "@Crestgate" or an instagram.com link → "crestgate", or null. */
export function normalizeInstagram(raw: string): string | null {
  const handle = raw
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "")
    .toLowerCase();
  const valid =
    /^[a-z0-9._]{1,30}$/.test(handle) &&
    !handle.startsWith(".") &&
    !handle.endsWith(".") &&
    !handle.includes("..");
  return valid ? handle : null;
}

export function instagramUrl(handle: string) {
  return `https://www.instagram.com/${handle}/`;
}
