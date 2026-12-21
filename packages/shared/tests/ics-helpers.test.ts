import { describe, it, expect } from "vitest";
import { generateIcs, escapeIcsText, formatIcsDate } from "../utils/ics-helpers";

describe("escapeIcsText", () => {
  it("ozel karakterleri kacislar", () => {
    expect(escapeIcsText("a;b,c\\d")).toBe("a\\;b\\,c\\\\d");
  });

  it("satir sonlarini \\n yapar", () => {
    expect(escapeIcsText("satir1\nsatir2")).toBe("satir1\\nsatir2");
  });
});

describe("formatIcsDate", () => {
  it("tarihi YYYYMMDDTHHMMSS formatina cevirir", () => {
    expect(formatIcsDate(new Date(2026, 6, 2, 14, 30, 0))).toBe("20260702T143000");
  });

  it("tek haneli degerleri sifirla doldurur", () => {
    expect(formatIcsDate(new Date(2026, 0, 5, 9, 5, 0))).toBe("20260105T090500");
  });
});

describe("generateIcs", () => {
  const event = {
    uid: "apt1",
    title: "Ders - Yildiz",
    description: "Antrenor: Ali",
    location: "Kapali Manej",
    start: new Date(2026, 6, 2, 14, 0, 0),
    end: new Date(2026, 6, 2, 15, 0, 0),
  };

  it("gecerli VCALENDAR yapisi uretir", () => {
    const ics = generateIcs([event]);
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR")).toBe(true);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("END:VEVENT");
  });

  it("etkinlik alanlarini dogru yazar", () => {
    const ics = generateIcs([event]);
    expect(ics).toContain("UID:apt1@benimkulubum");
    expect(ics).toContain("DTSTART;TZID=Europe/Istanbul:20260702T140000");
    expect(ics).toContain("DTEND;TZID=Europe/Istanbul:20260702T150000");
    expect(ics).toContain("SUMMARY:Ders - Yildiz");
    expect(ics).toContain("LOCATION:Kapali Manej");
  });

  it("birden fazla etkinligi yazar", () => {
    const ics = generateIcs([event, { ...event, uid: "apt2" }]);
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(2);
  });

  it("CRLF satir sonu kullanir", () => {
    const ics = generateIcs([event]);
    expect(ics).toContain("\r\n");
  });
});
