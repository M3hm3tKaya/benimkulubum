export function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (
    typeof val === "object" &&
    val !== null &&
    "toDate" in val &&
    typeof (val as any).toDate === "function"
  ) {
    return (val as any).toDate();
  }
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as any).seconds * 1000);
  }
  return null;
}
