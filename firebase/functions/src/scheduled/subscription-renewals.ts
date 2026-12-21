/**
 * Cloud Function Scheduled Job: subscriptionRenewals
 *
 * Runs every day at 07:00 (Europe/Istanbul timezone).
 *
 * For every active club, finds membership subscriptions that are active,
 * have auto-renew enabled and whose endDate is today or in the past:
 *   1. Extends the endDate by one period (monthly -> +1 month,
 *      yearly -> +1 year; +1 month if the membership type cannot be found).
 *   2. Creates a new PENDING payment (category "subscription", due in 7 days).
 *   3. Notifies the member that their membership was renewed and
 *      a payment is expected.
 *
 * Uses one Firestore batch per club (committed per club).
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

function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

function addYears(date: Date, years: number): Date {
  const result = new Date(date);
  result.setFullYear(result.getFullYear() + years);
  return result;
}

function toDate(value: FirebaseFirestore.Timestamp | Date | string): Date {
  if (value instanceof Date) {
    return new Date(value);
  }
  if (typeof value === "string") {
    return new Date(value);
  }
  return value.toDate();
}

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString("tr-TR")} TL`;
}

// ---------------------------------------------------------------------------
// Scheduled Cloud Function
// ---------------------------------------------------------------------------

export const subscriptionRenewals = onSchedule(
  {
    schedule: "every day 07:00",
    timeZone: "Europe/Istanbul",
    retryCount: 1,
  },
  async () => {
    const db = getFirestore();
    const now = new Date();

    // End of today: subscriptions ending today or earlier are renewed
    const endOfToday = new Date(now);
    endOfToday.setHours(23, 59, 59, 999);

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

    let totalRenewals = 0;

    for (const clubDoc of clubsSnapshot.docs) {
      const clubId = clubDoc.id;

      try {
        // -------------------------------------------------------------------
        // 2. Find subscriptions to renew
        //    (isActive + isAutoRenew + endDate <= end of today)
        // -------------------------------------------------------------------

        const subsSnapshot = await db
          .collection(`clubs/${clubId}/membershipSubs`)
          .where("isActive", "==", true)
          .where("isAutoRenew", "==", true)
          .where("endDate", "<=", endOfToday)
          .get();

        if (subsSnapshot.empty) {
          continue;
        }

        // -------------------------------------------------------------------
        // 3. Load membership types for this club (id -> data)
        // -------------------------------------------------------------------

        const typesSnapshot = await db
          .collection(`clubs/${clubId}/membershipTypes`)
          .get();

        const typesById = new Map<string, FirebaseFirestore.DocumentData>();
        typesSnapshot.docs.forEach((doc) => {
          typesById.set(doc.id, doc.data());
        });

        // -------------------------------------------------------------------
        // 4. Renew each subscription (batch per club)
        // -------------------------------------------------------------------

        const batch = db.batch();
        let batchCount = 0;

        for (const subDoc of subsSnapshot.docs) {
          const subData = subDoc.data();
          const memberId: string = subData.memberId ?? "";

          const membershipType = subData.membershipTypeId
            ? typesById.get(subData.membershipTypeId)
            : undefined;

          const period: string = membershipType?.period ?? "monthly";
          const typeName: string = membershipType?.name ?? "Uyelik";
          const price: number =
            typeof membershipType?.price === "number"
              ? membershipType.price
              : 0;

          const currentEndDate = toDate(subData.endDate ?? now);
          const newEndDate =
            period === "yearly"
              ? addYears(currentEndDate, 1)
              : addMonths(currentEndDate, 1);

          // 4a. Extend the subscription endDate
          batch.update(subDoc.ref, {
            endDate: newEndDate,
            updatedAt: FieldValue.serverTimestamp(),
          });
          batchCount++;

          // 4b. Create the renewal invoice (PENDING payment, due in 7 days)
          const paymentRef = db.collection(`clubs/${clubId}/payments`).doc();
          const dueDate = addDays(now, 7);

          batch.set(paymentRef, {
            id: paymentRef.id,
            clubId,
            memberId,
            userId: memberId,
            description: `Uyelik abonelik yenileme - ${typeName}`,
            category: "subscription",
            amount: price,
            paidAmount: 0,
            status: "PENDING",
            dueDate,
            createdAt: new Date(),
          });
          batchCount++;

          // 4c. Notify the member
          if (memberId) {
            const notifRef = db
              .collection(`clubs/${clubId}/notifications`)
              .doc();

            batch.set(notifRef, {
              id: notifRef.id,
              clubId,
              userId: memberId,
              type: "payment",
              title: "Uyeliginiz yenilendi, odeme bekleniyor",
              body: `"${typeName}" uyeliginiz otomatik olarak yenilendi. ${formatCurrency(price)} tutarindaki odemenizi 7 gun icinde yapabilirsiniz.`,
              data: {
                entityType: "payment",
                entityId: paymentRef.id,
              },
              isRead: false,
              link: "/member/payments",
              createdAt: FieldValue.serverTimestamp(),
            });
            batchCount++;
          }

          totalRenewals++;
        }

        if (batchCount > 0) {
          await batch.commit();
          console.log(
            `Club ${clubId}: Renewed ${subsSnapshot.size} subscription(s) (${batchCount} operations).`
          );
        }
      } catch (err) {
        console.error(
          `Club ${clubId}: Error processing subscription renewals:`,
          err
        );
      }
    }

    console.log(
      `Subscription renewals complete. Total renewals: ${totalRenewals}.`
    );
  }
);
