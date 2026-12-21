// ============================================================================
// BenimKulubum - Time Slot Generation Helper
// ============================================================================

/**
 * Generate an array of time slot strings (e.g. ["07:00", "07:30", ...])
 * between `start` and `end` (inclusive of start, up to end).
 *
 * @param start - Start time in "HH:MM" format (default "07:00")
 * @param end - End time in "HH:MM" format (default "20:30")
 * @param intervalMinutes - Interval between slots in minutes (default 30)
 * @returns Array of "HH:MM" strings
 */
export function generateTimeSlots(
  start = "07:00",
  end = "20:30",
  intervalMinutes = 30
): string[] {
  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);
  const startTotal = startH * 60 + startM;
  const endTotal = endH * 60 + endM;
  const slots: string[] = [];

  for (let t = startTotal; t <= endTotal; t += intervalMinutes) {
    const h = Math.floor(t / 60);
    const m = t % 60;
    slots.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  }

  return slots;
}
