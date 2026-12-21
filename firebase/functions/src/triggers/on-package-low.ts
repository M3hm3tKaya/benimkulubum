/**
 * Cloud Function Trigger: onPackageLow
 *
 * When a lesson package document is updated and the remaining lesson count
 * drops (and it just crossed the club's low-package threshold), this function:
 *   1. Notifies the package owner (member) with a "package" notification.
 *   2. Notifies all ADMIN users in the club with an informational notification.
 *
 * Remaining lessons are resolved from either the `remainingLessons` field or
 * `totalLessons - usedLessons` (both document formats are supported).
 *
 * Trigger path: clubs/{clubId}/lessonPackages/{packageId}
 */

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { getFirestore } from "firebase-admin/firestore";
import {
  sendNotification,
  sendNotificationToRole,
} from "../utils/send-notification";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Resolve the remaining lesson count from a package document.
 * Supports both the `remainingLessons` field and the
 * `totalLessons - usedLessons` format.
 */
function getRemainingLessons(data: FirebaseFirestore.DocumentData): number {
  if (typeof data.remainingLessons === "number") {
    return data.remainingLessons;
  }

  const total = typeof data.totalLessons === "number" ? data.totalLessons : 0;
  const used = typeof data.usedLessons === "number" ? data.usedLessons : 0;

  return total - used;
}

// ---------------------------------------------------------------------------
// Cloud Function
// ---------------------------------------------------------------------------

export const onPackageLow = onDocumentUpdated(
  "clubs/{clubId}/lessonPackages/{packageId}",
  async (event) => {
    const db = getFirestore();

    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();

    if (!beforeData || !afterData) {
      return;
    }

    const beforeRemaining = getRemainingLessons(beforeData);
    const afterRemaining = getRemainingLessons(afterData);

    // Only proceed if the remaining lesson count DECREASED
    if (afterRemaining >= beforeRemaining) {
      return;
    }

    const clubId = event.params.clubId;
    const packageId = event.params.packageId;

    // -----------------------------------------------------------------------
    // Resolve the club's low-package threshold (settings.packageLowThreshold)
    // -----------------------------------------------------------------------

    let threshold = 2;

    try {
      const clubDoc = await db.doc(`clubs/${clubId}`).get();
      const clubSettings = clubDoc.data()?.settings;

      if (typeof clubSettings?.packageLowThreshold === "number") {
        threshold = clubSettings.packageLowThreshold;
      }
    } catch (err) {
      console.error("Error reading club settings for package threshold:", err);
    }

    // Only proceed if remaining just crossed the threshold
    // (was above the threshold before, is at/below now)
    if (!(beforeRemaining > threshold && threshold >= afterRemaining)) {
      return;
    }

    const memberId: string = afterData.memberId ?? afterData.userId ?? "";
    const memberName: string = afterData.memberName ?? "Uye";

    const isFinished = afterRemaining <= 0;
    const memberTitle = isFinished
      ? "Ders paketiniz bitti"
      : "Ders paketiniz azaliyor";
    const memberBody = `Kalan ders: ${afterRemaining}. Yenilemek icin kulup ile iletisime gecebilirsiniz.`;

    // -----------------------------------------------------------------------
    // 1. Notify the package owner (member)
    // -----------------------------------------------------------------------

    if (memberId) {
      try {
        await sendNotification({
          clubId,
          userId: memberId,
          type: "package",
          title: memberTitle,
          body: memberBody,
          data: { entityType: "lessonPackage", entityId: packageId },
          link: "/member/packages",
        });
      } catch (err) {
        console.error("Error sending low-package notification to member:", err);
      }
    }

    // -----------------------------------------------------------------------
    // 2. Notify all ADMIN users in the club
    // -----------------------------------------------------------------------

    const adminTitle = isFinished
      ? `Ders Paketi Bitti: ${memberName}`
      : `Ders Paketi Azaliyor: ${memberName}`;
    const adminBody = `${memberName} icin ders paketinde kalan ders: ${afterRemaining}.`;

    try {
      await sendNotificationToRole(clubId, "ADMIN", {
        type: "package",
        title: adminTitle,
        body: adminBody,
        data: { entityType: "lessonPackage", entityId: packageId },
        link: "/admin/packages",
      });
    } catch (err) {
      console.error("Error sending low-package notification to admins:", err);
    }

    console.log(
      `Low-package notification sent for package ${packageId} ` +
        `(remaining: ${afterRemaining}, threshold: ${threshold}, club: ${clubId})`
    );
  }
);
