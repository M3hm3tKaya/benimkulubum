/**
 * Cloud Function Scheduled Job: dailyReminders
 *
 * Runs every day at 08:00 (Europe/Istanbul timezone).
 *
 * Responsibilities:
 *   1. Query all healthRecords where nextDueDate is within 7 days
 *      and create notification documents for horse owners / admins.
 *   2. Query all horse documents where expiryDate is within 30 days
 *      and create notification documents for admins.
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function formatDateShort(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

// ---------------------------------------------------------------------------
// Health record type labels (inline to avoid cross-package dependency in
// Cloud Functions runtime)
// ---------------------------------------------------------------------------

const HEALTH_LABELS: Record<string, string> = {
  vaccination: "Asi",
  vet_visit: "Veteriner Ziyareti",
  farrier: "Nalbur",
  dental: "Dis Bakimi",
  injury: "Yaralanma",
  parasite: "Parazit Tedavisi",
};

const DOCUMENT_LABELS: Record<string, string> = {
  passport: "Pasaport",
  visa: "Vize",
  health_cert: "Saglik Belgesi",
  insurance: "Sigorta",
};

// ---------------------------------------------------------------------------
// Scheduled Cloud Function
// ---------------------------------------------------------------------------

export const dailyReminders = onSchedule(
  {
    schedule: "every day 08:00",
    timeZone: "Europe/Istanbul",
    retryCount: 1,
  },
  async () => {
    const db = getFirestore();
    const now = new Date();
    const sevenDaysFromNow = addDays(now, 7);
    const thirtyDaysFromNow = addDays(now, 30);

    // Reset hours to compare dates only (start of day)
    now.setHours(0, 0, 0, 0);
    sevenDaysFromNow.setHours(23, 59, 59, 999);
    thirtyDaysFromNow.setHours(23, 59, 59, 999);

    // -----------------------------------------------------------------------
    // 1. Fetch all clubs
    // -----------------------------------------------------------------------

    const clubsSnapshot = await db
      .collection("clubs")
      .where("isActive", "==", true)
      .get();

    if (clubsSnapshot.empty) {
      console.log("No active clubs found. Exiting.");
      return;
    }

    let totalHealthNotifications = 0;
    let totalDocumentNotifications = 0;

    for (const clubDoc of clubsSnapshot.docs) {
      const clubId = clubDoc.id;
      const batch = db.batch();
      let batchCount = 0;

      // -------------------------------------------------------------------
      // Find admin users in this club (notification recipients)
      // -------------------------------------------------------------------

      const adminsSnapshot = await db
        .collection("users")
        .where("clubId", "==", clubId)
        .where("role", "==", "ADMIN")
        .where("isActive", "==", true)
        .get();

      const adminIds = adminsSnapshot.docs.map((d) => d.id);

      if (adminIds.length === 0) {
        console.log(`Club ${clubId}: No admins found, skipping.`);
        continue;
      }

      // -------------------------------------------------------------------
      // 2. Health Records - upcoming nextDueDate within 7 days
      // -------------------------------------------------------------------

      const horsesSnapshot = await db
        .collection(`clubs/${clubId}/horses`)
        .where("isActive", "==", true)
        .get();

      for (const horseDoc of horsesSnapshot.docs) {
        const horseId = horseDoc.id;
        const horseName = horseDoc.data().name ?? "Bilinmeyen At";

        const healthRecordsSnapshot = await db
          .collection(`clubs/${clubId}/horses/${horseId}/healthRecords`)
          .where("nextDueDate", ">=", now)
          .where("nextDueDate", "<=", sevenDaysFromNow)
          .get();

        for (const healthDoc of healthRecordsSnapshot.docs) {
          const healthData = healthDoc.data();
          const nextDueDate = healthData.nextDueDate?.toDate
            ? healthData.nextDueDate.toDate()
            : new Date(healthData.nextDueDate);
          const recordType = healthData.type ?? "vet_visit";
          const typeLabel = HEALTH_LABELS[recordType] ?? recordType;
          const title = healthData.title ?? typeLabel;

          // Calculate days remaining
          const diffMs = nextDueDate.getTime() - Date.now();
          const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

          // Create a notification for each admin
          for (const adminId of adminIds) {
            const notifRef = db
              .collection(`clubs/${clubId}/notifications`)
              .doc();

            batch.set(notifRef, {
              id: notifRef.id,
              clubId,
              userId: adminId,
              type: "health",
              title: `Saglik Hatirlatma: ${horseName}`,
              body:
                daysRemaining <= 0
                  ? `${horseName} icin "${title}" (${typeLabel}) tarihi gecmis! Tarih: ${formatDateShort(nextDueDate)}`
                  : daysRemaining === 1
                    ? `${horseName} icin "${title}" (${typeLabel}) yarin! Tarih: ${formatDateShort(nextDueDate)}`
                    : `${horseName} icin "${title}" (${typeLabel}) ${daysRemaining} gun icinde. Tarih: ${formatDateShort(nextDueDate)}`,
              data: {
                horseId,
                horseName,
                healthRecordId: healthDoc.id,
                recordType,
              },
              isRead: false,
              link: `/admin/horses/${horseId}`,
              createdAt: FieldValue.serverTimestamp(),
            });

            batchCount++;
            totalHealthNotifications++;
          }
        }
      }

      // -------------------------------------------------------------------
      // 3. Horse Documents - expiry within 30 days
      // -------------------------------------------------------------------

      for (const horseDoc of horsesSnapshot.docs) {
        const horseId = horseDoc.id;
        const horseName = horseDoc.data().name ?? "Bilinmeyen At";

        const documentsSnapshot = await db
          .collection(`clubs/${clubId}/horses/${horseId}/documents`)
          .where("expiryDate", ">=", now)
          .where("expiryDate", "<=", thirtyDaysFromNow)
          .get();

        for (const docRef of documentsSnapshot.docs) {
          const docData = docRef.data();
          const expiryDate = docData.expiryDate?.toDate
            ? docData.expiryDate.toDate()
            : new Date(docData.expiryDate);
          const docType = docData.type ?? "passport";
          const docTypeLabel = DOCUMENT_LABELS[docType] ?? docType;
          const docTitle = docData.title ?? docTypeLabel;

          const diffMs = expiryDate.getTime() - Date.now();
          const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

          for (const adminId of adminIds) {
            const notifRef = db
              .collection(`clubs/${clubId}/notifications`)
              .doc();

            batch.set(notifRef, {
              id: notifRef.id,
              clubId,
              userId: adminId,
              type: "health",
              title: `Belge Suresi Dolacak: ${horseName}`,
              body:
                daysRemaining <= 0
                  ? `${horseName} - "${docTitle}" (${docTypeLabel}) belgesinin suresi dolmus! Tarih: ${formatDateShort(expiryDate)}`
                  : daysRemaining <= 7
                    ? `${horseName} - "${docTitle}" (${docTypeLabel}) belgesinin suresi ${daysRemaining} gun icinde doluyor. Tarih: ${formatDateShort(expiryDate)}`
                    : `${horseName} - "${docTitle}" (${docTypeLabel}) belgesinin suresi ${daysRemaining} gun icinde doluyor. Tarih: ${formatDateShort(expiryDate)}`,
              data: {
                horseId,
                horseName,
                documentId: docRef.id,
                documentType: docType,
              },
              isRead: false,
              link: `/admin/horses/${horseId}`,
              createdAt: FieldValue.serverTimestamp(),
            });

            batchCount++;
            totalDocumentNotifications++;
          }
        }
      }

      // -------------------------------------------------------------------
      // Commit batch for this club
      // -------------------------------------------------------------------

      if (batchCount > 0) {
        try {
          await batch.commit();
          console.log(
            `Club ${clubId}: Created ${batchCount} reminder notifications.`
          );
        } catch (err) {
          console.error(
            `Club ${clubId}: Error committing reminder batch:`,
            err
          );
        }
      }
    }

    console.log(
      `Daily reminders complete. Health: ${totalHealthNotifications}, Document: ${totalDocumentNotifications}.`
    );
  }
);
