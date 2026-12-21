// ============================================================================
// BenimKulubum - ICS (iCalendar) Export Helpers
// Randevulari takvim uygulamalarina (Google/Apple/Outlook) aktarmak icin.
// ============================================================================

export interface IcsEvent {
  /** Benzersiz kimlik (randevu id'si) */
  uid: string;
  title: string;
  description?: string;
  location?: string;
  /** Etkinlik baslangici (yerel saat) */
  start: Date;
  /** Etkinlik bitisi (yerel saat) */
  end: Date;
}

/** ICS metin alanlarindaki ozel karakterleri kacisla (RFC 5545) */
export function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Date -> ICS yerel tarih-saat formati: YYYYMMDDTHHMMSS */
export function formatIcsDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

/**
 * Etkinlik listesinden ICS (iCalendar) dosya icerigi uretir.
 * TZID Europe/Istanbul olarak sabitlenir.
 *
 * @example
 * generateIcs([{ uid: "apt1", title: "Ders", start, end }])
 * // => "BEGIN:VCALENDAR\r\n..."
 */
export function generateIcs(events: IcsEvent[], calendarName = "BenimKulubum"): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BenimKulubum//Randevu Takvimi//TR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    "X-WR-TIMEZONE:Europe/Istanbul",
  ];

  for (const ev of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${escapeIcsText(ev.uid)}@benimkulubum`,
      `DTSTART;TZID=Europe/Istanbul:${formatIcsDate(ev.start)}`,
      `DTEND;TZID=Europe/Istanbul:${formatIcsDate(ev.end)}`,
      `SUMMARY:${escapeIcsText(ev.title)}`
    );
    if (ev.description) lines.push(`DESCRIPTION:${escapeIcsText(ev.description)}`);
    if (ev.location) lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
