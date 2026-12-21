import { NextResponse } from "next/server";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";

const CLUB_ID = "club_demo_01";

const SUB_COLLECTIONS = [
  "horses",
  "arenas",
  "stockItems",
  "feedingPlans",
  "healthRecords",
  "equipment",
  "equipmentAssignments",
  "lessonPackages",
  "payments",
  "boardingInvoices",
  "appointments",
  "observations",
  "trainerNotes",
  "competitions",
  "competitionEntries",
  "membershipTypes",
  "membershipSubs",
  "announcements",
  "notifications",
  "horseDocuments",
  "tasks",
  "feedingLogs",
  "packageTemplates",
  "guestRides",
  "horseActivityLogs",
  "memberDocuments",
  "boarderResources",
  "slotReservations",
];

export async function GET() {
  const results: Record<string, { count: number; sample?: Record<string, unknown> }> = {};

  // Check users (top-level)
  try {
    const usersSnap = await getDocs(collection(db, "users"));
    results["users"] = {
      count: usersSnap.size,
      sample: usersSnap.size > 0 ? { id: usersSnap.docs[0].id, ...usersSnap.docs[0].data() } : undefined,
    };
  } catch (e) {
    results["users"] = { count: -1, sample: { error: String(e) } };
  }

  // Check club
  try {
    const clubSnap = await getDocs(collection(db, "clubs"));
    results["clubs"] = {
      count: clubSnap.size,
      sample: clubSnap.size > 0 ? { id: clubSnap.docs[0].id, ...clubSnap.docs[0].data() } : undefined,
    };
  } catch (e) {
    results["clubs"] = { count: -1, sample: { error: String(e) } };
  }

  // Check sub-collections
  for (const col of SUB_COLLECTIONS) {
    try {
      const snap = await getDocs(collection(db, `clubs/${CLUB_ID}/${col}`));
      results[col] = {
        count: snap.size,
        sample: snap.size > 0 ? { id: snap.docs[0].id, ...snap.docs[0].data() } : undefined,
      };
    } catch (e) {
      results[col] = { count: -1, sample: { error: String(e) } };
    }
  }

  const totalDocs = Object.values(results).reduce((sum, r) => sum + Math.max(0, r.count), 0);

  return NextResponse.json({
    clubId: CLUB_ID,
    totalDocuments: totalDocs,
    collections: results,
  });
}
