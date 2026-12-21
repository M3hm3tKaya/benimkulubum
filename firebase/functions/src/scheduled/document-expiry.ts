/**
 * Cloud Function: documentExpiryCheck
 *
 * Scheduled to run daily at 09:00 (Europe/Istanbul).
 * Checks all horseDocuments and memberDocuments for upcoming or past expiry
 * dates and creates notification records in clubs/{clubId}/notifications.
 * Member document warnings are sent to the document owner and club admins.
 *
 * Categories:
 *   - "suresi dolmus"           : expiryDate is in the past
 *   - "7 gun icinde sona erecek": expiryDate is within 7 days
 *   - "30 gun icinde sona erecek": expiryDate is within 30 days
 */

import { onSchedule } from "firebase-functions/v2/scheduler";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface ExpiryCategory {
  label: string;
  priority: number;
}

function classifyExpiry(
  expiryDate: Date,
  now: Date
): ExpiryCategory | null {
  const diffMs = expiryDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { label: "suresi dolmus", priority: 3 };
  }

  if (diffDays <= 7) {
    return { label: "7 gun icinde sona erecek", priority: 2 };
  }

  if (diffDays <= 30) {
    return { label: "30 gun icinde sona erecek", priority: 1 };
  }

  return null;
}

const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  passport: "Pasaport",
  visa: "Vize",
  health_cert: "Saglik Belgesi",
  insurance: "Sigorta",
};

// ---------------------------------------------------------------------------
// Scheduled Function
// ---------------------------------------------------------------------------

