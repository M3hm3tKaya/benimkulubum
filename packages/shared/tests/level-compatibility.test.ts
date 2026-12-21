import { describe, it, expect } from "vitest";
import { checkLevelCompatibility } from "../utils/level-compatibility";

describe("checkLevelCompatibility", () => {
  // ---- BEGINNER rider ----

  it("BEGINNER binici + BEGINNER at = COMPATIBLE", () => {
    expect(checkLevelCompatibility("BEGINNER", "BEGINNER")).toBe("COMPATIBLE");
  });

  it("BEGINNER binici + INTERMEDIATE at = CONDITIONAL", () => {
    expect(checkLevelCompatibility("BEGINNER", "INTERMEDIATE")).toBe("CONDITIONAL");
  });

  it("BEGINNER binici + ADVANCED at = INCOMPATIBLE", () => {
    expect(checkLevelCompatibility("BEGINNER", "ADVANCED")).toBe("INCOMPATIBLE");
  });

  // ---- INTERMEDIATE rider ----

  it("INTERMEDIATE binici + BEGINNER at = COMPATIBLE", () => {
    expect(checkLevelCompatibility("INTERMEDIATE", "BEGINNER")).toBe("COMPATIBLE");
  });

  it("INTERMEDIATE binici + INTERMEDIATE at = COMPATIBLE", () => {
    expect(checkLevelCompatibility("INTERMEDIATE", "INTERMEDIATE")).toBe("COMPATIBLE");
  });

  it("INTERMEDIATE binici + ADVANCED at = CONDITIONAL", () => {
    expect(checkLevelCompatibility("INTERMEDIATE", "ADVANCED")).toBe("CONDITIONAL");
  });

  // ---- ADVANCED rider ----

  it("ADVANCED binici + BEGINNER at = COMPATIBLE", () => {
    expect(checkLevelCompatibility("ADVANCED", "BEGINNER")).toBe("COMPATIBLE");
  });

  it("ADVANCED binici + INTERMEDIATE at = COMPATIBLE", () => {
    expect(checkLevelCompatibility("ADVANCED", "INTERMEDIATE")).toBe("COMPATIBLE");
  });

  it("ADVANCED binici + ADVANCED at = COMPATIBLE", () => {
    expect(checkLevelCompatibility("ADVANCED", "ADVANCED")).toBe("COMPATIBLE");
  });
});
