/** 3500000 → "₦35,000"; kobo are shown only when there are any. */
export function formatNaira(kobo: number) {
  const digits = kobo % 100 === 0 ? 0 : 2;
  return `₦${(kobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;
}

/** "35,000" or "₦35000.50" → kobo, or null if it isn't an amount. */
export function parseNaira(text: string): number | null {
  const match = /^₦?\s*(\d{1,3}(?:,\d{3})+|\d{1,9})(?:\.(\d{1,2}))?$/.exec(
    text.trim(),
  );
  if (!match) return null;
  const naira = Number(match[1].replaceAll(",", ""));
  return naira * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}
