// ============================================================================
// BenimKulubum - Age Group Helpers (yas gruplari: 6-10 / 10-16 / 16+)
// ============================================================================

import type { AgeGroup } from "../types";

/**
 * Dogum tarihinden yas hesaplar.
 *
 * @example
 * calculateAge(new Date(2010, 5, 15), new Date(2026, 6, 2)) // 16
 */
export function calculateAge(dateOfBirth: Date, referenceDate?: Date): number {
  const ref = referenceDate ?? new Date();
  let age = ref.getFullYear() - dateOfBirth.getFullYear();
  const monthDiff = ref.getMonth() - dateOfBirth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && ref.getDate() < dateOfBirth.getDate())) {
    age--;
  }
  return age;
}

/**
 * Yasa gore yas grubunu dondurur.
 * 6-10 yas -> AGE_6_10, 10-16 yas -> AGE_10_16, 16+ -> AGE_16_PLUS.
 * 6 yasindan kucukler icin null (kayit kapsami disi).
 */
export function getAgeGroupFromAge(age: number): AgeGroup | null {
  if (age < 6) return null;
  if (age < 10) return "AGE_6_10";
  if (age < 16) return "AGE_10_16";
  return "AGE_16_PLUS";
}

/**
 * Dogum tarihinden yas grubunu dondurur. Gecersiz/eksik tarih icin null.
 */
export function getAgeGroup(
  dateOfBirth: Date | null | undefined,
  referenceDate?: Date
): AgeGroup | null {
  if (!dateOfBirth || isNaN(dateOfBirth.getTime())) return null;
  return getAgeGroupFromAge(calculateAge(dateOfBirth, referenceDate));
}

/** 18 yas alti mi? (muhatap/muvafakatname zorunlulugu icin) */
export function isMinor(
  dateOfBirth: Date | null | undefined,
  referenceDate?: Date
): boolean {
  if (!dateOfBirth || isNaN(dateOfBirth.getTime())) return false;
  return calculateAge(dateOfBirth, referenceDate) < 18;
}