export const documentExpiryCheck = onSchedule(
  {
    schedule: "0 9 * * *",
    timeZone: "Europe/Istanbul",
    retryCount: 1,
  },
  async () => {
    const db = getFirestore();
    const now = new Date();

    // Calculate the date 30 days from now
    const thirtyDaysFromNow = new Date(now);
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    try {
      // Query all clubs
      const clubsSnapshot = await db.collection("clubs").get();

      for (const clubDoc of clubsSnapshot.docs) {
        const clubId = clubDoc.id;
        const clubName = clubDoc.data().name ?? "Kulup";

        // Query horseDocuments with expiryDate within next 30 days or already expired
        const documentsSnapshot = await db
          .collection(`clubs/${clubId}/horseDocuments`)
          .where("expiryDate", "<=", thirtyDaysFromNow)
          .get();

        // Query memberDocuments with expiryDate within next 30 days or already expired
        const memberDocumentsSnapshot = await db
          .collection(`clubs/${clubId}/memberDocuments`)
          .where("expiryDate", "<=", thirtyDaysFromNow)
          .get();

        if (documentsSnapshot.empty && memberDocumentsSnapshot.empty) {
          continue;
        }

        const notificationsRef = db.collection(
          `clubs/${clubId}/notifications`
        );

        const batch = db.batch();
        let notificationCount = 0;

        for (const docSnap of documentsSnapshot.docs) {
          const docData = docSnap.data();
          const expiryDate = docData.expiryDate?.toDate?.()
            ? docData.expiryDate.toDate()
            : new Date(docData.expiryDate);

          const category = classifyExpiry(expiryDate, now);

          if (!category) {
            continue;
          }

          const docTitle = docData.title ?? "Belge";
          const docType =
            DOCUMENT_TYPE_LABELS[docData.type] ?? docData.type ?? "Belge";
          const horseName = docData.horseName ?? "";

          // Check if a notification for this document already exists today
          const existingNotif = await notificationsRef
            .where("documentId", "==", docSnap.id)
            .where("type", "==", "DOCUMENT_EXPIRY")
            .where(
              "createdAt",
              ">=",
              new Date(now.getFullYear(), now.getMonth(), now.getDate())
            )
            .limit(1)
            .get();

          if (!existingNotif.empty) {
            continue;
          }

          const notifRef = notificationsRef.doc();

          let message = "";
          if (category.label === "suresi dolmus") {
            message = `${horseName} - ${docType}: "${docTitle}" belgesinin suresi dolmus.`;
          } else {
            message = `${horseName} - ${docType}: "${docTitle}" belgesi ${category.label}.`;
          }

          batch.set(notifRef, {
            id: notifRef.id,
            clubId,
            type: "DOCUMENT_EXPIRY",
            category: category.label,
            priority: category.priority,
            title: `Belge Uyarisi: ${docTitle}`,
            message,
            documentId: docSnap.id,
            horseId: docData.horseId ?? "",
            horseName,
            isRead: false,
            createdAt: FieldValue.serverTimestamp(),
          });

          notificationCount++;
        }

        // -------------------------------------------------------------------
        // Member documents: notify the document owner and club admins
        // -------------------------------------------------------------------

        if (!memberDocumentsSnapshot.empty) {
          // Find admin users in this club (informational recipients)
          const adminsSnapshot = await db
            .collection("users")
            .where("clubId", "==", clubId)
            .where("role", "==", "ADMIN")
            .where("isActive", "==", true)
            .get();

          const adminIds = adminsSnapshot.docs.map((d) => d.id);

          for (const docSnap of memberDocumentsSnapshot.docs) {
            const docData = docSnap.data();
            const expiryDate = docData.expiryDate?.toDate?.()
              ? docData.expiryDate.toDate()
              : new Date(docData.expiryDate);

            const category = classifyExpiry(expiryDate, now);

            if (!category) {
              continue;
            }

            const docTitle = docData.title ?? "Belge";
            const userName = docData.userName ?? "Uye";
            const ownerId = docData.userId ?? "";

            // Check if a notification for this document already exists today
            const existingNotif = await notificationsRef
              .where("documentId", "==", docSnap.id)
              .where("type", "==", "health")
              .where(
                "createdAt",
                ">=",
                new Date(now.getFullYear(), now.getMonth(), now.getDate())
              )
              .limit(1)
              .get();

            if (!existingNotif.empty) {
              continue;
            }

            const isExpired = category.label === "suresi dolmus";

            // Notification for the document owner
            if (ownerId) {
              const ownerNotifRef = notificationsRef.doc();

              batch.set(ownerNotifRef, {
                id: ownerNotifRef.id,
                clubId,
                userId: ownerId,
                type: "health",
                category: category.label,
                priority: category.priority,
                title: isExpired
                  ? `${docTitle} belgenizin suresi doldu`
                  : `${docTitle} belgenizin suresi doluyor`,
                body: isExpired
                  ? `"${docTitle}" belgenizin suresi dolmus. Lutfen belgenizi yenileyin.`
                  : `"${docTitle}" belgeniz ${category.label}. Lutfen belgenizi yenileyin.`,
                documentId: docSnap.id,
                isRead: false,
                link: "/member/documents",
                createdAt: FieldValue.serverTimestamp(),
              });

              notificationCount++;
            }

            // Notification for each admin
            for (const adminId of adminIds) {
              const adminNotifRef = notificationsRef.doc();

              batch.set(adminNotifRef, {
                id: adminNotifRef.id,
                clubId,
                userId: adminId,
                type: "health",
                category: category.label,
                priority: category.priority,
                title: `Uye Belge Uyarisi: ${docTitle}`,
                body: isExpired
                  ? `${userName} - "${docTitle}" belgesinin suresi dolmus.`
                  : `${userName} - "${docTitle}" belgesi ${category.label}.`,
                documentId: docSnap.id,
                isRead: false,
                link: "/admin/users",
                createdAt: FieldValue.serverTimestamp(),
              });

              notificationCount++;
            }
          }
        }

        if (notificationCount > 0) {
          await batch.commit();
          console.log(
            `Created ${notificationCount} document expiry notification(s) for club "${clubName}" (${clubId})`
          );
        }
      }

      console.log("Document expiry check completed successfully.");
    } catch (error) {
      console.error("Error running document expiry check:", error);
      throw error;
    }
  }
);
