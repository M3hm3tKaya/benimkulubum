import { NextResponse } from "next/server";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "@benimkulubum/firebase/config";

const CLUB_ID = "club_demo_01";

const DEMO_USERS = [
  { id: "user_admin", email: "admin@yildizbinicilik.com", password: "Test1234!", displayName: "Ahmet Yildirim", firstName: "Ahmet", lastName: "Yildirim", role: "ADMIN", riderLevel: null, phone: "+90 532 111 22 33" },
  { id: "user_trainer1", email: "antrenor@yildizbinicilik.com", password: "Test1234!", displayName: "Elif Korkmaz", firstName: "Elif", lastName: "Korkmaz", role: "TRAINER", riderLevel: "ADVANCED", phone: "+90 533 222 33 44" },
  { id: "user_trainer2", email: "antrenor2@yildizbinicilik.com", password: "Test1234!", displayName: "Burak Demir", firstName: "Burak", lastName: "Demir", role: "TRAINER", riderLevel: "ADVANCED", phone: "+90 534 333 44 55" },
  { id: "user_groom1", email: "seyis@yildizbinicilik.com", password: "Test1234!", displayName: "Hasan Çelik", firstName: "Hasan", lastName: "Çelik", role: "GROOM", riderLevel: null, phone: "+90 535 444 55 66" },
  { id: "user_groom2", email: "seyis2@yildizbinicilik.com", password: "Test1234!", displayName: "Mustafa Kaya", firstName: "Mustafa", lastName: "Kaya", role: "GROOM", riderLevel: null, phone: "+90 536 555 66 77" },
  { id: "user_zeynep", email: "ogrenci1@gmail.com", password: "Test1234!", displayName: "Zeynep Arslan", firstName: "Zeynep", lastName: "Arslan", role: "MEMBER", riderLevel: "BEGINNER", phone: "+90 537 666 77 88", dateOfBirth: new Date(2015, 4, 12), guardian: { name: "Fatma Arslan", phone: "+905551234567", relation: "Anne" }, attendanceNote: "Annesi birakiyor, servisle donuyor" },
  { id: "user_cem", email: "ogrenci2@gmail.com", password: "Test1234!", displayName: "Cem Öztürk", firstName: "Cem", lastName: "Öztürk", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 538 777 88 99", dateOfBirth: new Date(1998, 7, 3), preferredHorseIds: ["horse_bora"] },
  { id: "user_deniz", email: "ogrenci3@gmail.com", password: "Test1234!", displayName: "Deniz Şahin", firstName: "Deniz", lastName: "Şahin", role: "MEMBER", riderLevel: "ADVANCED", phone: "+90 539 888 99 00", dateOfBirth: new Date(1990, 2, 20), preferredHorseIds: ["horse_firtina"] },
  { id: "user_mehmet", email: "atsahibi1@gmail.com", password: "Test1234!", displayName: "Mehmet Güler", firstName: "Mehmet", lastName: "Güler", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 540 999 00 11" },
  { id: "user_ayse", email: "atsahibi2@gmail.com", password: "Test1234!", displayName: "Ayşe Eren", firstName: "Ayşe", lastName: "Eren", role: "MEMBER", riderLevel: "ADVANCED", phone: "+90 541 000 11 22" },
  { id: "user_baris", email: "ogrenci4@gmail.com", password: "Test1234!", displayName: "Barış Yılmaz", firstName: "Barış", lastName: "Yılmaz", role: "MEMBER", riderLevel: "BEGINNER", phone: "+90 542 111 22 33" },
  { id: "user_selin", email: "ogrenci5@gmail.com", password: "Test1234!", displayName: "Selin Aksoy", firstName: "Selin", lastName: "Aksoy", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 543 222 33 44" },
];

export async function POST() {
  const results: { seedId: string; email: string; status: string; uid?: string; error?: string }[] = [];
  const uidMap: Record<string, string> = {};

  for (const u of DEMO_USERS) {
    try {
      let uid: string;

      try {
        // Yeni hesap oluşturmayı dene
        const credential = await createUserWithEmailAndPassword(auth, u.email, u.password);
        uid = credential.user.uid;
      } catch (createError: unknown) {
        const code = (createError as { code?: string })?.code;
        if (code === "auth/email-already-in-use") {
          // Zaten var — mevcut hesapla giriş yap, UID'yi al
          const credential = await signInWithEmailAndPassword(auth, u.email, u.password);
          uid = credential.user.uid;
        } else {
          throw createError;
        }
      }

      // Sadece gerçek UID ile TEK bir Firestore belgesi oluştur
      await setDoc(doc(db, "users", uid), {
        uid,
        email: u.email,
        displayName: u.displayName,
        firstName: u.firstName,
        lastName: u.lastName,
        role: u.role,
        riderLevel: u.riderLevel,
        phone: u.phone,
        isActive: true,
        clubId: CLUB_ID,
        createdAt: new Date(),
        ...((u as Record<string, unknown>).dateOfBirth ? { dateOfBirth: (u as Record<string, unknown>).dateOfBirth } : {}),
        ...((u as Record<string, unknown>).guardian ? { guardian: (u as Record<string, unknown>).guardian } : {}),
        ...((u as Record<string, unknown>).attendanceNote ? { attendanceNote: (u as Record<string, unknown>).attendanceNote } : {}),
        ...((u as Record<string, unknown>).preferredHorseIds ? { preferredHorseIds: (u as Record<string, unknown>).preferredHorseIds } : {}),
      }, { merge: true });

      uidMap[u.id] = uid;
      results.push({ seedId: u.id, email: u.email, status: "ok", uid });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      results.push({ seedId: u.id, email: u.email, status: "error", error: msg });
    }
  }

  const ok = results.filter(r => r.status === "ok").length;
  const errors = results.filter(r => r.status === "error").length;

  return NextResponse.json({
    success: errors === 0,
    created: ok,
    errors,
    password: "Test1234!",
    uidMap,
    results,
  });
}
