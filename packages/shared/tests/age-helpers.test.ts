import { describe, it, expect } from "vitest";
import {
  calculateAge,
  getAgeGroup,
  getAgeGroupFromAge,
  isMinor,
} from "../utils/age-helpers";

const REF = new Date(2026, 6, 2); // 2 Temmuz 2026

describe("calculateAge", () => {
  it("dogum gunu gecmisse yasi dogru hesaplar", () => {
    expect(calculateAge(new Date(2010, 0, 15), REF)).toBe(16);
  });

  it("dogum gunu henuz gelmemisse bir eksik hesaplar", () => {
    expect(calculateAge(new Date(2010, 11, 15), REF)).toBe(15);
  });

  it("ayni gun dogum gununde tam yasi verir", () => {
    expect(calculateAge(new Date(2010, 6, 2), REF)).toBe(16);
  });
});

describe("getAgeGroupFromAge", () => {
  it("6 yas altina null doner", () => {
    expect(getAgeGroupFromAge(5)).toBeNull();
  });

  it("6-10 yas grubunu doner", () => {
    expect(getAgeGroupFromAge(6)).toBe("AGE_6_10");
    expect(getAgeGroupFromAge(9)).toBe("AGE_6_10");
  });

  it("10-16 yas grubunu doner", () => {
    expect(getAgeGroupFromAge(10)).toBe("AGE_10_16");
    expect(getAgeGroupFromAge(15)).toBe("AGE_10_16");
  });

  it("16 ustu yetiskin grubunu doner", () => {
    expect(getAgeGroupFromAge(16)).toBe("AGE_16_PLUS");
    expect(getAgeGroupFromAge(45)).toBe("AGE_16_PLUS");
  });
});

describe("getAgeGroup", () => {
  it("dogum tarihinden grubu hesaplar", () => {
    expect(getAgeGroup(new Date(2018, 0, 1), REF)).toBe("AGE_6_10");
    expect(getAgeGroup(new Date(2013, 0, 1), REF)).toBe("AGE_10_16");
    expect(getAgeGroup(new Date(2000, 0, 1), REF)).toBe("AGE_16_PLUS");
  });

  it("gecersiz veya bos tarih icin null doner", () => {
    expect(getAgeGroup(null, REF)).toBeNull();
    expect(getAgeGroup(undefined, REF)).toBeNull();
    expect(getAgeGroup(new Date("invalid"), REF)).toBeNull();
  });
});

describe("isMinor", () => {
  it("18 yas altini dogru tespit eder", () => {
    expect(isMinor(new Date(2010, 0, 1), REF)).toBe(true);
    expect(isMinor(new Date(2000, 0, 1), REF)).toBe(false);
  });

  it("bos tarih icin false doner", () => {
    expect(isMinor(undefined, REF)).toBe(false);
  });
});
