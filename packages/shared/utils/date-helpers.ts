// ============================================================================
// BenimKulubum - Turkish Date Formatting Helpers
// ============================================================================

const TURKISH_MONTHS = [
  "Ocak",
  "Subat",
  "Mart",
  "Nisan",
  "Mayis",
  "Haziran",
  "Temmuz",
  "Agustos",
  "Eylul",
  "Ekim",
  "Kasim",
  "Aralik",
];

const TURKISH_DAYS = [
  "Pazar",
  "Pazartesi",
  "Sali",
  "Carsamba",
  "Persembe",
  "Cuma",
  "Cumartesi",
];

const TURKISH_DAYS_SHORT = ["Paz", "Pzt", "Sal", "Car", "Per", "Cum", "Cmt"];

/**
 * Format a Date to Turkish date string.
 *
 * @param date - The date to format
 * @param options - Formatting options
 * @returns Formatted date string (e.g., "24 Subat 2026")
 *
 * @example
 * ```ts
 * formatDate(new Date()); // "24 Subat 2026"
 * formatDate(new Date(), { withDay: true }); // "Sali, 24 Subat 2026"
 * formatDate(new Date(), { short: true }); // "24.02.2026"
 * ```
 */
export function formatDate(
  date: Date | string | number,
  options?: { withDay?: boolean; short?: boolean }
): string {
  const d = toDate(date);
  if (!isValidDate(d)) return "-";

  if (options?.short) {
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  }

  const dayNum = d.getDate();
  const monthName = TURKISH_MONTHS[d.getMonth()];
  const year = d.getFullYear();

  if (options?.withDay) {
    const dayName = TURKISH_DAYS[d.getDay()];
    return `${dayName}, ${dayNum} ${monthName} ${year}`;
  }

  return `${dayNum} ${monthName} ${year}`;
}

/**
 * Format a Date to time string (HH:MM).
 *
 * @param date - The date to format
 * @returns Formatted time string (e.g., "14:30")
 */
export function formatTime(date: Date | string | number): string {
  const d = toDate(date);
  if (!isValidDate(d)) return "-";

  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

/**
 * Format a Date to Turkish date and time string.
 *
 * @param date - The date to format
 * @returns Formatted date-time string (e.g., "24 Subat 2026, 14:30")
 */
export function formatDateTime(date: Date | string | number): string {
  const d = toDate(date);
  if (!isValidDate(d)) return "-";

  return `${formatDate(d)}, ${formatTime(d)}`;
}

/**
 * Get a relative time string in Turkish (e.g., "5 dakika once", "2 saat once").
 *
 * @param date - The date to compare with now
 * @returns Turkish relative time string
 *
 * @example
 * ```ts
 * getRelativeTime(fiveMinutesAgo); // "5 dakika once"
 * getRelativeTime(twoHoursAgo);    // "2 saat once"
 * getRelativeTime(yesterday);       // "1 gun once"
 * getRelativeTime(inTwoHours);     // "2 saat sonra"
 * ```
 */
export function getRelativeTime(date: Date | string | number): string {
  const d = toDate(date);
  if (!isValidDate(d)) return "-";

  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const absDiffMs = Math.abs(diffMs);
  const isFuture = diffMs < 0;
  const suffix = isFuture ? "sonra" : "once";

  const seconds = Math.floor(absDiffMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const weeks = Math.floor(days / 7);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (seconds < 60) return `Az ${suffix}`;
  if (minutes < 60) return `${minutes} dakika ${suffix}`;
  if (hours < 24) return `${hours} saat ${suffix}`;
  if (days < 7) return `${days} gun ${suffix}`;
  if (weeks < 4) return `${weeks} hafta ${suffix}`;
  if (months < 12) return `${months} ay ${suffix}`;
  return `${years} yil ${suffix}`;
}

/**
 * Check if a date is today.
 *
 * @param date - The date to check
 * @returns True if the date is today
 */
export function isToday(date: Date | string | number): boolean {
  const d = toDate(date);
  if (!isValidDate(d)) return false;

  const now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}

/**
 * Check if a date is tomorrow.
 *
 * @param date - The date to check
 * @returns True if the date is tomorrow
 */
export function isTomorrow(date: Date | string | number): boolean {
  const d = toDate(date);
  if (!isValidDate(d)) return false;

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return (
    d.getDate() === tomorrow.getDate() &&
    d.getMonth() === tomorrow.getMonth() &&
    d.getFullYear() === tomorrow.getFullYear()
  );
}

/**
 * Check if a date is in the past (overdue).
 *
 * @param date - The date to check
 * @returns True if the date is before now
 */
export function isOverdue(date: Date | string | number): boolean {
  const d = toDate(date);
  if (!isValidDate(d)) return false;

  return d.getTime() < Date.now();
}

/**
 * Get the Turkish day name for a date.
 *
 * @param date - The date
 * @param short - Whether to use short form (e.g., "Pzt" vs "Pazartesi")
 * @returns Turkish day name
 */
export function getDayName(
  date: Date | string | number,
  short = false
): string {
  const d = toDate(date);
  if (!isValidDate(d)) return "-";

  return short ? TURKISH_DAYS_SHORT[d.getDay()] : TURKISH_DAYS[d.getDay()];
}

/**
 * Get the Turkish month name.
 *
 * @param monthIndex - Zero-based month index (0=January)
 * @returns Turkish month name
 */
export function getMonthName(monthIndex: number): string {
  if (monthIndex < 0 || monthIndex > 11) return "-";
  return TURKISH_MONTHS[monthIndex];
}

// ---- Internal Helpers ----

function toDate(value: Date | string | number): Date {
  if (value instanceof Date) return value;
  return new Date(value);
}

function isValidDate(date: Date): boolean {
  return !isNaN(date.getTime());
}
