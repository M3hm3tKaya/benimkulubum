import { describe, it, expect } from "vitest";
import {
  checkArenaCapacity,
  checkHorseConflict,
  checkRiderConflict,
} from "@/components/appointments/conflict-checker";
import type { Appointment } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Yardimci: Test icin randevu nesnesi olusturur
// ---------------------------------------------------------------------------

function makeAppointment(
  overrides: Partial<Appointment> & {
    horseId?: string;
    riderId?: string;
    arenaId?: string;
    startTime?: string;
    endTime?: string;
    date?: Date;
    status?: Appointment["status"];
  }
): Appointment {
  const now = new Date();
  return {
    id: "apt-1",
    clubId: "club-1",
    type: "LESSON",
    status: "CONFIRMED",
    date: now,
    startTime: "10:00",
    endTime: "11:00",
    durationMinutes: 60,
    arenaId: "arena-1",
    horseId: "horse-1",
    riderId: "rider-1",
    createdAt: now,
    ...overrides,
  };
}

/**
 * Belirli bir saat:dakika icin bugunun Date nesnesini dondurur.
 */
function todayAt(hours: number, minutes: number): Date {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
}

// ---------------------------------------------------------------------------
// Arena Kapasite Kontrolleri
// ---------------------------------------------------------------------------

describe("checkArenaCapacity", () => {
  it("kapasite altindayken available: true dondurur", () => {
    const existing: Appointment[] = [
      makeAppointment({
        arenaId: "arena-1",
        startTime: "10:00",
        endTime: "11:00",
      }),
    ];

    const result = checkArenaCapacity(
      "arena-1",
      todayAt(10, 0),
      todayAt(11, 0),
      existing,
      3 // kapasite 3, mevcut 1
    );

    expect(result.available).toBe(true);
    expect(result.currentCount).toBe(1);
    expect(result.maxCapacity).toBe(3);
  });

  it("kapasite doluyken available: false dondurur", () => {
    const existing: Appointment[] = [
      makeAppointment({
        id: "apt-1",
        arenaId: "arena-1",
        startTime: "10:00",
        endTime: "11:00",
      }),
      makeAppointment({
        id: "apt-2",
        arenaId: "arena-1",
        startTime: "10:00",
        endTime: "11:00",
      }),
    ];

    const result = checkArenaCapacity(
      "arena-1",
      todayAt(10, 0),
      todayAt(11, 0),
      existing,
      2 // kapasite 2, mevcut 2
    );

    expect(result.available).toBe(false);
    expect(result.currentCount).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// At Cakisma Kontrolleri
// ---------------------------------------------------------------------------

describe("checkHorseConflict", () => {
  it("zaman cakismasi oldugunda hasConflict: true dondurur", () => {
    const existing: Appointment[] = [
      makeAppointment({
        horseId: "horse-1",
        startTime: "10:00",
        endTime: "11:00",
      }),
    ];

    const result = checkHorseConflict(
      "horse-1",
      todayAt(10, 30),
      todayAt(11, 30),
      existing
    );

    expect(result.hasConflict).toBe(true);
    expect(result.conflictingAppointment).toBeDefined();
  });

  it("cakismayan saatler icin hasConflict: false dondurur", () => {
    const existing: Appointment[] = [
      makeAppointment({
        horseId: "horse-1",
        startTime: "10:00",
        endTime: "11:00",
      }),
    ];

    const result = checkHorseConflict(
      "horse-1",
      todayAt(11, 0),
      todayAt(12, 0),
      existing
    );

    expect(result.hasConflict).toBe(false);
    expect(result.conflictingAppointment).toBeUndefined();
  });

  it("farkli at icin cakisma raporlamaz", () => {
    const existing: Appointment[] = [
      makeAppointment({
        horseId: "horse-2",
        startTime: "10:00",
        endTime: "11:00",
      }),
    ];

    const result = checkHorseConflict(
      "horse-1",
      todayAt(10, 0),
      todayAt(11, 0),
      existing
    );

    expect(result.hasConflict).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Binici Cakisma Kontrolleri
// ---------------------------------------------------------------------------

describe("checkRiderConflict", () => {
  it("zaman cakismasi oldugunda hasConflict: true dondurur", () => {
    const existing: Appointment[] = [
      makeAppointment({
        riderId: "rider-1",
        startTime: "14:00",
        endTime: "15:00",
      }),
    ];

    const result = checkRiderConflict(
      "rider-1",
      todayAt(14, 30),
      todayAt(15, 30),
      existing
    );

    expect(result.hasConflict).toBe(true);
    expect(result.conflictingAppointment).toBeDefined();
  });

  it("iptal edilmis randevulari atlar", () => {
    const existing: Appointment[] = [
      makeAppointment({
        riderId: "rider-1",
        startTime: "14:00",
        endTime: "15:00",
        status: "CANCELLED",
      }),
    ];

    const result = checkRiderConflict(
      "rider-1",
      todayAt(14, 30),
      todayAt(15, 30),
      existing
    );

    expect(result.hasConflict).toBe(false);
  });

  it("cakismayan saatler icin hasConflict: false dondurur", () => {
    const existing: Appointment[] = [
      makeAppointment({
        riderId: "rider-1",
        startTime: "08:00",
        endTime: "09:00",
      }),
    ];

    const result = checkRiderConflict(
      "rider-1",
      todayAt(10, 0),
      todayAt(11, 0),
      existing
    );

    expect(result.hasConflict).toBe(false);
  });
});
