// ============================================================================
// BenimKulubum - Rider/Horse Level Compatibility Check
// ============================================================================

import type { RiderLevel, LevelCompatibility } from "../types";

/**
 * Compatibility matrix: [riderLevel][horseLevel] => LevelCompatibility
 *
 * Rules:
 * - ADVANCED rider is COMPATIBLE with any horse level
 * - INTERMEDIATE + BEGINNER horse = COMPATIBLE
 * - INTERMEDIATE + INTERMEDIATE horse = COMPATIBLE
 * - INTERMEDIATE + ADVANCED horse = CONDITIONAL
 * - BEGINNER + BEGINNER horse = COMPATIBLE
 * - BEGINNER + INTERMEDIATE horse = CONDITIONAL
 * - BEGINNER + ADVANCED horse = INCOMPATIBLE
 */
const COMPATIBILITY_MATRIX: Record<
  RiderLevel,
  Record<RiderLevel, LevelCompatibility>
> = {
  BEGINNER: {
    BEGINNER: "COMPATIBLE",
    INTERMEDIATE: "CONDITIONAL",
    ADVANCED: "INCOMPATIBLE",
  },
  INTERMEDIATE: {
    BEGINNER: "COMPATIBLE",
    INTERMEDIATE: "COMPATIBLE",
    ADVANCED: "CONDITIONAL",
  },
  ADVANCED: {
    BEGINNER: "COMPATIBLE",
    INTERMEDIATE: "COMPATIBLE",
    ADVANCED: "COMPATIBLE",
  },
};

/**
 * Check the compatibility between a rider level and a horse level.
 *
 * @param riderLevel - The experience level of the rider
 * @param horseLevel - The training level of the horse
 * @returns LevelCompatibility result ("COMPATIBLE" | "CONDITIONAL" | "INCOMPATIBLE")
 *
 * @example
 * ```ts
 * checkLevelCompatibility("BEGINNER", "ADVANCED"); // "INCOMPATIBLE"
 * checkLevelCompatibility("ADVANCED", "BEGINNER"); // "COMPATIBLE"
 * checkLevelCompatibility("INTERMEDIATE", "ADVANCED"); // "CONDITIONAL"
 * ```
 */
export function checkLevelCompatibility(
  riderLevel: RiderLevel,
  horseLevel: RiderLevel,
  customMatrix?: Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>
): LevelCompatibility {
  const matrix = customMatrix ?? COMPATIBILITY_MATRIX;
  return matrix[riderLevel]?.[horseLevel] ?? COMPATIBILITY_MATRIX[riderLevel][horseLevel];
}

/**
 * Get a human-readable Turkish message for the compatibility result.
 *
 * @param compatibility - The compatibility result
 * @returns A Turkish description of the compatibility
 */
export function getCompatibilityMessage(
  compatibility: LevelCompatibility
): string {
  switch (compatibility) {
    case "COMPATIBLE":
      return "Bu binici ve at seviye olarak uyumludur.";
    case "CONDITIONAL":
      return "Bu binici ve at kosullu olarak eslestirilebilir. Antrenor gozetimi onerilir.";
    case "INCOMPATIBLE":
      return "Bu binici ve at seviye olarak uyumsuzdur. Eslestirme onerilmez.";
  }
}
