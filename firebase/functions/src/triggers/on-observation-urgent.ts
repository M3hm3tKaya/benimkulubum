/**
 * Cloud Function Trigger: onObservationUrgent
 *
 * When a new observation document is created with flag "URGENT", this function
 * automatically sends a notification to all ADMIN and TRAINER users in the club.
 *
 * Trigger path: clubs/{clubId}/observations/{observationId}
 */

import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// ---------------------------------------------------------------------------
// Cloud Function
// ---------------------------------------------------------------------------

export const onObservationUrgent = onDocumentCreated(
  "clubs/{clubId}/observations/{observationId}",
  async (event) => {
    const db = getFirestore();

    const data = event.data?.data();
    if (!data) {
      return;
    }

    // Only proceed if the observation flag is URGENT
    if (data.flag !== "URGENT") {
      return;
    }

    const clubId = event.params.clubId;
    const observationId = event.params.observationId;

    const horseName: string = data.horseName ?? "Bilinmeyen At";
    const groomName: string = data.groomName ?? "Seyis";
    const appetite: string = data.appetite ?? "";
    const behavior: string = data.behavior ?? "";
    const lameness: boolean = data.lameness ?? false;
    const wounds: boolean = data.wounds ?? false;
    const notes: string = data.notes ?? "";

    // -----------------------------------------------------------------------
    // Build notification summary
    // -----------------------------------------------------------------------

    const summaryParts: string[] = [];

    if (appetite === "none") {
      summaryParts.push("yem yemiyor");
    } else if (appetite === "reduced") {
      summaryParts.push("istah azalmis");
    }

    if (behavior === "aggressive") {
      summaryParts.push("saldirgan davranis");
    } else if (behavior === "lethargic") {
      summaryParts.push("hareketsiz");
    } else if (behavior === "restless") {
      summaryParts.push("huzursuz");
    }

    if (lameness) {
      summaryParts.push("topallama mevcut");
    }

    if (wounds) {
      summaryParts.push("yara tespit edildi");
    }

    const summary =
      summaryParts.length > 0
        ? summaryParts.join(", ")
        : "acil gozlem bildirimi";

    const notificationBody = `${horseName}: ${summary}.${notes ? ` Not: ${notes}` : ""} (Bildiren: ${groomName})`;

    // -----------------------------------------------------------------------
    // Find all ADMIN and TRAINER users in this club
    // -----------------------------------------------------------------------

    let recipientIds: string[] = [];

    try {
      const adminsSnapshot = await db
        .collection("users")
        .where("clubId", "==", clubId)
        .where("role", "in", ["ADMIN", "TRAINER"])
        .where("isActive", "==", true)
        .get();

      recipientIds = adminsSnapshot.docs.map((doc) => doc.id);
    } catch (err) {
      console.error("Error finding admin/trainer users:", err);
      return;
    }

    if (recipientIds.length === 0) {
      console.log(
        `No ADMIN/TRAINER users found for club ${clubId}. Skipping notification.`
      );
      return;
    }

    // -----------------------------------------------------------------------
    // Create notification documents for each recipient
    // -----------------------------------------------------------------------

    const notificationsRef = db.collection(`clubs/${clubId}/notifications`);
    const now = FieldValue.serverTimestamp();

    const batch = db.batch();

    for (const recipientId of recipientIds) {
      const notifRef = notificationsRef.doc();
      batch.set(notifRef, {
        id: notifRef.id,
        clubId,
        recipientId,
        type: "health",
        title: "Acil Gozlem Bildirimi",
        body: notificationBody,
        observationId,
        horseId: data.horseId ?? "",
        horseName,
        flag: "URGENT",
        read: false,
        createdAt: now,
      });
    }

    try {
      await batch.commit();
      console.log(
        `Created ${recipientIds.length} urgent notification(s) for observation ${observationId} ` +
          `(horse: ${horseName}, club: ${clubId})`
      );
    } catch (err) {
      console.error("Error creating urgent notifications:", err);
    }
  }
);
