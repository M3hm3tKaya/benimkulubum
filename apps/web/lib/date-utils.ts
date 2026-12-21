/**
 * Firestore Timestamp, Date, string veya number değerini güvenli bir şekilde Date nesnesine çevirir.
 */
export function toSafeDate(val: unknown): Date {
  if (val instanceof Date) return val;
  if (
    val &&
    typeof val === "object" &&
    "toDate" in val &&
    typeof (val as any).toDate === "function"
  ) {
    return (val as any).toDate();
  }
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  return new Date();
}

/**
 * Zaman stringi (HH:MM) güvenli parse. Firestore'dan gelen değer string olmayabilir.
 */
export function safeTimeToMinutes(t: unknown): number {
  const str = typeof t === "string" ? t : "00:00";
  const [h, m] = str.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
