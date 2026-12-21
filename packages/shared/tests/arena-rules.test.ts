import { describe, it, expect } from "vitest";
import { checkArenaCoexistence } from "../utils/arena-rules";
import type { ArenaCoexistenceRules } from "../utils/arena-rules";

const RULES: ArenaCoexistenceRules = {
  blockStallionMareMix: true,
  levelMixPolicy: "WARN",
};

describe("checkArenaCoexistence - aygir/kisrak karisimi", () => {
  it("aygir ve kisrak ayni manejde BLOCK doner", () => {
    const result = checkArenaCoexistence(
      { horseGender: "stallion", riderLevel: "ADVANCED" },
      [{ horseGender: "mare", horseName: "Yildiz", riderLevel: "ADVANCED" }],
      RULES
    );
    expect(result.severity).toBe("BLOCK");
    expect(result.reasons[0]).toContain("Yildiz");
  });

  it("kisrak girerken manejde aygir varsa BLOCK doner", () => {
    const result = checkArenaCoexistence(
      { horseGender: "mare" },
      [{ horseGender: "stallion" }],
      RULES
    );
    expect(result.severity).toBe("BLOCK");
  });

  it("igdis ile kisrak sorunsuz", () => {
    const result = checkArenaCoexistence(
      { horseGender: "gelding" },
      [{ horseGender: "mare" }],
      RULES
    );
    expect(result.severity).toBe("OK");
  });

  it("kural kapaliysa aygir+kisrak serbest", () => {
    const result = checkArenaCoexistence(
      { horseGender: "stallion" },
      [{ horseGender: "mare" }],
      { blockStallionMareMix: false, levelMixPolicy: "ALLOW" }
    );
    expect(result.severity).toBe("OK");
  });
});

describe("checkArenaCoexistence - seviye karisimi", () => {
  it("BEGINNER ile ADVANCED ayni manejde WARN doner (politika WARN)", () => {
    const result = checkArenaCoexistence(
      { riderLevel: "BEGINNER" },
      [{ riderLevel: "ADVANCED" }],
      RULES
    );
    expect(result.severity).toBe("WARN");
    expect(result.reasons.length).toBe(1);
  });

  it("politika BLOCK ise BLOCK doner", () => {
    const result = checkArenaCoexistence(
      { riderLevel: "ADVANCED" },
      [{ riderLevel: "BEGINNER" }],
      { blockStallionMareMix: true, levelMixPolicy: "BLOCK" }
    );
    expect(result.severity).toBe("BLOCK");
  });

  it("politika ALLOW ise OK doner", () => {
    const result = checkArenaCoexistence(
      { riderLevel: "BEGINNER" },
      [{ riderLevel: "ADVANCED" }],
      { blockStallionMareMix: true, levelMixPolicy: "ALLOW" }
    );
    expect(result.severity).toBe("OK");
  });

  it("BEGINNER ile INTERMEDIATE sorunsuz (fark 1 seviye)", () => {
    const result = checkArenaCoexistence(
      { riderLevel: "BEGINNER" },
      [{ riderLevel: "INTERMEDIATE" }],
      RULES
    );
    expect(result.severity).toBe("OK");
  });

  it("bos manejde her zaman OK", () => {
    const result = checkArenaCoexistence(
      { horseGender: "stallion", riderLevel: "BEGINNER" },
      [],
      RULES
    );
    expect(result.severity).toBe("OK");
  });

  it("hem cinsiyet hem seviye ihlali varsa BLOCK ve iki neden doner", () => {
    const result = checkArenaCoexistence(
      { horseGender: "stallion", riderLevel: "BEGINNER" },
      [{ horseGender: "mare", riderLevel: "ADVANCED" }],
      RULES
    );
    expect(result.severity).toBe("BLOCK");
    expect(result.reasons.length).toBe(2);
  });
});
