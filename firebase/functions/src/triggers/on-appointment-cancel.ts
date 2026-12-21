/**
 * Cloud Function Trigger: onAppointmentCancel
 *
 * When an appointment status changes to CANCELLED, this function automatically
 * marks related groom tasks (PENDING/IN_PROGRESS) as SKIPPED.
 *
 * It also notifies users who have the cancelled appointment's horse in their
 * preferredHorseIds list (excluding the rider of the cancelled appointment)
 * that the horse's time slot is now available.
 *
 * Trigger path: clubs/{clubId}/appointments/{appointmentId}
 */

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { getFirestore } from "firebase-admin/firestore";
import { sendNotificationToMany } from "../utils/send-notification";

export const onAppointmentCancel = onDocumentUpdated(
  "clubs/{clubId}/appointments/{appointmentId}",
  async (event) => {
    const db = getFirestore();

    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();

    if (!beforeData || !afterData) {
      return;
    }

    // Only proceed when status changes TO "CANCELLED"
    if (
      beforeData.status === afterData.status ||
      afterData.status !== "CANCELLED"
    ) {
      return;
    }

    const clubId = event.params.clubId;
    const appointmentId = event.params.appointmentId;

    // Find related groom tasks for this appointment
    const tasksRef = db.collection(`clubs/${clubId}/tasks`);

    try {
      const snapshot = await tasksRef
        .where("appointmentId", "==", appointmentId)
        .where("status", "in", ["PENDING", "IN_PROGRESS"])
        .get();

      if (snapshot.empty) {
        console.log(
          `No pending tasks found for cancelled appointment ${appointmentId}`
        );
      } else {
        const batch = db.batch();

        snapshot.docs.forEach((doc) => {
          batch.update(doc.ref, {
            status: "SKIPPED",
            notes: "Randevu iptal edildi",
            updatedAt: new Date(),
          });
        });

        await batch.commit();

        console.log(
          `Marked ${snapshot.size} task(s) as SKIPPED for cancelled appointment ${appointmentId}`
        );
      }
    } catch (err) {
      console.error("Error updating tasks for cancelled appointment:", err);
    }

    // -------------------------------------------------------------------------
    // Notify users who prefer this horse that the time slot is now available
    // -------------------------------------------------------------------------

    const horseId: string = afterData.horseId ?? "";
    const riderId: string = afterData.riderId ?? "";
    const startTime: string = afterData.startTime ?? "";

    if (!horseId) {
      return;
    }

    try {
      // Resolve horse name (fallback label if the horse document is missing)
      let horseName = "Tercih ettiginiz at";

      try {
        const horseDoc = await db.doc(`clubs/${clubId}/horses/${horseId}`).get();
        const horseData = horseDoc.data();

        if (horseData?.name) {
          horseName = horseData.name;
        }
      } catch (err) {
        console.error("Error reading horse document:", err);
      }

      // Find users in this club that have this horse in their preferred list
      const usersSnapshot = await db
        .collection("users")
        .where("clubId", "==", clubId)
        .where("preferredHorseIds", "array-contains", horseId)
        .get();

      const recipientIds = usersSnapshot.docs
        .map((doc) => doc.id)
        .filter((id) => id !== riderId);

      if (recipientIds.length === 0) {
        console.log(
          `No users with preferred horse ${horseId} for cancelled appointment ${appointmentId}`
        );
        return;
      }

      await sendNotificationToMany(clubId, recipientIds, {
        type: "appointment",
        title: "Tercih ettiginiz at bosaldi",
        body: `${startTime} saatinde ${horseName} icin randevu iptal edildi, saat artik musait.`,
        data: { entityType: "appointment", entityId: appointmentId },
        link: "/member",
      });

      console.log(
        `Sent ${recipientIds.length} preferred-horse notification(s) for cancelled appointment ${appointmentId} (horse: ${horseName})`
      );
    } catch (err) {
      console.error(
        "Error sending preferred-horse notifications for cancelled appointment:",
        err
      );
    }
  }
);
