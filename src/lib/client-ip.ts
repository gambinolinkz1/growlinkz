/** The visitor's IP as Vercel forwards it, or "unknown". */
export function clientIp(headerList: Headers) {
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headerList.get("x-real-ip") || "unknown";
}
