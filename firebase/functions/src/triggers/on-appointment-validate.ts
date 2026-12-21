/**
 * Cloud Function Trigger: onAppointmentValidate
 *
 * Validates newly created appointments server-side to prevent conflicts
 * caused by race conditions (e.g., two users booking the same slot simultaneously).
 *
 * Checks:
 *   1. Arena capacity — no more than arena.capacity overlapping appointments
 *   2. Horse conflict — same horse can't be in two places at once
 *   3. Rider conflict — same rider can't have overlapping appointments
 *   4. Trainer conflict — same trainer can't have overlapping appointments
 *
 * If validation fails, the appointment is cancelled with a reason.
 *
 * Trigger path: clubs/{clubId}/appointments/{appointmentId}
 */

import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function rangesOverlap(
  s1: number,
  e1: number,
  s2: number,
  e2: number
): boolean {
  return s1 < e2 && s2 < e1;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function toDate(val: unknown): Date {
  if (val instanceof Date) return val;
  if (typeof val === "string") return new Date(val);
  if (val && typeof val === "object" && "toDate" in val) {
    return (val as { toDate: () => Date }).toDate();
  }
  return new Date();
}

// ---------------------------------------------------------------------------
// Cloud Function
// ---------------------------------------------------------------------------

export const onAppointmentValidate = onDocumentCreated(
  "clubs/{clubId}/appointments/{appointmentId}",
  async (event) => {
    const db = getFirestore();

    const data = event.data?.data();
    if (!data) return;

    // Skip if already cancelled
    if (data.status === "CANCELLED") return;

    const clubId = event.params.clubId;
    const appointmentId = event.params.appointmentId;

    const arenaId: string = data.arenaId ?? "";
    const horseId: string = data.horseId ?? "";
    const riderId: string = data.riderId ?? "";
    const trainerId: string = data.trainerId ?? "";
    const startTime: string = data.startTime ?? "09:00";
    const endTime: string = data.endTime ?? "10:00";
    const aptDate = toDate(data.date);

    const startMin = timeToMinutes(startTime);
    const endMin = timeToMinutes(endTime);

    const reasons: string[] = [];

    // Query all non-cancelled appointments for the same day in this club
    const aptsRef = db.collection(`clubs/${clubId}/appointments`);

    try {
      // Get all appointments for date range (we filter in memory for simplicity)
      const snapshot = await aptsRef
        .where("status", "in", ["PENDING", "CONFIRMED"])
        .get();

      const conflicting = snapshot.docs.filter((doc) => {
        if (doc.id === appointmentId) return false;
        const d = doc.data();
        const dDate = toDate(d.date);
        if (!isSameDay(dDate, aptDate)) return false;
        const dStart = timeToMinutes(d.startTime ?? "");
        const dEnd = timeToMinutes(d.endTime ?? "");
        return rangesOverlap(startMin, endMin, dStart, dEnd);
      });

      // 1. Arena capacity check
      if (arenaId) {
        const arenaOverlaps = conflicting.filter(
          (doc) => doc.data().arenaId === arenaId
        );

        // Get arena capacity
        let arenaCapacity = 1;
        try {
          const arenaDoc = await db
            .doc(`clubs/${clubId}/arenas/${arenaId}`)
            .get();
          if (arenaDoc.exists) {
            arenaCapacity = (arenaDoc.data()?.capacity as number) || 1;
          }
        } catch {
          // Default to 1
        }

        if (arenaOverlaps.length >= arenaCapacity) {
          reasons.push(
            `Arena kapasitesi dolu (${arenaOverlaps.length}/${arenaCapacity})`
          );
        }
      }

      // 2. Horse conflict
      if (horseId) {
        const horseConflict = conflicting.find(
          (doc) => doc.data().horseId === horseId
        );
        if (horseConflict) {
          reasons.push("At baska bir randevuda mesgul");
        }
      }

      // 3. Rider conflict
      if (riderId) {
        const riderConflict = conflicting.find(
          (doc) => doc.data().riderId === riderId
        );
        if (riderConflict) {
          reasons.push("Binici ayni saatte baska bir randevusu var");
        }
      }

      // 4. Trainer conflict
      if (trainerId) {
        const trainerConflict = conflicting.find(
          (doc) => doc.data().trainerId === trainerId
        );
        if (trainerConflict) {
          reasons.push("Antrenor ayni saatte baska bir dersi var");
        }
      }

      // If any validation failed, cancel the appointment
      if (reasons.length > 0) {
        const cancelReason = `Sunucu dogrulamasi: ${reasons.join(", ")}`;

        await db
          .doc(`clubs/${clubId}/appointments/${appointmentId}`)
          .update({
            status: "CANCELLED",
            cancelReason,
            cancelledBy: "system",
            updatedAt: FieldValue.serverTimestamp(),
          });

        // Create notification for the rider
        if (riderId) {
          try {
            await db.collection(`clubs/${clubId}/notifications`).add({
              userId: riderId,
              clubId,
              type: "APPOINTMENT_REJECTED",
              title: "Randevunuz olusturulamadi",
              message: cancelReason,
              isRead: false,
              createdAt: FieldValue.serverTimestamp(),
            });
          } catch (err) {
            console.error("Error creating rejection notification:", err);
          }
        }

        console.log(
          `Appointment ${appointmentId} cancelled by server validation: ${cancelReason}`
        );
      }
    } catch (err) {
      console.error("Error in appointment validation:", err);
    }
  }
);
