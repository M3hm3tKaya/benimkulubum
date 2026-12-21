// ============================================================================
// BenimKulubum - Conflict Adapter
// Converts member booking dialog's ExistingAppointment format to the
// conflict-checker's Appointment format.
// ============================================================================

import type { Appointment, AppointmentType, AppointmentStatus } from "@benimkulubum/shared";
import type { ExistingAppointment } from "./member-booking-dialog";

/**
 * Build a Date object from a date (Date) and a "HH:MM" time string.
 */
export function buildDateTime(date: Date, timeStr: string): Date {
  const [h, m] = timeStr.split(":").map(Number);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
}

/**
 * Convert ExistingAppointment[] (string-based dates) to Appointment[] (Date-based)
 * suitable for conflict-checker functions.
 */
export function toConflictCheckerFormat(apts: ExistingAppointment[]): Appointment[] {
  return apts.map((a, idx) => {
    const dateParts = a.date.split("-").map(Number);
    const dateObj = dateParts.length === 3
      ? new Date(dateParts[0], dateParts[1] - 1, dateParts[2])
      : new Date();

    return {
      id: `existing-${idx}`,
      clubId: "",
      type: "LESSON" as AppointmentType,
      status: "CONFIRMED" as AppointmentStatus,
      date: dateObj,
      startTime: a.startTime,
      endTime: a.endTime,
      durationMinutes: a.durationMinutes || 60,
      arenaId: a.arenaId,
      horseId: a.horseId,
      riderId: a.riderId || "",
      trainerId: a.trainerId || "",
      createdAt: new Date(),
    };
  });
}
