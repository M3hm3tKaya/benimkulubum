import { describe, it, expect } from "vitest";
import {
  formatDate,
  formatTime,
  isToday,
  isTomorrow,
  isOverdue,
  getRelativeTime,
} from "../utils/date-helpers";

describe("formatDate", () => {
  it("Turkce format dondurur (gun Ay yil)", () => {
    // 15 Mart 2025
    const date = new Date(2025, 2, 15);
    const result = formatDate(date);
    expect(result).toBe("15 Mart 2025");
  });

  it("kisa format dondurur (GG.AA.YYYY)", () => {
    const date = new Date(2025, 0, 5);
    const result = formatDate(date, { short: true });
    expect(result).toBe("05.01.2025");
  });

  it("gun adiyla birlikte format dondurur", () => {
    // 15 Mart 2025 = Cumartesi
    const date = new Date(2025, 2, 15);
    const result = formatDate(date, { withDay: true });
    expect(result).toBe("Cumartesi, 15 Mart 2025");
  });

  it("gecersiz tarih icin tire dondurur", () => {
    const result = formatDate("invalid-date");
    expect(result).toBe("-");
  });
});

describe("formatTime", () => {
  it("HH:MM formatinda dondurur", () => {
    const date = new Date(2025, 0, 1, 14, 30);
    expect(formatTime(date)).toBe("14:30");
  });

  it("tek haneli saat ve dakika sifirla baslar", () => {
    const date = new Date(2025, 0, 1, 9, 5);
    expect(formatTime(date)).toBe("09:05");
  });

  it("gecersiz tarih icin tire dondurur", () => {
    expect(formatTime("not-a-date")).toBe("-");
  });
});

describe("isToday", () => {
  it("bugunun tarihi icin true dondurur", () => {
    const now = new Date();
    expect(isToday(now)).toBe(true);
  });

  it("dunku tarih icin false dondurur", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    expect(isToday(yesterday)).toBe(false);
  });
});

describe("isTomorrow", () => {
  it("yarinki tarih icin true dondurur", () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(isTomorrow(tomorrow)).toBe(true);
  });

  it("bugunun tarihi icin false dondurur", () => {
    const now = new Date();
    expect(isTomorrow(now)).toBe(false);
  });
});

describe("isOverdue", () => {
  it("gecmis tarih icin true dondurur", () => {
    const pastDate = new Date(2020, 0, 1);
    expect(isOverdue(pastDate)).toBe(true);
  });

  it("gelecek tarih icin false dondurur", () => {
    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);
    expect(isOverdue(futureDate)).toBe(false);
  });
});

describe("getRelativeTime", () => {
  it("gecmis tarih icin 'once' iceren bir string dondurur", () => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const result = getRelativeTime(fiveMinutesAgo);
    expect(result).toContain("once");
  });

  it("gelecek tarih icin 'sonra' iceren bir string dondurur", () => {
    const inTwoHours = new Date(Date.now() + 2 * 60 * 60 * 1000);
    const result = getRelativeTime(inTwoHours);
    expect(result).toContain("sonra");
  });

  it("yakin gecmis icin 'Az once' dondurur", () => {
    const justNow = new Date(Date.now() - 10 * 1000);
    const result = getRelativeTime(justNow);
    expect(result).toBe("Az once");
  });

  it("bos olmayan bir string dondurur", () => {
    const someDate = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
    const result = getRelativeTime(someDate);
    expect(result.length).toBeGreaterThan(0);
  });
});
