/**
 * Cloud Function Trigger: onStockLow
 *
 * When a stock item document is updated and the currentQuantity drops below
 * the minimumQuantity (and it was NOT already below before the update),
 * this function creates a notification for all ADMIN users in the club.
 *
 * Trigger path: clubs/{clubId}/stockItems/{itemId}
 */

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// ---------------------------------------------------------------------------
// Cloud Function
// ---------------------------------------------------------------------------

export const onStockLow = onDocumentUpdated(
  "clubs/{clubId}/stockItems/{itemId}",
  async (event) => {
    const db = getFirestore();

    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();

    if (!beforeData || !afterData) {
      return;
    }

    const beforeQty: number = beforeData.currentQuantity ?? 0;
    const afterQty: number = afterData.currentQuantity ?? 0;
    const minQty: number = afterData.minimumQuantity ?? 0;

    // Only proceed if currentQuantity just dropped below minimumQuantity
    // (it was at or above min before, and is now below)
    const wasBelowBefore = beforeQty < minQty;
    const isBelowNow = afterQty < minQty;

    if (wasBelowBefore || !isBelowNow) {
      return;
    }

    const clubId = event.params.clubId;
    const itemId = event.params.itemId;
    const itemName: string = afterData.name ?? "Bilinmeyen Urun";
    const unit: string = afterData.unit ?? "";

    // -----------------------------------------------------------------------
    // Find all ADMIN users in this club
    // -----------------------------------------------------------------------

    let recipientIds: string[] = [];

    try {
      const adminsSnapshot = await db
        .collection("users")
        .where("clubId", "==", clubId)
        .where("role", "==", "ADMIN")
        .where("isActive", "==", true)
        .get();

      recipientIds = adminsSnapshot.docs.map((doc) => doc.id);
    } catch (err) {
      console.error("Error finding admin users:", err);
      return;
    }

    if (recipientIds.length === 0) {
      console.log(
        `No ADMIN users found for club ${clubId}. Skipping stock low notification.`
      );
      return;
    }

    // -----------------------------------------------------------------------
    // Build notification
    // -----------------------------------------------------------------------

    const notificationBody =
      `${itemName} stok miktari minimum seviyenin altina dustu. ` +
      `Mevcut: ${afterQty} ${unit}, Minimum: ${minQty} ${unit}. ` +
      `Lutfen stok yenilemesi yapin.`;

    // -----------------------------------------------------------------------
    // Create notification documents for each ADMIN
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
        type: "stock",
        title: "Dusuk Stok Uyarisi",
        body: notificationBody,
        stockItemId: itemId,
        stockItemName: itemName,
        read: false,
        createdAt: now,
      });
    }

    try {
      await batch.commit();
      console.log(
        `Created ${recipientIds.length} low-stock notification(s) for item "${itemName}" ` +
          `(qty: ${afterQty}/${minQty}, club: ${clubId})`
      );
    } catch (err) {
      console.error("Error creating low-stock notifications:", err);
    }
  }
);
