// ============================================================================
// BenimKulubum - Arena Coexistence Rules
// Ayni manejde ayni anda bulunma kurallari:
//  - At tipleri (aygir + kisrak karisimi)
//  - Ders/binici seviyeleri (BEGINNER ile ADVANCED ayni anda)
// ============================================================================

import type { ArenaLevelMixPolicy, HorseGender, RiderLevel } from "../types";

export interface ArenaOccupant {
  horseGender?: HorseGender;
  horseName?: string;
  riderLevel?: RiderLevel;
}

export interface ArenaCoexistenceRules {
  /** Aygir ve kisragin ayni manejde ayni anda bulunmasini engelle */
  blockStallionMareMix: boolean;
  /** BEGINNER ile ADVANCED binicilerin ayni manejde bulunma politikasi */
  levelMixPolicy: ArenaLevelMixPolicy;
}

export type CoexistenceSeverity = "OK" | "WARN" | "BLOCK";

export interface CoexistenceResult {
  severity: CoexistenceSeverity;
  reasons: string[];
}

const LEVEL_ORDER: Record<RiderLevel, number> = {
  BEGINNER: 0,
  INTERMEDIATE: 1,
  ADVANCED: 2,
};

/**
 * Bir manej saatine yeni katilan (aday) at+binicinin, o saatte manejde
 * bulunan mevcut katilimcilarla birlikte olup olamayacagini kontrol eder.
 *
 * Kurallar:
 * 1. blockStallionMareMix: aygir + kisrak ayni manejde -> BLOCK
 * 2. levelMixPolicy: BEGINNER ile ADVANCED ayni manejde -> ALLOW/WARN/BLOCK
 *
 * @example
 * checkArenaCoexistence(
 *   { horseGender: "stallion", riderLevel: "ADVANCED" },
 *   [{ horseGender: "mare", riderLevel: "BEGINNER" }],
 *   { blockStallionMareMix: true, levelMixPolicy: "WARN" }
 * )
 * // => { severity: "BLOCK", reasons: ["Aygir ve kisrak ayni manejde..."] }
 */
export function checkArenaCoexistence(
  candidate: ArenaOccupant,
  existing: ArenaOccupant[],
  rules: ArenaCoexistenceRules
): CoexistenceResult {
  const reasons: string[] = [];
  let severity: CoexistenceSeverity = "OK";

  const raise = (level: CoexistenceSeverity) => {
    if (level === "BLOCK") severity = "BLOCK";
    else if (level === "WARN" && severity === "OK") severity = "WARN";
  };

  // 1. Aygir + kisrak karisimi
  if (rules.blockStallionMareMix && candidate.horseGender) {
    const conflictGender =
      candidate.horseGender === "stallion"
        ? "mare"
        : candidate.horseGender === "mare"
          ? "stallion"
          : null;
    if (conflictGender) {
      const clash = existing.find((o) => o.horseGender === conflictGender);
      if (clash) {
        raise("BLOCK");
        reasons.push(
          clash.horseName
            ? `Aygir ve kisrak ayni manejde bulunamaz (${clash.horseName} bu saatte manejde)`
            : "Aygir ve kisrak ayni manejde bulunamaz"
        );
      }
    }
  }

  // 2. Seviye karisimi: BEGINNER ile ADVANCED ayni anda
  if (rules.levelMixPolicy !== "ALLOW" && candidate.riderLevel) {
    const candidateOrder = LEVEL_ORDER[candidate.riderLevel];
    const extremeGap = existing.some((o) => {
      if (!o.riderLevel) return false;
      return Math.abs(LEVEL_ORDER[o.riderLevel] - candidateOrder) >= 2;
    });
    if (extremeGap) {
      raise(rules.levelMixPolicy === "BLOCK" ? "BLOCK" : "WARN");
      reasons.push(
        "Baslangic ve ileri seviye biniciler ayni manejde ayni saatte bulunmamali"
      );
    }
  }

  return { severity, reasons };
}
