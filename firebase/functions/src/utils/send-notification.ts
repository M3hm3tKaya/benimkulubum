/**
 * Shared utility for sending notifications across Cloud Functions.
 *
 * Responsibilities:
 *   1. Create a Firestore notification document in the club's notifications sub-collection.
 *   2. Send an FCM push notification if the user has registered FCM tokens.
 *   3. (TODO) Send email via Resend (future implementation).
 *
 * Also provides helpers for sending to multiple users or by role.
 */

import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface SendNotificationParams {
  clubId: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  data?: { entityType: string; entityId: string };
  link?: string;
}

// ---------------------------------------------------------------------------
// Core: sendNotification
// ---------------------------------------------------------------------------

export async function sendNotification(
  params: SendNotificationParams
): Promise<void> {
  const db = getFirestore();

  // 1. Create Firestore notification document
  const notifRef = db.collection(`clubs/${params.clubId}/notifications`).doc();

  await notifRef.set({
    id: notifRef.id,
    clubId: params.clubId,
    userId: params.userId,
    title: params.title,
    body: params.body,
    type: params.type,
    isRead: false,
    data: params.data || null,
    link: params.link || null,
    createdAt: FieldValue.serverTimestamp(),
  });

  // 2. Send FCM push notification (if user has FCM tokens)
  try {
    const userDoc = await db.doc(`users/${params.userId}`).get();
    const userData = userDoc.data();

    if (userData && Array.isArray(userData.fcmTokens) && userData.fcmTokens.length > 0) {
      const message = {
        notification: {
          title: params.title,
          body: params.body,
        },
        data: params.data
          ? {
              entityType: params.data.entityType,
              entityId: params.data.entityId,
              ...(params.link ? { link: params.link } : {}),
            }
          : {},
        tokens: userData.fcmTokens as string[],
      };

      await getMessaging().sendEachForMulticast(message);
    }
  } catch (error) {
    console.error("FCM send error:", error);
  }

  // 3. TODO: Send email via Resend (future implementation)
}

// ---------------------------------------------------------------------------
// Bulk: sendNotificationToMany
// ---------------------------------------------------------------------------

export async function sendNotificationToMany(
  clubId: string,
  userIds: string[],
  notification: Omit<SendNotificationParams, "clubId" | "userId">
): Promise<void> {
  await Promise.all(
    userIds.map((userId) =>
      sendNotification({ ...notification, clubId, userId })
    )
  );
}

// ---------------------------------------------------------------------------
// Role-based: sendNotificationToRole
// ---------------------------------------------------------------------------

export async function sendNotificationToRole(
  clubId: string,
  role: string,
  notification: Omit<SendNotificationParams, "clubId" | "userId">
): Promise<void> {
  const db = getFirestore();

  const usersSnapshot = await db
    .collection("users")
    .where("clubId", "==", clubId)
    .where("role", "==", role)
    .where("isActive", "==", true)
    .get();

  const userIds = usersSnapshot.docs.map((d) => d.id);

  if (userIds.length === 0) {
    console.log(
      `sendNotificationToRole: No active users with role "${role}" in club "${clubId}".`
    );
    return;
  }

  await sendNotificationToMany(clubId, userIds, notification);
}
