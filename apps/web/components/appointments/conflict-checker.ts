// ============================================================================
// BenimKulubum - Appointment Conflict Checker Utilities
// ============================================================================

import type { Appointment, AppointmentType } from "@benimkulubum/shared";
import { toSafeDate, safeTimeToMinutes } from "@/lib/date-utils";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Parse an "HH:MM" time string into total minutes from midnight.
 */
function timeToMinutes(time: unknown): number {
  return safeTimeToMinutes(time);
}

/**
 * Build a comparable start/end pair in minutes for one appointment,
 * anchored to its date.
 */
function getAppointmentRange(apt: Appointment): {
  dateKey: string;
  startMin: number;
  endMin: number;
} {
  const d = toSafeDate(apt.date);
  const dateKey = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  return {
    dateKey,
    startMin: timeToMinutes(apt.startTime),
    endMin: timeToMinutes(apt.endTime),
  };
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function rangesOverlap(
  s1: number,
  e1: number,
  s2: number,
  e2: number
): boolean {
  return s1 < e2 && s2 < e1;
}

// ---------------------------------------------------------------------------
// Arena Capacity Check
// ---------------------------------------------------------------------------

/**
 * Check whether an arena still has room at the given time window.
 *
 * @param arenaId          - The arena to check
 * @param startTime        - Requested start (Date used for the day, plus
 *                           `startTimeStr` for the hour)
 * @param endTime          - Requested end (same convention)
 * @param existingAppointments - All existing appointments to compare
 * @param arenaCapacity    - Max concurrent appointments in this arena
 */
export function checkArenaCapacity(
  arenaId: string,
  startTime: Date,
  endTime: Date,
  existingAppointments: Appointment[],
  arenaCapacity: number
): { available: boolean; currentCount: number; maxCapacity: number } {
  const reqStartMin =
    startTime.getHours() * 60 + startTime.getMinutes();
  const reqEndMin = endTime.getHours() * 60 + endTime.getMinutes();

  const overlapping = existingAppointments.filter((apt) => {
    if (apt.arenaId !== arenaId) return false;
    if (apt.status === "CANCELLED") return false;
    if (!isSameDay(toSafeDate(apt.date), startTime)) return false;

    const { startMin, endMin } = getAppointmentRange(apt);
    return rangesOverlap(reqStartMin, reqEndMin, startMin, endMin);
  });

  return {
    available: overlapping.length < arenaCapacity,
    currentCount: overlapping.length,
    maxCapacity: arenaCapacity,
  };
}

// ---------------------------------------------------------------------------
// Horse Conflict Check
// ---------------------------------------------------------------------------

/**
 * Check whether a horse is already booked in the given time window.
 */
export function checkHorseConflict(
  horseId: string,
  startTime: Date,
  endTime: Date,
  existingAppointments: Appointment[]
): { hasConflict: boolean; conflictingAppointment?: Appointment } {
  const reqStartMin =
    startTime.getHours() * 60 + startTime.getMinutes();
  const reqEndMin = endTime.getHours() * 60 + endTime.getMinutes();

  const conflict = existingAppointments.find((apt) => {
    if (apt.horseId !== horseId) return false;
    if (apt.status === "CANCELLED") return false;
    if (!isSameDay(toSafeDate(apt.date), startTime)) return false;

    const { startMin, endMin } = getAppointmentRange(apt);
    return rangesOverlap(reqStartMin, reqEndMin, startMin, endMin);
  });

  return {
    hasConflict: !!conflict,
    conflictingAppointment: conflict,
  };
}

// ---------------------------------------------------------------------------
// Rider Conflict Check
// ---------------------------------------------------------------------------

/**
 * Check whether a rider already has an appointment in the given time window.
 */
export function checkRiderConflict(
  riderId: string,
  startTime: Date,
  endTime: Date,
  existingAppointments: Appointment[]
): { hasConflict: boolean; conflictingAppointment?: Appointment } {
  const reqStartMin =
    startTime.getHours() * 60 + startTime.getMinutes();
  const reqEndMin = endTime.getHours() * 60 + endTime.getMinutes();

  const conflict = existingAppointments.find((apt) => {
    if (apt.riderId !== riderId) return false;
    if (apt.status === "CANCELLED") return false;
    if (!isSameDay(toSafeDate(apt.date), startTime)) return false;

    const { startMin, endMin } = getAppointmentRange(apt);
    return rangesOverlap(reqStartMin, reqEndMin, startMin, endMin);
  });

  return {
    hasConflict: !!conflict,
    conflictingAppointment: conflict,
  };
}

// ---------------------------------------------------------------------------
// Trainer Conflict Check
// ---------------------------------------------------------------------------

/**
 * Check whether a trainer is already booked in the given time window.
 * Returns no conflict if trainerId is empty (trainer is optional).
 */
export function checkTrainerConflict(
  trainerId: string,
  startTime: Date,
  endTime: Date,
  existingAppointments: Appointment[]
): { hasConflict: boolean; conflictingAppointment?: Appointment } {
  if (!trainerId) return { hasConflict: false };

  const reqStartMin =
    startTime.getHours() * 60 + startTime.getMinutes();
  const reqEndMin = endTime.getHours() * 60 + endTime.getMinutes();

  const conflict = existingAppointments.find((apt) => {
    if (apt.trainerId !== trainerId) return false;
    if (apt.status === "CANCELLED") return false;
    if (!isSameDay(toSafeDate(apt.date), startTime)) return false;

    const { startMin, endMin } = getAppointmentRange(apt);
    return rangesOverlap(reqStartMin, reqEndMin, startMin, endMin);
  });

  return {
    hasConflict: !!conflict,
    conflictingAppointment: conflict,
  };
}

// ---------------------------------------------------------------------------
// Time Slot Priority Check
// ---------------------------------------------------------------------------

/**
 * Check whether a given appointment type is allowed / prioritised at the
 * requested time, based on club-wide priority windows.
 *
 * @param time         - The requested start time
 * @param type         - The appointment type the user wants to create
 * @param clubSettings - Priority windows for owner rides and lessons
 */
export function checkTimeSlotPriority(
  time: Date,
  type: AppointmentType,
  clubSettings: {
    ownerPriority: { start: string; end: string };
    lessonPriority: { start: string; end: string };
  },
  isOwner?: boolean
): { isAllowed: boolean; warning?: string } {
  const mins = time.getHours() * 60 + time.getMinutes();

  const ownerStart = timeToMinutes(clubSettings.ownerPriority.start);
  const ownerEnd = timeToMinutes(clubSettings.ownerPriority.end);
  const lessonStart = timeToMinutes(clubSettings.lessonPriority.start);
  const lessonEnd = timeToMinutes(clubSettings.lessonPriority.end);

  // Owner priority window: hard block for non-owners
  if (mins >= ownerStart && mins < ownerEnd) {
    if (!isOwner && type !== "OWNER_RIDE") {
      return {
        isAllowed: false,
        warning:
          "Bu saat dilimi sahip binisleri icin ayrilmistir. At sahibi olmayan uyeler bu saatte randevu alamaz.",
      };
    }
  }

  // If we are inside the lesson-priority window but the type is not LESSON
  if (
    mins >= lessonStart &&
    mins < lessonEnd &&
    type !== "LESSON" &&
    type !== "TRAINING" &&
    type !== "OWNER_RIDE"
  ) {
    return {
      isAllowed: true,
      warning:
        "Bu saat dilimi dersler icin oncelikli olarak ayrilmistir. Yine de devam edebilirsiniz.",
    };
  }

  return { isAllowed: true };
}
