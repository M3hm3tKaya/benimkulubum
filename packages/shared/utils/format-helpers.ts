// ============================================================================
// BenimKulubum - Formatting Utility Helpers
// ============================================================================

/**
 * Format a number as Turkish Lira currency.
 *
 * @param amount - The amount to format
 * @param options - Formatting options
 * @returns Formatted currency string (e.g., "1.500,00 TL")
 *
 * @example
 * ```ts
 * formatCurrency(1500);           // "1.500,00 TL"
 * formatCurrency(1500.5);         // "1.500,50 TL"
 * formatCurrency(0);              // "0,00 TL"
 * formatCurrency(1500, { symbol: true }); // "1.500,00 TL"
 * ```
 */
export function formatCurrency(
  amount: number,
  options?: { decimals?: number; symbol?: boolean }
): string {
  const decimals = options?.decimals ?? 2;
  const showSymbol = options?.symbol !== false;

  const formatted = new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);

  return showSymbol ? `${formatted} TL` : formatted;
}

/**
 * Format a Turkish phone number to readable format.
 *
 * Accepts various input formats and normalizes to "+90 (5XX) XXX XX XX".
 *
 * @param phone - The phone number to format
 * @returns Formatted phone string (e.g., "+90 (532) 123 45 67")
 *
 * @example
 * ```ts
 * formatPhone("05321234567");      // "+90 (532) 123 45 67"
 * formatPhone("+905321234567");     // "+90 (532) 123 45 67"
 * formatPhone("5321234567");        // "+90 (532) 123 45 67"
 * ```
 */
export function formatPhone(phone: string): string {
  // Strip all non-digit characters
  const digits = phone.replace(/\D/g, "");

  let normalized: string;

  if (digits.startsWith("90") && digits.length === 12) {
    // +90XXXXXXXXXX format
    normalized = digits.slice(2);
  } else if (digits.startsWith("0") && digits.length === 11) {
    // 0XXXXXXXXXX format
    normalized = digits.slice(1);
  } else if (digits.length === 10) {
    // XXXXXXXXXX format
    normalized = digits;
  } else {
    // Cannot parse; return as-is
    return phone;
  }

  const areaCode = normalized.slice(0, 3);
  const part1 = normalized.slice(3, 6);
  const part2 = normalized.slice(6, 8);
  const part3 = normalized.slice(8, 10);

  return `+90 (${areaCode}) ${part1} ${part2} ${part3}`;
}

/**
 * Get initials from a full name (for avatars).
 *
 * @param name - The full name
 * @param maxChars - Maximum number of initials to return (default 2)
 * @returns Uppercase initials (e.g., "AY" for "Ali Yilmaz")
 *
 * @example
 * ```ts
 * getInitials("Ali Yilmaz");        // "AY"
 * getInitials("Ali");               // "A"
 * getInitials("Ali Veli Can", 3);   // "AVC"
 * getInitials("");                  // ""
 * ```
 */
export function getInitials(name: string, maxChars = 2): string {
  if (!name || !name.trim()) return "";

  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .slice(0, maxChars)
    .join("")
    .toUpperCase();
}

/**
 * Truncate text to a specified length with an ellipsis.
 *
 * @param text - The text to truncate
 * @param maxLength - Maximum length before truncation (default 100)
 * @returns Truncated text with "..." appended if needed
 *
 * @example
 * ```ts
 * truncateText("Kisa metin", 50);                      // "Kisa metin"
 * truncateText("Bu cok uzun bir metin ornegi...", 20);  // "Bu cok uzun bir met..."
 * ```
 */
export function truncateText(text: string, maxLength = 100): string {
  if (!text) return "";
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + "...";
}
