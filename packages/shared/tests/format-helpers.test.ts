import { describe, it, expect } from "vitest";
import {
  formatCurrency,
  formatPhone,
  getInitials,
  truncateText,
} from "../utils/format-helpers";

describe("formatCurrency", () => {
  it("TRY formatinda dogru sekilde formatlar", () => {
    const result = formatCurrency(1500);
    expect(result).toContain("TL");
    // Intl tr-TR: 1.500,00 TL
    expect(result).toBe("1.500,00 TL");
  });

  it("sifir degeri icin dogru format dondurur", () => {
    expect(formatCurrency(0)).toBe("0,00 TL");
  });

  it("ondalikli miktari dogru formatlar", () => {
    const result = formatCurrency(1500.5);
    expect(result).toBe("1.500,50 TL");
  });

  it("sembol olmadan formatlama yapar", () => {
    const result = formatCurrency(250, { symbol: false });
    expect(result).not.toContain("TL");
  });
});

describe("formatPhone", () => {
  it("0 ile baslayan Turkiye numarasini formatlar", () => {
    expect(formatPhone("05321234567")).toBe("+90 (532) 123 45 67");
  });

  it("+90 ile baslayan numarayi formatlar", () => {
    expect(formatPhone("+905321234567")).toBe("+90 (532) 123 45 67");
  });

  it("10 haneli numarayi formatlar", () => {
    expect(formatPhone("5321234567")).toBe("+90 (532) 123 45 67");
  });

  it("gecersiz uzunluktaki numarayi oldugu gibi dondurur", () => {
    expect(formatPhone("123")).toBe("123");
  });
});

describe("getInitials", () => {
  it("ad ve soyaddan dogru basharfleri dondurur", () => {
    expect(getInitials("Ali Yilmaz")).toBe("AY");
  });

  it("tek isim icin tek harf dondurur", () => {
    expect(getInitials("Ali")).toBe("A");
  });

  it("uc isimden ilk iki harfi alir (varsayilan maxChars=2)", () => {
    expect(getInitials("Ali Veli Can")).toBe("AV");
  });

  it("uc isimden uc harf alir (maxChars=3)", () => {
    expect(getInitials("Ali Veli Can", 3)).toBe("AVC");
  });

  it("bos string icin bos string dondurur", () => {
    expect(getInitials("")).toBe("");
  });
});

describe("truncateText", () => {
  it("uzun metni ... ile keser", () => {
    const longText = "Bu cok uzun bir metin ornegi olarak kullanilacak";
    const result = truncateText(longText, 20);
    expect(result.length).toBeLessThanOrEqual(24);
    expect(result.endsWith("...")).toBe(true);
  });

  it("kisa metni oldugu gibi dondurur", () => {
    const shortText = "Kisa metin";
    expect(truncateText(shortText, 50)).toBe("Kisa metin");
  });

  it("bos string icin bos string dondurur", () => {
    expect(truncateText("")).toBe("");
  });
});
