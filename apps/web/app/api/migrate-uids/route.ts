import { NextResponse } from "next/server";
import {
  collection,
  doc,
  getDocs,
  updateDoc,
  getDoc,
} from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";

const CLUB_ID = "club_demo_01";
const CP = `clubs/${CLUB_ID}`;

// Placeholder ID'lerden gerçek UID'lere mapping oluştur
async function buildUidMap(): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  const usersSnap = await getDocs(collection(db, "users"));

  for (const d of usersSnap.docs) {
    const data = d.data();
    // Eski placeholder belgelerde realUid alanı var
    if (data.realUid) {
      map[d.id] = data.realUid;
    }
  }
  return map;
}

// Bir koleksiyondaki belirli alanları güncelle
async function updateCollection(
  colPath: string,
  fields: string[],
  uidMap: Record<string, string>
): Promise<{ updated: number; skipped: number }> {
  const snap = await getDocs(collection(db, colPath));
  let updated = 0;
  let skipped = 0;

  for (const d of snap.docs) {
    const data = d.data();
    const updates: Record<string, string> = {};

    for (const field of fields) {
      const oldVal = data[field];
      if (oldVal && typeof oldVal === "string" && uidMap[oldVal]) {
        updates[field] = uidMap[oldVal];
      }
    }

    if (Object.keys(updates).length > 0) {
      await updateDoc(doc(db, colPath, d.id), updates);
      updated++;
    } else {
      skipped++;
    }
  }

  return { updated, skipped };
}

export async function POST() {
  const results: { collection: string; updated: number; skipped: number; error?: string }[] = [];

  try {
    // 1. UID mapping oluştur
    const uidMap = await buildUidMap();
    const mapSize = Object.keys(uidMap).length;

    if (mapSize === 0) {
      return NextResponse.json({
        success: false,
        error: "UID mapping bulunamadı. Önce create-users API'sini çalıştırın.",
        map: uidMap,
      });
    }

    // 2. Her koleksiyondaki referansları güncelle
    const updates: { name: string; path: string; fields: string[] }[] = [
      { name: "Randevular", path: `${CP}/appointments`, fields: ["riderId", "trainerId"] },
      { name: "Eğitmen Notları", path: `${CP}/trainerNotes`, fields: ["trainerId", "riderId"] },
      { name: "Ödemeler", path: `${CP}/payments`, fields: ["userId"] },
      { name: "Ders Paketleri", path: `${CP}/lessonPackages`, fields: ["userId"] },
      { name: "Gözlemler", path: `${CP}/observations`, fields: ["groomId"] },
      { name: "Bildirimler", path: `${CP}/notifications`, fields: ["userId"] },
      { name: "Üyelik Abonelikleri", path: `${CP}/membershipSubs`, fields: ["userId"] },
      { name: "Atlar", path: `${CP}/horses`, fields: ["ownerId"] },
      { name: "Ekipman Atamaları", path: `${CP}/equipmentAssignments`, fields: ["assignedBy"] },
      { name: "Beslenme Planları", path: `${CP}/feedingPlans`, fields: ["createdById"] },
      { name: "Duyurular", path: `${CP}/announcements`, fields: ["authorId"] },
      { name: "Pansiyon Faturaları", path: `${CP}/boardingInvoices`, fields: ["ownerId"] },
      { name: "Sağlık Kayıtları", path: `${CP}/healthRecords`, fields: ["recordedBy"] },
      { name: "Uye Belgeleri", path: `${CP}/memberDocuments`, fields: ["userId", "uploadedBy"] },
      { name: "Gunluk Cikis Kayitlari", path: `${CP}/horseActivityLogs`, fields: ["recordedBy"] },
      { name: "Misafir Gezintileri", path: `${CP}/guestRides`, fields: ["createdBy"] },
      { name: "Pansiyoner Kaynaklari", path: `${CP}/boarderResources`, fields: ["createdBy"] },
      { name: "Saat Rezervasyonlari", path: `${CP}/slotReservations`, fields: ["ownerId"] },
    ];

    for (const u of updates) {
      try {
        const result = await updateCollection(u.path, u.fields, uidMap);
        results.push({ collection: u.name, ...result });
      } catch (e) {
        results.push({ collection: u.name, updated: 0, skipped: 0, error: String(e) });
      }
    }

    const totalUpdated = results.reduce((s, r) => s + r.updated, 0);
    const totalErrors = results.filter(r => r.error).length;

    return NextResponse.json({
      success: totalErrors === 0,
      uidMapSize: mapSize,
      uidMap,
      totalUpdated,
      results,
    });

  } catch (e) {
    return NextResponse.json({
      success: false,
      error: String(e),
      results,
    });
  }
}
