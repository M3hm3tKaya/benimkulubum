/**
 * Cloud Function Scheduled Job: appointmentReminders
 *
 * Runs every hour (Europe/Istanbul timezone).
 *
 * Responsibilities:
 *   1. Find appointments starting in the next 24 hours that have not been
 *      reminded yet (24h reminder). Send a reminder to the rider:
 *      "Yarin {time} tarihinde {arena} manejinde dersiniz var"
 *
 *   2. Find appointments starting in the next 2 hours that have not received
 *      a short reminder yet. Send a reminder to the rider:
 *      "{time}'de dersiniz basliyor"
 *
 * Uses the shared sendNotification utility for creating Firestore documents
 * and sending FCM push notifications.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { sendNotification } from "../utils/send-notification";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function addHours(date: Date, hours: number): Date {
  const result = new Date(date);
  result.setTime(result.getTime() + hours * 60 * 60 * 1000);
  return result;
}

/**
 * Combine a Firestore date field (Timestamp, Date, or string) with a
 * "HH:MM" time string into a JS Date.
 */
function combineDateAndTime(
  dateValue: FirebaseFirestore.Timestamp | Date | string,
  timeStr: string
): Date {
  let baseDate: Date;

  if (dateValue instanceof Date) {
    baseDate = new Date(dateValue);
  } else if (typeof dateValue === "string") {
    baseDate = new Date(dateValue);
  } else {
    // Firestore Timestamp
    baseDate = dateValue.toDate();
  }

  const [hours, minutes] = timeStr.split(":").map(Number);
  baseDate.setHours(hours, minutes, 0, 0);
  return baseDate;
}

// ---------------------------------------------------------------------------
// Scheduled Cloud Function
// ---------------------------------------------------------------------------

export const appointmentReminders = onSchedule(
  {
    schedule: "every 1 hours",
    timeZone: "Europe/Istanbul",
    retryCount: 1,
  },
  async () => {
    const db = getFirestore();
    const now = new Date();
    const twentyFourHoursFromNow = addHours(now, 24);

    // -----------------------------------------------------------------------
    // 1. Fetch all active clubs
    // -----------------------------------------------------------------------

    const clubsSnapshot = await db
      .collection("clubs")
      .where("isActive", "==", true)
      .get();

    if (clubsSnapshot.empty) {
      console.log("No active clubs found. Exiting.");
      return;
    }

    let total24hReminders = 0;
    let total2hReminders = 0;

    for (const clubDoc of clubsSnapshot.docs) {
      const clubId = clubDoc.id;

      // -------------------------------------------------------------------
      // Query appointments with status CONFIRMED that start between now
      // and 24 hours from now.
      // -------------------------------------------------------------------

      const appointmentsSnapshot = await db
        .collection(`clubs/${clubId}/appointments`)
        .where("status", "==", "CONFIRMED")
        .where("date", ">=", now)
        .where("date", "<=", twentyFourHoursFromNow)
        .get();

      if (appointmentsSnapshot.empty) {
        continue;
      }

      for (const appointmentDoc of appointmentsSnapshot.docs) {
        const data = appointmentDoc.data();
        const appointmentId = appointmentDoc.id;

        const riderId: string = data.riderId ?? data.memberId ?? "";
        const arenaName: string = data.arenaName ?? "manej";
        const startTime: string = data.startTime ?? "09:00";
        const appointmentDate = data.date;

        if (!riderId) {
          continue;
        }

        // Compute the actual start datetime
        const startDateTime = combineDateAndTime(appointmentDate, startTime);

        // Skip appointments that have already started
        if (startDateTime.getTime() <= now.getTime()) {
          continue;
        }

        const hoursUntilStart =
          (startDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);

        // -----------------------------------------------------------------
        // 2-hour reminder
        // -----------------------------------------------------------------

        if (
          hoursUntilStart <= 2 &&
          !data.reminded2h
        ) {
          await sendNotification({
            clubId,
            userId: riderId,
            title: "Ders Hatirlatma",
            body: `${startTime}'de dersiniz basliyor`,
            type: "appointment",
            data: {
              entityType: "appointment",
              entityId: appointmentId,
            },
            link: `/member/appointments`,
          });

          // Mark as reminded
          await db
            .collection(`clubs/${clubId}/appointments`)
            .doc(appointmentId)
            .update({
              reminded2h: true,
              updatedAt: FieldValue.serverTimestamp(),
            });

          total2hReminders++;
        }

        // -----------------------------------------------------------------
        // 24-hour reminder (only if not within the 2-hour window already)
        // -----------------------------------------------------------------

        if (
          hoursUntilStart > 2 &&
          hoursUntilStart <= 24 &&
          !data.reminded24h
        ) {
          await sendNotification({
            clubId,
            userId: riderId,
            title: "Yarin Ders Hatirlatma",
            body: `Yarin ${startTime} tarihinde ${arenaName} manejinde dersiniz var`,
            type: "appointment",
            data: {
              entityType: "appointment",
              entityId: appointmentId,
            },
            link: `/member/appointments`,
          });

          // Mark as reminded
          await db
            .collection(`clubs/${clubId}/appointments`)
            .doc(appointmentId)
            .update({
              reminded24h: true,
              updatedAt: FieldValue.serverTimestamp(),
            });

          total24hReminders++;
        }
      }
    }

    console.log(
      `Appointment reminders complete. 24h reminders: ${total24hReminders}, 2h reminders: ${total2hReminders}.`
    );
  }
);
