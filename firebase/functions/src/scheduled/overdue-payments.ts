/**
 * Cloud Function Scheduled Job: overduePayments
 *
 * Runs every day at 07:00 (Europe/Istanbul timezone).
 *
 * Responsibilities:
 *   1. Query all payments where status is PENDING and dueDate < now.
 *      Update their status to OVERDUE.
 *      Create notification for the member and all admins.
 *   2. Query all payments where status is PENDING and dueDate is within
 *      3 days from now. Create reminder notifications for the member and admins.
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

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString("tr-TR")} TL`;
}

// ---------------------------------------------------------------------------
// Inline labels (avoid cross-package dependency in Cloud Functions runtime)
// ---------------------------------------------------------------------------

const CATEGORY_LABELS: Record<string, string> = {
  lesson: "Ders",
  boarding: "Pansion",
  membership: "Uyelik",
  veterinary: "Veteriner",
  farrier: "Nalbur",
  other: "Diger",
};

// ---------------------------------------------------------------------------
// Scheduled Cloud Function
// ---------------------------------------------------------------------------

export const overduePayments = onSchedule(
  {
    schedule: "every day 07:00",
    timeZone: "Europe/Istanbul",
    retryCount: 1,
  },
  async () => {
    const db = getFirestore();
    const now = new Date();

    // Start of today (midnight)
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);

    // 3 days from now - end of that day
    const threeDaysFromNow = addDays(startOfToday, 3);
    threeDaysFromNow.setHours(23, 59, 59, 999);

    // Tomorrow start (for the reminder window: tomorrow to 3 days from now)
    const tomorrowStart = addDays(startOfToday, 1);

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

    let totalOverdueUpdates = 0;
    let totalReminderNotifications = 0;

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
      // 2. Mark overdue payments (PENDING + dueDate < start of today)
      // -------------------------------------------------------------------

      const overdueSnapshot = await db
        .collection(`clubs/${clubId}/payments`)
        .where("status", "==", "PENDING")
        .where("dueDate", "<", startOfToday)
        .get();

      for (const paymentDoc of overdueSnapshot.docs) {
        const paymentData = paymentDoc.data();
        const paymentRef = db
          .collection(`clubs/${clubId}/payments`)
          .doc(paymentDoc.id);

        // Update status to OVERDUE
        batch.update(paymentRef, {
          status: "OVERDUE",
          updatedAt: FieldValue.serverTimestamp(),
        });
        batchCount++;
        totalOverdueUpdates++;

        // Determine due date for notification body
        const dueDate = paymentData.dueDate?.toDate
          ? paymentData.dueDate.toDate()
          : new Date(paymentData.dueDate);

        const memberName = paymentData.memberName ?? "Uye";
        const amount = paymentData.amount ?? 0;
        const paidAmount = paymentData.paidAmount ?? 0;
        const remaining = amount - paidAmount;
        const category = paymentData.category ?? "other";
        const categoryLabel = CATEGORY_LABELS[category] ?? category;
        const description = paymentData.description ?? categoryLabel;

        // Notification for the member
        if (paymentData.memberId) {
          const memberNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(memberNotifRef, {
            id: memberNotifRef.id,
            clubId,
            userId: paymentData.memberId,
            type: "payment",
            title: "Odeme Vadesi Gecti",
            body: `"${description}" icin ${formatCurrency(remaining)} tutarindaki odemenizin vadesi gecmistir. Vade: ${formatDateShort(dueDate)}`,
            data: {
              paymentId: paymentDoc.id,
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/member/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
        }

        // Notification for each admin
        for (const adminId of adminIds) {
          const adminNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(adminNotifRef, {
            id: adminNotifRef.id,
            clubId,
            userId: adminId,
            type: "payment",
            title: `Odeme Gecikti: ${memberName}`,
            body: `${memberName} - "${description}" (${categoryLabel}) icin ${formatCurrency(remaining)} vadesi gecmis odeme. Vade: ${formatDateShort(dueDate)}`,
            data: {
              paymentId: paymentDoc.id,
              memberId: paymentData.memberId ?? "",
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/admin/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
        }
      }

      // Also handle PARTIAL payments that are overdue
      const overduePartialSnapshot = await db
        .collection(`clubs/${clubId}/payments`)
        .where("status", "==", "PARTIAL")
        .where("dueDate", "<", startOfToday)
        .get();

      for (const paymentDoc of overduePartialSnapshot.docs) {
        const paymentData = paymentDoc.data();
        const paymentRef = db
          .collection(`clubs/${clubId}/payments`)
          .doc(paymentDoc.id);

        batch.update(paymentRef, {
          status: "OVERDUE",
          updatedAt: FieldValue.serverTimestamp(),
        });
        batchCount++;
        totalOverdueUpdates++;

        const dueDate = paymentData.dueDate?.toDate
          ? paymentData.dueDate.toDate()
          : new Date(paymentData.dueDate);

        const memberName = paymentData.memberName ?? "Uye";
        const amount = paymentData.amount ?? 0;
        const paidAmount = paymentData.paidAmount ?? 0;
        const remaining = amount - paidAmount;
        const category = paymentData.category ?? "other";
        const categoryLabel = CATEGORY_LABELS[category] ?? category;
        const description = paymentData.description ?? categoryLabel;

        // Notification for the member
        if (paymentData.memberId) {
          const memberNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(memberNotifRef, {
            id: memberNotifRef.id,
            clubId,
            userId: paymentData.memberId,
            type: "payment",
            title: "Kismi Odeme Vadesi Gecti",
            body: `"${description}" icin kalan ${formatCurrency(remaining)} tutarindaki odemenizin vadesi gecmistir. Vade: ${formatDateShort(dueDate)}`,
            data: {
              paymentId: paymentDoc.id,
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/member/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
        }

        for (const adminId of adminIds) {
          const adminNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(adminNotifRef, {
            id: adminNotifRef.id,
            clubId,
            userId: adminId,
            type: "payment",
            title: `Kismi Odeme Gecikti: ${memberName}`,
            body: `${memberName} - "${description}" (${categoryLabel}) icin kalan ${formatCurrency(remaining)} vadesi gecmis. Vade: ${formatDateShort(dueDate)}`,
            data: {
              paymentId: paymentDoc.id,
              memberId: paymentData.memberId ?? "",
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/admin/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
        }
      }

      // -------------------------------------------------------------------
      // 3. Reminder notifications for payments due in the next 3 days
      //    (PENDING payments with dueDate between tomorrow and 3 days)
      // -------------------------------------------------------------------

      const upcomingSnapshot = await db
        .collection(`clubs/${clubId}/payments`)
        .where("status", "==", "PENDING")
        .where("dueDate", ">=", tomorrowStart)
        .where("dueDate", "<=", threeDaysFromNow)
        .get();

      for (const paymentDoc of upcomingSnapshot.docs) {
        const paymentData = paymentDoc.data();
        const dueDate = paymentData.dueDate?.toDate
          ? paymentData.dueDate.toDate()
          : new Date(paymentData.dueDate);

        const memberName = paymentData.memberName ?? "Uye";
        const amount = paymentData.amount ?? 0;
        const paidAmount = paymentData.paidAmount ?? 0;
        const remaining = amount - paidAmount;
        const category = paymentData.category ?? "other";
        const categoryLabel = CATEGORY_LABELS[category] ?? category;
        const description = paymentData.description ?? categoryLabel;

        // Calculate days remaining
        const diffMs = dueDate.getTime() - now.getTime();
        const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        const daysText =
          daysRemaining === 1
            ? "yarin"
            : `${daysRemaining} gun icinde`;

        // Notification for the member
        if (paymentData.memberId) {
          const memberNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(memberNotifRef, {
            id: memberNotifRef.id,
            clubId,
            userId: paymentData.memberId,
            type: "payment",
            title: "Odeme Hatirlatma",
            body: `"${description}" icin ${formatCurrency(remaining)} tutarindaki odemenizin vadesi ${daysText} (${formatDateShort(dueDate)}) doluyor.`,
            data: {
              paymentId: paymentDoc.id,
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/member/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
          totalReminderNotifications++;
        }

        // Notification for each admin
        for (const adminId of adminIds) {
          const adminNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(adminNotifRef, {
            id: adminNotifRef.id,
            clubId,
            userId: adminId,
            type: "payment",
            title: `Odeme Hatirlatma: ${memberName}`,
            body: `${memberName} - "${description}" (${categoryLabel}) icin ${formatCurrency(remaining)} odeme ${daysText} (${formatDateShort(dueDate)}) vadesi doluyor.`,
            data: {
              paymentId: paymentDoc.id,
              memberId: paymentData.memberId ?? "",
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/admin/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
          totalReminderNotifications++;
        }
      }

      // Also check upcoming PARTIAL payments
      const upcomingPartialSnapshot = await db
        .collection(`clubs/${clubId}/payments`)
        .where("status", "==", "PARTIAL")
        .where("dueDate", ">=", tomorrowStart)
        .where("dueDate", "<=", threeDaysFromNow)
        .get();

      for (const paymentDoc of upcomingPartialSnapshot.docs) {
        const paymentData = paymentDoc.data();
        const dueDate = paymentData.dueDate?.toDate
          ? paymentData.dueDate.toDate()
          : new Date(paymentData.dueDate);

        const memberName = paymentData.memberName ?? "Uye";
        const amount = paymentData.amount ?? 0;
        const paidAmount = paymentData.paidAmount ?? 0;
        const remaining = amount - paidAmount;
        const category = paymentData.category ?? "other";
        const categoryLabel = CATEGORY_LABELS[category] ?? category;
        const description = paymentData.description ?? categoryLabel;

        const diffMs = dueDate.getTime() - now.getTime();
        const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

        const daysText =
          daysRemaining === 1
            ? "yarin"
            : `${daysRemaining} gun icinde`;

        if (paymentData.memberId) {
          const memberNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(memberNotifRef, {
            id: memberNotifRef.id,
            clubId,
            userId: paymentData.memberId,
            type: "payment",
            title: "Kismi Odeme Hatirlatma",
            body: `"${description}" icin kalan ${formatCurrency(remaining)} tutarindaki odemenizin vadesi ${daysText} (${formatDateShort(dueDate)}) doluyor.`,
            data: {
              paymentId: paymentDoc.id,
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/member/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
          totalReminderNotifications++;
        }

        for (const adminId of adminIds) {
          const adminNotifRef = db
            .collection(`clubs/${clubId}/notifications`)
            .doc();

          batch.set(adminNotifRef, {
            id: adminNotifRef.id,
            clubId,
            userId: adminId,
            type: "payment",
            title: `Kismi Odeme Hatirlatma: ${memberName}`,
            body: `${memberName} - "${description}" (${categoryLabel}) kalan ${formatCurrency(remaining)} odeme ${daysText} (${formatDateShort(dueDate)}) vadesi doluyor.`,
            data: {
              paymentId: paymentDoc.id,
              memberId: paymentData.memberId ?? "",
              category,
              amount: String(amount),
            },
            isRead: false,
            link: "/admin/payments",
            createdAt: FieldValue.serverTimestamp(),
          });
          batchCount++;
          totalReminderNotifications++;
        }
      }

      // -------------------------------------------------------------------
      // Commit batch for this club
      // -------------------------------------------------------------------

      if (batchCount > 0) {
        try {
          await batch.commit();
          console.log(
            `Club ${clubId}: Processed ${batchCount} operations (overdue updates + notifications).`
          );
        } catch (err) {
          console.error(
            `Club ${clubId}: Error committing overdue payments batch:`,
            err
          );
        }
      }
    }

    console.log(
      `Overdue payments check complete. Overdue updates: ${totalOverdueUpdates}, Reminder notifications: ${totalReminderNotifications}.`
    );
  }
);
