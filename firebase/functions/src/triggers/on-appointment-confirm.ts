/**
 * Cloud Function Trigger: onAppointmentConfirm
 *
 * When an appointment status changes to CONFIRMED, this function automatically
 * creates three tasks for the assigned groom:
 *   1. GROOMING  -- 45 minutes before the lesson start
 *   2. TACK_UP   -- 20 minutes before the lesson start
 *   3. COOL_DOWN -- at the lesson end time
 *
 * Trigger path: clubs/{clubId}/appointments/{appointmentId}
 */

import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Parse a "HH:MM" time string and a Date into a Firestore-compatible Date,
 * then offset by the given minutes.
 */
function buildScheduledAt(
  dateValue: FirebaseFirestore.Timestamp | Date | string,
  timeStr: string,
  offsetMinutes: number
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
  baseDate.setMinutes(baseDate.getMinutes() + offsetMinutes);

  return baseDate;
}

// ---------------------------------------------------------------------------
// Checklist templates per task type
// ---------------------------------------------------------------------------

const GROOMING_CHECKLIST = [
  { item: "Tirasi kontrol et", done: false },
  { item: "Toynaklari temizle", done: false },
  { item: "Yele ve kuyrugu tara", done: false },
  { item: "Vucut firsala", done: false },
];

const TACK_UP_CHECKLIST = [
  { item: "Eyeri yerlesstir", done: false },
  { item: "Basligi tak", done: false },
  { item: "Ozengi boyunu ayarla", done: false },
  { item: "Kolan sikiligin kontrol et", done: false },
];

const COOL_DOWN_CHECKLIST = [
  { item: "Eyeri cikar", done: false },
  { item: "Teri sil", done: false },
  { item: "Su ver", done: false },
  { item: "Bacaklari kontrol et", done: false },
  { item: "Boksina gotur", done: false },
];

// ---------------------------------------------------------------------------
// Cloud Function
// ---------------------------------------------------------------------------

export const onAppointmentConfirm = onDocumentUpdated(
  "clubs/{clubId}/appointments/{appointmentId}",
  async (event) => {
    const db = getFirestore();

    const beforeData = event.data?.before.data();
    const afterData = event.data?.after.data();

    if (!beforeData || !afterData) {
      return;
    }

    // Only proceed when status changes TO "CONFIRMED"
    if (
      beforeData.status === afterData.status ||
      afterData.status !== "CONFIRMED"
    ) {
      return;
    }

    const clubId = event.params.clubId;
    const appointmentId = event.params.appointmentId;

    const horseId: string = afterData.horseId ?? "";
    const horseName: string = afterData.horseName ?? "";
    const appointmentDate = afterData.date;
    const startTime: string = afterData.startTime ?? "09:00";
    const endTime: string = afterData.endTime ?? "10:00";

    // -----------------------------------------------------------------------
    // Find an available groom in this club
    // -----------------------------------------------------------------------

    let groomId = "";
    let groomName = "";

    try {
      const groomsSnapshot = await db
        .collection("users")
        .where("clubId", "==", clubId)
        .where("role", "==", "GROOM")
        .where("isActive", "==", true)
        .limit(1)
        .get();

      if (!groomsSnapshot.empty) {
        const groomDoc = groomsSnapshot.docs[0];
        groomId = groomDoc.id;
        groomName = groomDoc.data().displayName ?? "Seyis";
      }
    } catch (err) {
      console.error("Error finding groom:", err);
    }

    // -----------------------------------------------------------------------
    // Create task documents
    // -----------------------------------------------------------------------

    const tasksRef = db.collection(`clubs/${clubId}/tasks`);
    const now = FieldValue.serverTimestamp();

    const taskBase = {
      clubId,
      horseId,
      horseName,
      appointmentId,
      assignedTo: groomId,
      assignedToName: groomName,
      status: "PENDING",
      priority: 2,
      createdAt: now,
      updatedAt: now,
    };

    // 1) GROOMING task -- 45 minutes before lesson
    const groomingScheduledAt = buildScheduledAt(
      appointmentDate,
      startTime,
      -45
    );

    // 2) TACK_UP task -- 20 minutes before lesson
    const tackUpScheduledAt = buildScheduledAt(
      appointmentDate,
      startTime,
      -20
    );

    // 3) COOL_DOWN task -- at lesson end time
    const coolDownScheduledAt = buildScheduledAt(
      appointmentDate,
      endTime,
      0
    );

    const batch = db.batch();

    const groomingRef = tasksRef.doc();
    batch.set(groomingRef, {
      ...taskBase,
      id: groomingRef.id,
      type: "GROOMING",
      title: `Timarlik: ${horseName}`,
      description: `${horseName} icin ders oncesi timarlik. Ders saati: ${startTime}`,
      dueDate: groomingScheduledAt,
      dueTime: formatTime(groomingScheduledAt),
      checklist: GROOMING_CHECKLIST,
    });

    const tackUpRef = tasksRef.doc();
    batch.set(tackUpRef, {
      ...taskBase,
      id: tackUpRef.id,
      type: "TACK_UP",
      title: `Takimlama: ${horseName}`,
      description: `${horseName} icin ders oncesi takimlama. Ders saati: ${startTime}`,
      dueDate: tackUpScheduledAt,
      dueTime: formatTime(tackUpScheduledAt),
      checklist: TACK_UP_CHECKLIST,
    });

    const coolDownRef = tasksRef.doc();
    batch.set(coolDownRef, {
      ...taskBase,
      id: coolDownRef.id,
      type: "COOL_DOWN",
      title: `Sogutma: ${horseName}`,
      description: `${horseName} icin ders sonrasi sogutma. Ders bitis: ${endTime}`,
      dueDate: coolDownScheduledAt,
      dueTime: formatTime(coolDownScheduledAt),
      checklist: COOL_DOWN_CHECKLIST,
    });

    try {
      await batch.commit();
      console.log(
        `Created 3 groom tasks for appointment ${appointmentId} ` +
          `(horse: ${horseName}, groom: ${groomName || "unassigned"})`
      );
    } catch (err) {
      console.error("Error creating groom tasks:", err);
    }
  }
);

// ---------------------------------------------------------------------------
// Format helper
// ---------------------------------------------------------------------------

function formatTime(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}
