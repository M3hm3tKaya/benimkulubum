import {
  collection,
  doc,
  CollectionReference,
  DocumentReference,
  DocumentData,
} from "firebase/firestore";
import { db } from "./config";

// ── Generic helpers ──────────────────────────────────────────────────────────

/**
 * Returns a typed reference to the top-level "users" collection.
 */
export function getUsersRef(): CollectionReference<DocumentData> {
  return collection(db, "users");
}

/**
 * Returns a document reference for a specific club.
 */
export function getClubRef(clubId: string): DocumentReference<DocumentData> {
  return doc(db, "clubs", clubId);
}

/**
 * Returns a typed reference to a sub-collection under a specific club.
 */
export function getClubCollection(
  clubId: string,
  collectionName: string
): CollectionReference<DocumentData> {
  return collection(db, "clubs", clubId, collectionName);
}

// ── Specific sub-collection helpers ──────────────────────────────────────────

export function getHorsesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "horses");
}

export function getArenasRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "arenas");
}

export function getAppointmentsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "appointments");
}

export function getHealthRecordsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "healthRecords");
}

export function getFeedingPlansRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "feedingPlans");
}

export function getFeedingLogsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "feedingLogs");
}

export function getObservationsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "observations");
}

export function getTasksRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "tasks");
}

export function getPaymentsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "payments");
}

export function getLessonPackagesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "lessonPackages");
}

export function getStockItemsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "stockItems");
}

export function getEquipmentRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "equipment");
}

export function getAnnouncementsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "announcements");
}

export function getNotificationsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "notifications");
}

export function getCompetitionsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "competitions");
}

export function getMembershipTypesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "membershipTypes");
}

export function getMembershipSubsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "membershipSubs");
}

export function getMemberDocumentsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "memberDocuments");
}

export function getHorseActivityLogsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "horseActivityLogs");
}

export function getGuestRidesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "guestRides");
}

export function getPackageTemplatesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "packageTemplates");
}

export function getBoarderResourcesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "boarderResources");
}

export function getSlotReservationsRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "slotReservations");
}

export function getTrainerNotesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "trainerNotes");
}

export function getBoardingInvoicesRef(clubId: string): CollectionReference<DocumentData> {
  return getClubCollection(clubId, "boardingInvoices");
}
