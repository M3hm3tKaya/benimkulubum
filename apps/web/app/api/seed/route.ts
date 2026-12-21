import { NextResponse } from "next/server";
import {
  collection,
  doc,
  setDoc,
  getDocs,
  writeBatch,
  deleteDoc,
} from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";

const CLUB_ID = "club_demo_01";

// ---- Inline seed data (no import issues) ----

function daysFromNow(days: number) {
  return new Date(Date.now() + days * 86400000);
}
function daysAgo(days: number) {
  return new Date(Date.now() - days * 86400000);
}
function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 3600000);
}
function dateAt(daysOffset: number, hours: number, minutes: number = 0) {
  const d = new Date(Date.now() + daysOffset * 86400000);
  d.setHours(hours, minutes, 0, 0);
  return d;
}
/** "YYYY-MM-DD" gun anahtari (yerel saat dilimi) */
function dayKey(daysOffset: number = 0) {
  const d = new Date(Date.now() + daysOffset * 86400000);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export async function POST() {
  const results: { step: string; status: string; count?: number; error?: string }[] = [];

  async function writeCollection(
    stepName: string,
    path: string,
    items: { id: string; [key: string]: unknown }[]
  ) {
    try {
      const batch = writeBatch(db);
      for (const item of items) {
        const { id, ...data } = item;
        batch.set(doc(db, path, id), data);
      }
      await batch.commit();
      results.push({ step: stepName, status: "ok", count: items.length });
    } catch (e) {
      results.push({ step: stepName, status: "error", error: String(e) });
    }
  }

  // 1. Club
  try {
    await setDoc(doc(db, "clubs", CLUB_ID), {
      name: "Yıldız Binicilik Kulübü",
      slug: "yildiz-binicilik",
      address: "Zekeriyaköy Mah. Orman Yolu Cad. No:42, Sarıyer / İstanbul",
      phone: "+90 212 345 67 89",
      settings: {
        boardingBaseFee: 15000,
        defaultLessonDuration: 30,
        timeSlots: {
          ownerPriority: { start: "08:00", end: "14:00" },
          lessonPriority: { start: "14:00", end: "21:00" },
        },
        // ---- Ders kategorisi fiyatlandirma (TL) ----
        lessonCategoryPricing: { FLAT_RIDE: 600, BASIC_TRAINING: 750, SHOW_JUMPING: 900 },
        // ---- At secme secenegi ----
        memberCanChooseHorse: true,
        // ---- Randevu baslarken varsayilan akis ----
        defaultWizardMode: "DATE_FIRST",
        // ---- Ilk baslayan (BEGINNER) uyeler icin on aciklama metni ----
        beginnerIntroText:
          "Binicilige hos geldiniz! Ilk dersinizden once lutfen uzun pantolon ve kapali ayakkabi ile geliniz. " +
          "Kask ve guvenlik ekipmani kulubumuz tarafindan saglanir. Dersten 15 dakika once tesiste olmanizi rica ederiz. " +
          "Saglik raporu ve muvafakatname belgelerinizin eksiksiz olmasi gerekmektedir.",
        // ---- Binici seviyesine gore secilebilir randevu turleri ----
        levelSelectableTypes: {
          BEGINNER: ["LESSON"],
          INTERMEDIATE: ["LESSON", "FREE_RIDE", "TRAINING", "GROUP_RIDE"],
          ADVANCED: ["LESSON", "FREE_RIDE", "TRAINING", "COMPETITION_PREP", "TRAIL_RIDE", "GROUP_RIDE"],
        },
        // ---- Ayni manejde bulunma kurallari ----
        blockStallionMareMix: true,
        levelMixPolicy: "WARN",
        // ---- Gruplu binis saat basi kota ----
        groupRideQuota: 5,
        // ---- Iptal cezalari ----
        cancellationPenaltyEnabled: true,
        cancellationPenaltyAmount: 250,
        // ---- Misafir gezinti ----
        guestRidePrice: 500,
        guestRideDurationMinutes: 15,
        // ---- WhatsApp asistan ----
        whatsappEnabled: true,
        whatsappNumber: "+905551112233",
        // ---- Federasyon iframe ----
        federationIframeUrl: "https://www.binicilik.org.tr",
        // ---- Ders sayaci bildirimi esigi ----
        packageLowThreshold: 2,
      },
      createdAt: new Date(),
    });
    results.push({ step: "Kulüp", status: "ok", count: 1 });
  } catch (e) {
    results.push({ step: "Kulüp", status: "error", error: String(e) });
  }

  // 2. Users
  const users = [
    { id: "user_admin", email: "admin@yildizbinicilik.com", displayName: "Ahmet Yıldırım", firstName: "Ahmet", lastName: "Yıldırım", role: "ADMIN", riderLevel: null, phone: "+90 532 111 22 33", isActive: true, clubId: CLUB_ID },
    { id: "user_trainer1", email: "antrenor@yildizbinicilik.com", displayName: "Elif Korkmaz", firstName: "Elif", lastName: "Korkmaz", role: "TRAINER", riderLevel: "ADVANCED", phone: "+90 533 222 33 44", isActive: true, clubId: CLUB_ID },
    { id: "user_trainer2", email: "antrenor2@yildizbinicilik.com", displayName: "Burak Demir", firstName: "Burak", lastName: "Demir", role: "TRAINER", riderLevel: "ADVANCED", phone: "+90 534 333 44 55", isActive: true, clubId: CLUB_ID },
    { id: "user_groom1", email: "seyis@yildizbinicilik.com", displayName: "Hasan Çelik", firstName: "Hasan", lastName: "Çelik", role: "GROOM", riderLevel: null, phone: "+90 535 444 55 66", isActive: true, clubId: CLUB_ID },
    { id: "user_groom2", email: "seyis2@yildizbinicilik.com", displayName: "Mustafa Kaya", firstName: "Mustafa", lastName: "Kaya", role: "GROOM", riderLevel: null, phone: "+90 536 555 66 77", isActive: true, clubId: CLUB_ID },
    { id: "user_zeynep", email: "ogrenci1@gmail.com", displayName: "Zeynep Arslan", firstName: "Zeynep", lastName: "Arslan", role: "MEMBER", riderLevel: "BEGINNER", phone: "+90 537 666 77 88", isActive: true, clubId: CLUB_ID, dateOfBirth: new Date(2015, 4, 12), guardian: { name: "Fatma Arslan", phone: "+905551234567", relation: "Anne" }, attendanceNote: "Annesi birakiyor, servisle donuyor", preferredHorseIds: ["horse_safak"] },
    { id: "user_cem", email: "ogrenci2@gmail.com", displayName: "Cem Öztürk", firstName: "Cem", lastName: "Öztürk", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 538 777 88 99", isActive: true, clubId: CLUB_ID, dateOfBirth: new Date("1990-08-20"), preferredHorseIds: ["horse_bora", "horse_aslan"] },
    { id: "user_deniz", email: "ogrenci3@gmail.com", displayName: "Deniz Şahin", firstName: "Deniz", lastName: "Şahin", role: "MEMBER", riderLevel: "ADVANCED", phone: "+90 539 888 99 00", isActive: true, clubId: CLUB_ID, dateOfBirth: new Date(1990, 2, 20), preferredHorseIds: ["horse_firtina"] },
    { id: "user_mehmet", email: "atsahibi1@gmail.com", displayName: "Mehmet Güler", firstName: "Mehmet", lastName: "Güler", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 540 999 00 11", isActive: true, clubId: CLUB_ID },
    { id: "user_ayse", email: "atsahibi2@gmail.com", displayName: "Ayşe Eren", firstName: "Ayşe", lastName: "Eren", role: "MEMBER", riderLevel: "ADVANCED", phone: "+90 541 000 11 22", isActive: true, clubId: CLUB_ID },
    { id: "user_baris", email: "ogrenci4@gmail.com", displayName: "Barış Yılmaz", firstName: "Barış", lastName: "Yılmaz", role: "MEMBER", riderLevel: "BEGINNER", phone: "+90 542 111 22 33", isActive: true, clubId: CLUB_ID },
    { id: "user_selin", email: "ogrenci5@gmail.com", displayName: "Selin Aksoy", firstName: "Selin", lastName: "Aksoy", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 543 222 33 44", isActive: true, clubId: CLUB_ID },
  ];
  await writeCollection("Kullanıcılar", "users", users);

  // 3. Horses
  const cp = `clubs/${CLUB_ID}`;
  const horses = [
    { id: "horse_yildiz", name: "Yıldız", breed: "Arap", age: 8, gender: "mare", color: "Doru", chipNumber: "TR-2018-00451", level: "BEGINNER", height: 155, weight: 420, bodyCondScore: 6, isClubOwned: true, isBoarder: false, paddockId: "A1", notes: "Sakin ve uyumlu.", photoUrls: [], ownerId: "" },
    { id: "horse_bora", name: "Bora", breed: "İngiliz", age: 12, gender: "gelding", color: "Al", chipNumber: "TR-2014-00234", level: "INTERMEDIATE", height: 168, weight: 510, bodyCondScore: 7, isClubOwned: true, isBoarder: false, paddockId: "A2", notes: "Tecrübeli ve güvenilir.", photoUrls: [], ownerId: "" },
    { id: "horse_firtina", name: "Fırtına", breed: "Holstain", age: 6, gender: "stallion", color: "Siyah", chipNumber: "TR-2020-00567", level: "ADVANCED", height: 172, weight: 550, bodyCondScore: 7, isClubOwned: true, isBoarder: false, paddockId: "A3", notes: "Yarışma atı.", photoUrls: [], ownerId: "" },
    { id: "horse_safak", name: "Şafak", breed: "Arap", age: 10, gender: "mare", color: "Kır", chipNumber: "TR-2016-00789", level: "BEGINNER", height: 152, weight: 400, bodyCondScore: 5, isClubOwned: true, isBoarder: false, paddockId: "A4", notes: "Çocuk derslerinde kullanılıyor.", photoUrls: [], ownerId: "" },
    { id: "horse_karamel", name: "Karamel", breed: "Haflinger", age: 14, gender: "gelding", color: "Doru", chipNumber: "TR-2012-00123", level: "BEGINNER", height: 148, weight: 480, bodyCondScore: 7, isClubOwned: true, isBoarder: false, paddockId: "A5", notes: "Terapi binicilik için uygun.", photoUrls: [], ownerId: "" },
    { id: "horse_sultan", name: "Sultan", breed: "Hanoverian", age: 9, gender: "stallion", color: "Koyu Doru", chipNumber: "TR-2017-00890", level: "ADVANCED", height: 175, weight: 580, bodyCondScore: 8, isClubOwned: false, isBoarder: true, paddockId: "B1", notes: "Pansiyon atı. Sahibi: Mehmet Güler", photoUrls: [], ownerId: "user_mehmet" },
    { id: "horse_ruzgar", name: "Rüzgar", breed: "Thoroughbred", age: 7, gender: "gelding", color: "Al", chipNumber: "TR-2019-00456", level: "INTERMEDIATE", height: 165, weight: 500, bodyCondScore: 6, isClubOwned: false, isBoarder: true, paddockId: "B2", notes: "Pansiyon atı. Sahibi: Mehmet Güler", photoUrls: [], ownerId: "user_mehmet" },
    { id: "horse_prenses", name: "Prenses", breed: "Lipizzaner", age: 11, gender: "mare", color: "Beyaz", chipNumber: "TR-2015-00678", level: "ADVANCED", height: 160, weight: 520, bodyCondScore: 7, isClubOwned: false, isBoarder: true, paddockId: "B3", notes: "Pansiyon atı. Sahibi: Ayşe Eren", photoUrls: [], ownerId: "user_ayse" },
    { id: "horse_bulut", name: "Bulut", breed: "Connemara", age: 15, gender: "gelding", color: "Boz", chipNumber: "TR-2011-00345", level: "BEGINNER", height: 145, weight: 390, bodyCondScore: 6, isClubOwned: true, isBoarder: false, paddockId: "A6", notes: "En yaşlı at. Yeni başlayanlar için ideal.", photoUrls: [], ownerId: "" },
    { id: "horse_aslan", name: "Aslan", breed: "Trakehner", age: 5, gender: "stallion", color: "Kestane", chipNumber: "TR-2021-00901", level: "INTERMEDIATE", height: 170, weight: 530, bodyCondScore: 8, isClubOwned: true, isBoarder: false, paddockId: "A7", notes: "Genç ve enerjik.", photoUrls: [], ownerId: "" },
  ];
  await writeCollection("Atlar", `${cp}/horses`, horses);

  // 4. Arenas
  const wh = { mon: { start: "08:00", end: "21:00" }, tue: { start: "08:00", end: "21:00" }, wed: { start: "08:00", end: "21:00" }, thu: { start: "08:00", end: "21:00" }, fri: { start: "08:00", end: "21:00" }, sat: { start: "08:00", end: "18:00" }, sun: { start: "09:00", end: "16:00" } };
  const arenas = [
    { id: "arena_ana", name: "Ana Manej", type: "indoor", capacity: 6, surface: "Kum", isActive: true, workingHours: wh },
    { id: "arena_acik", name: "Açık Manej", type: "outdoor", capacity: 8, surface: "Kum-Çim", isActive: true, workingHours: { ...wh, sun: { start: "09:00", end: "16:00" } } },
    { id: "arena_mini", name: "Mini Manej", type: "mini", capacity: 2, surface: "Kum", isActive: true, workingHours: { mon: { start: "09:00", end: "17:00" }, tue: { start: "09:00", end: "17:00" }, wed: { start: "09:00", end: "17:00" }, thu: { start: "09:00", end: "17:00" }, fri: { start: "09:00", end: "17:00" }, sat: { start: "09:00", end: "14:00" }, sun: { start: "00:00", end: "00:00" } } },
    { id: "arena_lonj", name: "Lonj Dairesi", type: "round_pen", capacity: 1, surface: "Kum", isActive: true, workingHours: { mon: { start: "08:00", end: "18:00" }, tue: { start: "08:00", end: "18:00" }, wed: { start: "08:00", end: "18:00" }, thu: { start: "08:00", end: "18:00" }, fri: { start: "08:00", end: "18:00" }, sat: { start: "08:00", end: "14:00" }, sun: { start: "00:00", end: "00:00" } } },
  ];
  await writeCollection("Manejler", `${cp}/arenas`, arenas);

  // 5. Stock
  const stock = [
    { id: "s1", name: "Yonca", category: "feed_hay", unit: "kg", currentQuantity: 2500, minimumQuantity: 500, unitPrice: 12, supplier: "Tarım Kooperatifi" },
    { id: "s2", name: "Saman", category: "feed_hay", unit: "kg", currentQuantity: 3000, minimumQuantity: 800, unitPrice: 6, supplier: "Tarım Kooperatifi" },
    { id: "s3", name: "Arpa Kırığı", category: "feed_grain", unit: "kg", currentQuantity: 600, minimumQuantity: 150, unitPrice: 15, supplier: "Tarım Kooperatifi" },
    { id: "s4", name: "Yulaf", category: "feed_grain", unit: "kg", currentQuantity: 300, minimumQuantity: 80, unitPrice: 20, supplier: "Tarım Kooperatifi" },
    { id: "s5", name: "Yulaf+Arpa Mix", category: "feed_grain", unit: "kg", currentQuantity: 400, minimumQuantity: 100, unitPrice: 22, supplier: "Premium Yem" },
    { id: "s6", name: "Timothy", category: "feed_hay", unit: "kg", currentQuantity: 800, minimumQuantity: 200, unitPrice: 18, supplier: "Premium Yem" },
    { id: "s7", name: "Elektrolit Plus", category: "supplement", unit: "kg", currentQuantity: 5, minimumQuantity: 2, unitPrice: 450, supplier: "VetSupply" },
    { id: "s8", name: "Vitamin E+Selenium", category: "supplement", unit: "kg", currentQuantity: 3, minimumQuantity: 1, unitPrice: 680, supplier: "VetSupply" },
    { id: "s9", name: "At Şampuanı", category: "grooming", unit: "litre", currentQuantity: 12, minimumQuantity: 3, unitPrice: 180, supplier: "EkipmanStore" },
    { id: "s10", name: "Yara Spreyi", category: "medicine", unit: "piece", currentQuantity: 6, minimumQuantity: 2, unitPrice: 280, supplier: "VetPharm" },
    { id: "s11", name: "Altlık Talaşı", category: "other", unit: "kg", currentQuantity: 5000, minimumQuantity: 1000, unitPrice: 3, supplier: "Kereste Ltd." },
  ];
  await writeCollection("Stok", `${cp}/stockItems`, stock);

  // 6. Feeding Plans
  const feedingPlans = [
    { id: "fp1", horseId: "horse_yildiz", horseName: "Yıldız", rations: [{ feedType: "hay", brand: "Yonca", amountKg: 3, time: "07:00", notes: "Sabah" }, { feedType: "grain", brand: "Arpa Kırığı", amountKg: 1.5, time: "07:30", notes: "" }, { feedType: "hay", brand: "Saman", amountKg: 2.5, time: "12:00", notes: "Öğle" }, { feedType: "hay", brand: "Yonca", amountKg: 3, time: "18:00", notes: "Akşam" }, { feedType: "grain", brand: "Arpa Kırığı", amountKg: 1, time: "18:30", notes: "" }], dailyTotalKg: 11, dailyCost: 185, isActive: true, createdById: "user_admin", notes: "Sabah yeminden önce taze su verilmeli." },
    { id: "fp2", horseId: "horse_firtina", horseName: "Fırtına", rations: [{ feedType: "hay", brand: "Yonca", amountKg: 4, time: "06:30", notes: "Sabah erken" }, { feedType: "grain", brand: "Yulaf+Arpa Mix", amountKg: 3, time: "07:00", notes: "Performans" }, { feedType: "hay", brand: "Timothy", amountKg: 3, time: "12:00", notes: "Öğle" }, { feedType: "grain", brand: "Yulaf+Arpa Mix", amountKg: 2, time: "12:30", notes: "" }, { feedType: "hay", brand: "Yonca", amountKg: 4, time: "18:00", notes: "Akşam" }, { feedType: "grain", brand: "Yulaf+Arpa Mix", amountKg: 2, time: "18:30", notes: "" }], dailyTotalKg: 18, dailyCost: 340, isActive: true, createdById: "user_admin", notes: "Antrenman günlerinde ekstra elektrolit." },
    { id: "fp3", horseId: "horse_bora", horseName: "Bora", rations: [{ feedType: "hay", brand: "Yonca", amountKg: 3.5, time: "07:00", notes: "Sabah" }, { feedType: "grain", brand: "Yulaf", amountKg: 2, time: "07:30", notes: "" }, { feedType: "hay", brand: "Saman", amountKg: 3, time: "12:00", notes: "Öğle" }, { feedType: "hay", brand: "Yonca", amountKg: 3, time: "18:00", notes: "Akşam" }, { feedType: "grain", brand: "Yulaf", amountKg: 1.5, time: "18:30", notes: "" }], dailyTotalKg: 13, dailyCost: 230, isActive: true, createdById: "user_admin", notes: "" },
    { id: "fp4", horseId: "horse_safak", horseName: "Şafak", rations: [{ feedType: "hay", brand: "Yonca", amountKg: 2.5, time: "07:00", notes: "Sabah" }, { feedType: "grain", brand: "Arpa Kırığı", amountKg: 1, time: "07:30", notes: "" }, { feedType: "hay", brand: "Saman", amountKg: 2, time: "12:00", notes: "Öğle" }, { feedType: "hay", brand: "Yonca", amountKg: 2.5, time: "18:00", notes: "Akşam" }], dailyTotalKg: 8, dailyCost: 147, isActive: true, createdById: "user_admin", notes: "" },
    { id: "fp5", horseId: "horse_sultan", horseName: "Sultan", rations: [{ feedType: "hay", brand: "Timothy", amountKg: 4, time: "07:00", notes: "Premium" }, { feedType: "grain", brand: "Yulaf+Arpa Mix", amountKg: 3, time: "07:30", notes: "" }, { feedType: "hay", brand: "Timothy", amountKg: 3, time: "12:00", notes: "" }, { feedType: "hay", brand: "Yonca", amountKg: 4, time: "18:00", notes: "" }, { feedType: "grain", brand: "Yulaf+Arpa Mix", amountKg: 2.5, time: "18:30", notes: "" }], dailyTotalKg: 16.5, dailyCost: 348, isActive: true, createdById: "user_admin", notes: "Sahibin tercihi: premium yemler." },
  ];
  await writeCollection("Beslenme Planları", `${cp}/feedingPlans`, feedingPlans);

  // 7. Health Records
  const health = [
    { id: "hr1", horseId: "horse_yildiz", type: "vaccination", date: daysAgo(30), description: "Yıllık tetanos ve influenza aşısı.", veterinarian: "Dr. Kemal Aydın", cost: 850, nextDueDate: daysFromNow(335), fileUrls: [] },
    { id: "hr2", horseId: "horse_yildiz", type: "farrier", date: daysAgo(15), description: "Ön ve arka tırnak bakımı. Nallar yenilendi.", veterinarian: "Usta İbrahim", cost: 600, nextDueDate: daysFromNow(30), fileUrls: [] },
    { id: "hr3", horseId: "horse_firtina", type: "vet_visit", date: daysAgo(7), description: "Genel sağlık kontrolü. Solunum ve kalp normal.", veterinarian: "Dr. Kemal Aydın", cost: 500, nextDueDate: daysFromNow(83), fileUrls: [] },
    { id: "hr4", horseId: "horse_firtina", type: "dental", date: daysAgo(60), description: "Diş bakımı. Keskin kenarlar törpülendi.", veterinarian: "Dr. Seda Toprak", cost: 1200, nextDueDate: daysFromNow(120), fileUrls: [] },
    { id: "hr5", horseId: "horse_bora", type: "vaccination", date: daysAgo(45), description: "Tetanos rapeli.", veterinarian: "Dr. Kemal Aydın", cost: 350, nextDueDate: daysFromNow(275), fileUrls: [] },
    { id: "hr6", horseId: "horse_sultan", type: "vaccination", date: daysAgo(40), description: "Tetanos + influenza + herpes aşısı.", veterinarian: "Dr. Seda Toprak", cost: 1500, nextDueDate: daysFromNow(320), fileUrls: [] },
    { id: "hr7", horseId: "horse_sultan", type: "parasite", date: daysAgo(20), description: "İç parazit ilacı (İvermektin).", veterinarian: "Dr. Kemal Aydın", cost: 200, nextDueDate: daysFromNow(70), fileUrls: [] },
    { id: "hr8", horseId: "horse_prenses", type: "vaccination", date: daysAgo(35), description: "Yıllık aşı takvimi tamamlandı.", veterinarian: "Dr. Seda Toprak", cost: 950, nextDueDate: daysFromNow(330), fileUrls: [] },
    { id: "hr9", horseId: "horse_ruzgar", type: "farrier", date: daysAgo(25), description: "Nal değişimi ve tırnak bakımı.", veterinarian: "Usta İbrahim", cost: 800, nextDueDate: daysFromNow(20), fileUrls: [] },
    { id: "hr10", horseId: "horse_karamel", type: "vet_visit", date: daysAgo(10), description: "Yaşa bağlı genel kontrol.", veterinarian: "Dr. Kemal Aydın", cost: 1000, nextDueDate: daysFromNow(80), fileUrls: [] },
  ];
  await writeCollection("Sağlık Kayıtları", `${cp}/healthRecords`, health);

  // 8. Equipment
  const equip = [
    { id: "eq1", name: "Wintec 500 Eyer", type: "saddle", status: "ACTIVE", purchaseCost: 18000, nextMaintenanceDate: daysFromNow(30), purchaseDate: daysAgo(365) },
    { id: "eq2", name: "Prestige Eyer", type: "saddle", status: "ACTIVE", purchaseCost: 35000, nextMaintenanceDate: daysFromNow(60), purchaseDate: daysAgo(200) },
    { id: "eq3", name: "Stubben Eyer", type: "saddle", status: "MAINTENANCE", purchaseCost: 28000, nextMaintenanceDate: null, purchaseDate: daysAgo(700) },
    { id: "eq4", name: "Deri Başlık Set A", type: "bridle", status: "ACTIVE", purchaseCost: 4500, purchaseDate: daysAgo(300) },
    { id: "eq5", name: "Deri Başlık Set B", type: "bridle", status: "ACTIVE", purchaseCost: 4500, purchaseDate: daysAgo(250) },
    { id: "eq6", name: "Martingal", type: "martingale", status: "ACTIVE", purchaseCost: 2200, purchaseDate: daysAgo(150) },
    { id: "eq7", name: "Ön Tozluk Seti", type: "boots", status: "ACTIVE", purchaseCost: 3200, purchaseDate: daysAgo(120) },
    { id: "eq8", name: "Kış Örtü Seti", type: "blanket", status: "ACTIVE", purchaseCost: 4800, purchaseDate: daysAgo(400) },
  ];
  await writeCollection("Ekipmanlar", `${cp}/equipment`, equip);

  // 9. Equipment Assignments
  const eqAssign = [
    { id: "ea1", equipmentId: "eq1", horseId: "horse_bora", horseName: "Bora", assignedAt: daysAgo(100), assignedBy: "user_admin" },
    { id: "ea2", equipmentId: "eq2", horseId: "horse_sultan", horseName: "Sultan", assignedAt: daysAgo(80), assignedBy: "user_admin" },
    { id: "ea3", equipmentId: "eq4", horseId: "horse_yildiz", horseName: "Yıldız", assignedAt: daysAgo(200), assignedBy: "user_admin" },
    { id: "ea4", equipmentId: "eq5", horseId: "horse_firtina", horseName: "Fırtına", assignedAt: daysAgo(150), assignedBy: "user_admin" },
    { id: "ea5", equipmentId: "eq7", horseId: "horse_firtina", horseName: "Fırtına", assignedAt: daysAgo(100), assignedBy: "user_admin" },
  ];
  await writeCollection("Ekipman Atamaları", `${cp}/equipmentAssignments`, eqAssign);

  // 10. Lesson Packages
  const packages = [
    { id: "pkg1", userId: "user_zeynep", name: "10'lu Başlangıç Paketi", totalLessons: 10, usedLessons: 6, price: 8000, startDate: daysAgo(60), expiryDate: daysFromNow(30), isActive: true },
    { id: "pkg2", userId: "user_cem", name: "Aylık Sınırsız", totalLessons: 20, usedLessons: 14, price: 12000, startDate: daysAgo(30), expiryDate: daysFromNow(15), isActive: true },
    { id: "pkg3", userId: "user_deniz", name: "10'lu İleri Paket", totalLessons: 10, usedLessons: 8, price: 15000, startDate: daysAgo(45), expiryDate: daysFromNow(14), isActive: true },
    { id: "pkg4", userId: "user_baris", name: "10'lu Başlangıç Paketi", totalLessons: 10, usedLessons: 3, price: 8000, startDate: daysAgo(21), expiryDate: daysFromNow(60), isActive: true },
    { id: "pkg5", userId: "user_selin", name: "Aylık Sınırsız", totalLessons: 20, usedLessons: 10, price: 12000, startDate: daysAgo(20), expiryDate: daysFromNow(10), isActive: true },
  ];
  await writeCollection("Ders Paketleri", `${cp}/lessonPackages`, packages);

  // 11. Payments
  const payments = [
    { id: "pay1", userId: "user_zeynep", memberName: "Zeynep Arslan", amount: 8000, paidAmount: 8000, dueDate: daysAgo(60), status: "PAID", category: "lesson", description: "10'lu Başlangıç Paketi" },
    { id: "pay2", userId: "user_cem", memberName: "Cem Öztürk", amount: 12000, paidAmount: 12000, dueDate: daysAgo(30), status: "PAID", category: "lesson", description: "Aylık Sınırsız" },
    { id: "pay3", userId: "user_deniz", memberName: "Deniz Şahin", amount: 15000, paidAmount: 15000, dueDate: daysAgo(45), status: "PAID", category: "lesson", description: "10'lu İleri Paket" },
    { id: "pay4", userId: "user_baris", memberName: "Barış Yılmaz", amount: 8000, paidAmount: 4000, dueDate: daysAgo(21), status: "PARTIAL", category: "lesson", description: "10'lu Başlangıç - 2. taksit bekleniyor" },
    { id: "pay5", userId: "user_selin", memberName: "Selin Aksoy", amount: 12000, paidAmount: 0, dueDate: daysAgo(5), status: "OVERDUE", category: "lesson", description: "Aylık Sınırsız - ödenmedi" },
    { id: "pay6", userId: "user_mehmet", memberName: "Mehmet Güler", amount: 15000, paidAmount: 15000, dueDate: daysAgo(30), status: "PAID", category: "boarding", description: "Sultan - Ocak pansiyon" },
    { id: "pay7", userId: "user_mehmet", memberName: "Mehmet Güler", amount: 15800, paidAmount: 0, dueDate: daysFromNow(5), status: "PENDING", category: "boarding", description: "Sultan - Şubat pansiyon" },
    { id: "pay8", userId: "user_ayse", memberName: "Ayşe Eren", amount: 16200, paidAmount: 16200, dueDate: daysAgo(30), status: "PAID", category: "boarding", description: "Prenses - Ocak pansiyon" },
    { id: "pay9", userId: "user_ayse", memberName: "Ayşe Eren", amount: 16500, paidAmount: 0, dueDate: daysFromNow(3), status: "PENDING", category: "boarding", description: "Prenses - Şubat pansiyon" },
    { id: "pay10", userId: "user_mehmet", memberName: "Mehmet Güler", amount: 3000, paidAmount: 0, dueDate: daysAgo(10), status: "OVERDUE", category: "veterinary", description: "Sultan veteriner kontrolü" },
  ];
  await writeCollection("Ödemeler", `${cp}/payments`, payments);

  // 12. Boarding Invoices
  const invoices = [
    { id: "bi1", horseId: "horse_sultan", horseName: "Sultan", month: "2026-01", baseFee: 15000, feedCost: 8200, vetCost: 3000, farrierCost: 1500, extraCost: 0, totalAmount: 27700, notes: "" },
    { id: "bi2", horseId: "horse_sultan", horseName: "Sultan", month: "2026-02", baseFee: 15000, feedCost: 7800, vetCost: 0, farrierCost: 0, extraCost: 500, totalAmount: 23300, notes: "" },
    { id: "bi3", horseId: "horse_ruzgar", horseName: "Rüzgar", month: "2026-01", baseFee: 15000, feedCost: 6500, vetCost: 1500, farrierCost: 1200, extraCost: 0, totalAmount: 24200, notes: "" },
    { id: "bi4", horseId: "horse_prenses", horseName: "Prenses", month: "2026-01", baseFee: 15000, feedCost: 7200, vetCost: 1000, farrierCost: 1500, extraCost: 800, totalAmount: 25500, notes: "" },
    { id: "bi5", horseId: "horse_prenses", horseName: "Prenses", month: "2026-02", baseFee: 15000, feedCost: 7500, vetCost: 0, farrierCost: 1500, extraCost: 0, totalAmount: 24000, notes: "" },
  ];
  await writeCollection("Pansiyon Faturaları", `${cp}/boardingInvoices`, invoices);

  // 13. Appointments (20 appointments)
  const appts = [
    { id: "a1", arenaId: "arena_ana", riderId: "user_zeynep", trainerId: "user_trainer1", horseId: "horse_yildiz", startTime: dateAt(-7, 14, 0), endTime: dateAt(-7, 14, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a2", arenaId: "arena_ana", riderId: "user_cem", trainerId: "user_trainer2", horseId: "horse_bora", startTime: dateAt(-7, 15, 0), endTime: dateAt(-7, 15, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a3", arenaId: "arena_acik", riderId: "user_deniz", trainerId: "user_trainer1", horseId: "horse_firtina", startTime: dateAt(-7, 15, 30), endTime: dateAt(-7, 16, 0), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a4", arenaId: "arena_acik", riderId: "user_mehmet", trainerId: null, horseId: "horse_sultan", startTime: dateAt(-6, 9, 0), endTime: dateAt(-6, 10, 0), type: "OWNER_RIDE", status: "COMPLETED", notes: "" },
    { id: "a5", arenaId: "arena_ana", riderId: "user_baris", trainerId: "user_trainer1", horseId: "horse_safak", startTime: dateAt(-5, 14, 0), endTime: dateAt(-5, 14, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a6", arenaId: "arena_ana", riderId: "user_selin", trainerId: "user_trainer2", horseId: "horse_aslan", startTime: dateAt(-5, 15, 0), endTime: dateAt(-5, 15, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a7", arenaId: "arena_acik", riderId: "user_ayse", trainerId: null, horseId: "horse_prenses", startTime: dateAt(-4, 10, 0), endTime: dateAt(-4, 11, 0), type: "OWNER_RIDE", status: "COMPLETED", notes: "" },
    { id: "a8", arenaId: "arena_ana", riderId: "user_zeynep", trainerId: "user_trainer1", horseId: "horse_karamel", startTime: dateAt(-3, 14, 0), endTime: dateAt(-3, 14, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a9", arenaId: "arena_ana", riderId: "user_cem", trainerId: "user_trainer2", horseId: "horse_aslan", startTime: dateAt(-3, 15, 0), endTime: dateAt(-3, 15, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a10", arenaId: "arena_acik", riderId: "user_deniz", trainerId: "user_trainer1", horseId: "horse_firtina", startTime: dateAt(-2, 15, 0), endTime: dateAt(-2, 15, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a11", arenaId: "arena_ana", riderId: "user_baris", trainerId: "user_trainer1", horseId: "horse_bulut", startTime: dateAt(-1, 14, 0), endTime: dateAt(-1, 14, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    { id: "a12", arenaId: "arena_ana", riderId: "user_selin", trainerId: "user_trainer2", horseId: "horse_bora", startTime: dateAt(-1, 15, 0), endTime: dateAt(-1, 15, 30), type: "LESSON", status: "COMPLETED", notes: "" },
    // Today and future
    { id: "a13", arenaId: "arena_ana", riderId: "user_zeynep", trainerId: "user_trainer1", horseId: "horse_yildiz", startTime: dateAt(0, 14, 0), endTime: dateAt(0, 14, 30), type: "LESSON", status: "CONFIRMED", notes: "", lessonCategory: "FLAT_RIDE", price: 600, trainerInstruction: "Bu ders dizgin kontrolu calisilacak, ogrenci gecen ders gerginlik yasadi. Sakin tempoda ilerleyin." },
    { id: "a14", arenaId: "arena_ana", riderId: "user_cem", trainerId: "user_trainer2", horseId: "horse_bora", startTime: dateAt(0, 15, 0), endTime: dateAt(0, 15, 30), type: "LESSON", status: "CONFIRMED", notes: "", lessonCategory: "BASIC_TRAINING", price: 750, trainerInstruction: "Trot gecislerinde tempo tutarliligi uzerinde durulacak." },
    { id: "a15", arenaId: "arena_acik", riderId: "user_deniz", trainerId: "user_trainer1", horseId: "horse_firtina", startTime: dateAt(1, 15, 30), endTime: dateAt(1, 16, 0), type: "LESSON", status: "CONFIRMED", notes: "", lessonCategory: "SHOW_JUMPING", price: 900 },
    { id: "a16", arenaId: "arena_acik", riderId: "user_mehmet", trainerId: null, horseId: "horse_sultan", startTime: dateAt(1, 9, 0), endTime: dateAt(1, 10, 0), type: "OWNER_RIDE", status: "CONFIRMED", notes: "" },
    { id: "a17", arenaId: "arena_ana", riderId: "user_baris", trainerId: "user_trainer1", horseId: "horse_safak", startTime: dateAt(2, 14, 0), endTime: dateAt(2, 14, 30), type: "LESSON", status: "PENDING", notes: "" },
    { id: "a18", arenaId: "arena_ana", riderId: "user_selin", trainerId: "user_trainer2", horseId: "horse_aslan", startTime: dateAt(2, 16, 0), endTime: dateAt(2, 16, 30), type: "LESSON", status: "PENDING", notes: "" },
    { id: "a19", arenaId: "arena_acik", riderId: "user_ayse", trainerId: null, horseId: "horse_prenses", startTime: dateAt(3, 10, 0), endTime: dateAt(3, 11, 0), type: "OWNER_RIDE", status: "CONFIRMED", notes: "" },
    { id: "a20", arenaId: "arena_lonj", riderId: "user_zeynep", trainerId: "user_trainer1", horseId: "horse_karamel", startTime: dateAt(5, 14, 0), endTime: dateAt(5, 14, 30), type: "LESSON", status: "PENDING", notes: "" },
  ];
  await writeCollection("Randevular", `${cp}/appointments`, appts);

  // 14. Observations
  const obs = [
    { id: "o1", horseId: "horse_yildiz", horseName: "Yıldız", groomId: "user_groom1", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "calm", lameness: false, wounds: false, flag: "NORMAL", notes: "Her şey normal.", photoUrls: [] },
    { id: "o2", horseId: "horse_firtina", horseName: "Fırtına", groomId: "user_groom1", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "restless", lameness: false, wounds: false, flag: "ATTENTION", notes: "Biraz huzursuz, rüzgarlı hava etkisi.", photoUrls: [] },
    { id: "o3", horseId: "horse_bora", horseName: "Bora", groomId: "user_groom2", date: daysAgo(1), appetite: "reduced", droppings: "soft", behavior: "calm", lameness: false, wounds: false, flag: "ATTENTION", notes: "Sabah yemini yarım bıraktı.", photoUrls: [] },
    { id: "o4", horseId: "horse_sultan", horseName: "Sultan", groomId: "user_groom1", date: daysAgo(2), appetite: "good", droppings: "normal", behavior: "calm", lameness: false, wounds: false, flag: "NORMAL", notes: "", photoUrls: [] },
    { id: "o5", horseId: "horse_ruzgar", horseName: "Rüzgar", groomId: "user_groom2", date: daysAgo(5), appetite: "good", droppings: "normal", behavior: "calm", lameness: true, wounds: false, flag: "URGENT", notes: "Sol ön bacakta hafif topallama, veteriner bilgilendirildi.", photoUrls: [] },
    { id: "o6", horseId: "horse_prenses", horseName: "Prenses", groomId: "user_groom1", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "calm", lameness: false, wounds: false, flag: "NORMAL", notes: "Her şey yolunda.", photoUrls: [] },
    { id: "o7", horseId: "horse_safak", horseName: "Şafak", groomId: "user_groom2", date: daysAgo(2), appetite: "good", droppings: "normal", behavior: "calm", lameness: false, wounds: false, flag: "NORMAL", notes: "", photoUrls: [] },
    { id: "o8", horseId: "horse_karamel", horseName: "Karamel", groomId: "user_groom1", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "lethargic", lameness: false, wounds: false, flag: "ATTENTION", notes: "Biraz hareketsiz, yaşına bağlı olabilir.", photoUrls: [] },
    { id: "o9", horseId: "horse_bulut", horseName: "Bulut", groomId: "user_groom2", date: daysAgo(3), appetite: "good", droppings: "normal", behavior: "calm", lameness: false, wounds: false, flag: "NORMAL", notes: "", photoUrls: [] },
    { id: "o10", horseId: "horse_aslan", horseName: "Aslan", groomId: "user_groom1", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "calm", lameness: false, wounds: false, flag: "NORMAL", notes: "Enerjik ve sağlıklı.", photoUrls: [] },
  ];
  await writeCollection("Gözlemler", `${cp}/observations`, obs);

  // 15. Trainer Notes
  const notes = [
    { id: "tn1", appointmentId: "a1", trainerId: "user_trainer1", riderId: "user_zeynep", horseId: "horse_yildiz", performance: 6, notes: "Adım çalışmasında ilerleme var. Denge konusunda çalışmaya devam.", levelUpRecommend: false, createdAt: dateAt(-7, 14, 30) },
    { id: "tn2", appointmentId: "a2", trainerId: "user_trainer2", riderId: "user_cem", horseId: "horse_bora", performance: 8, notes: "Trot geçişlerinde çok iyi. Galo çalışması başlayabiliriz.", levelUpRecommend: false, createdAt: dateAt(-7, 15, 30) },
    { id: "tn3", appointmentId: "a3", trainerId: "user_trainer1", riderId: "user_deniz", horseId: "horse_firtina", performance: 9, notes: "110cm parkur temiz geçildi. Yarışa hazır.", levelUpRecommend: false, createdAt: dateAt(-7, 16, 0) },
    { id: "tn4", appointmentId: "a5", trainerId: "user_trainer1", riderId: "user_baris", horseId: "horse_safak", performance: 5, notes: "İlk dersler. Binişe alışma aşamasında.", levelUpRecommend: false, createdAt: dateAt(-5, 14, 30) },
    { id: "tn5", appointmentId: "a6", trainerId: "user_trainer2", riderId: "user_selin", horseId: "horse_aslan", performance: 7, notes: "Dressage figür çalışmasında gelişim iyi.", levelUpRecommend: true, createdAt: dateAt(-5, 15, 30) },
    { id: "tn6", appointmentId: "a8", trainerId: "user_trainer1", riderId: "user_zeynep", horseId: "horse_karamel", performance: 7, notes: "Dizgin kontrolü gelişiyor. Duruş pozisyonu iyileşti.", levelUpRecommend: false, createdAt: dateAt(-3, 14, 30) },
    { id: "tn7", appointmentId: "a9", trainerId: "user_trainer2", riderId: "user_cem", horseId: "horse_aslan", performance: 8, notes: "Engel öncesi hazırlık çalışması başarılı.", levelUpRecommend: false, createdAt: dateAt(-3, 15, 30) },
    { id: "tn8", appointmentId: "a10", trainerId: "user_trainer1", riderId: "user_deniz", horseId: "horse_firtina", performance: 9, notes: "Kombinasyonlarda zamanlama mükemmel.", levelUpRecommend: false, createdAt: dateAt(-2, 15, 30) },
    { id: "tn9", appointmentId: "a11", trainerId: "user_trainer1", riderId: "user_baris", horseId: "horse_bulut", performance: 6, notes: "İlerleme var. Trot geçişleri düzeldi.", levelUpRecommend: false, createdAt: dateAt(-1, 14, 30) },
    { id: "tn10", appointmentId: "a12", trainerId: "user_trainer2", riderId: "user_selin", horseId: "horse_bora", performance: 7, notes: "Yanyana yürüyüş ve duraklamalarda kontrol artıyor.", levelUpRecommend: true, createdAt: dateAt(-1, 15, 30) },
  ];
  await writeCollection("Eğitmen Notları", `${cp}/trainerNotes`, notes);

  // 16. Competitions
  const comps = [
    { id: "comp1", name: "Yıldız Kulübü İç Turnuva - Bahar", date: daysFromNow(21), location: "Yıldız Binicilik Kulübü", type: "showjumping" },
    { id: "comp2", name: "İstanbul Bölgesi Dresaj Şampiyonası", date: daysFromNow(60), location: "Ataköy Hipodromu", type: "dressage" },
    { id: "comp3", name: "Kış Engel Atlama Kupası", date: daysAgo(30), location: "Kemer Country", type: "showjumping" },
  ];
  await writeCollection("Yarışmalar", `${cp}/competitions`, comps);

  // 17. Competition Entries
  const entries = [
    { id: "ce1", competitionId: "comp3", riderId: "user_deniz", horseId: "horse_firtina", ranking: 2, score: 0, time: "45.3", result: "2. - Sıfır hata" },
    { id: "ce2", competitionId: "comp3", riderId: "user_ayse", horseId: "horse_prenses", ranking: 5, score: 4, time: "52.1", result: "5. - 1 hata" },
    { id: "ce3", competitionId: "comp1", riderId: "user_deniz", horseId: "horse_firtina", ranking: null, score: null, time: null, result: null },
    { id: "ce4", competitionId: "comp1", riderId: "user_cem", horseId: "horse_bora", ranking: null, score: null, time: null, result: null },
  ];
  await writeCollection("Yarışma Kayıtları", `${cp}/competitionEntries`, entries);

  // 18. Membership Types
  const memTypes = [
    { id: "mt1", name: "Standart Üyelik", price: 500, period: "yearly" },
    { id: "mt2", name: "Premium Üyelik", price: 1500, period: "yearly" },
    { id: "mt3", name: "At Sahibi Üyelik", price: 2500, period: "yearly" },
    { id: "mt4", name: "Öğrenci Üyelik", price: 300, period: "yearly" },
  ];
  await writeCollection("Üyelik Türleri", `${cp}/membershipTypes`, memTypes);

  // 19. Membership Subs
  const memSubs = [
    { id: "ms1", userId: "user_zeynep", typeId: "mt4", typeName: "Öğrenci Üyelik", startDate: daysAgo(180), endDate: daysFromNow(185), isActive: true },
    { id: "ms2", userId: "user_cem", typeId: "mt1", typeName: "Standart Üyelik", startDate: daysAgo(120), endDate: daysFromNow(245), isActive: true },
    { id: "ms3", userId: "user_deniz", typeId: "mt2", typeName: "Premium Üyelik", startDate: daysAgo(90), endDate: daysFromNow(275), isActive: true },
    { id: "ms4", userId: "user_mehmet", typeId: "mt3", typeName: "At Sahibi Üyelik", startDate: daysAgo(200), endDate: daysFromNow(165), isActive: true },
    { id: "ms5", userId: "user_ayse", typeId: "mt3", typeName: "At Sahibi Üyelik", startDate: daysAgo(150), endDate: daysFromNow(215), isActive: true },
    { id: "ms6", userId: "user_baris", typeId: "mt4", typeName: "Öğrenci Üyelik", startDate: daysAgo(30), endDate: daysFromNow(335), isActive: true },
    { id: "ms7", userId: "user_selin", typeId: "mt1", typeName: "Standart Üyelik", startDate: daysAgo(60), endDate: daysFromNow(305), isActive: true },
  ];
  await writeCollection("Üyelik Abonelikleri", `${cp}/membershipSubs`, memSubs);

  // 20. Announcements
  const anns = [
    { id: "ann1", title: "Bahar Turnuvası Kayıtları Açıldı", content: "Yıldız Binicilik Kulübü Bahar İç Turnuvası için kayıtlar başlamıştır.", priority: "HIGH", targetRoles: ["MEMBER", "TRAINER"], authorId: "user_admin", createdAt: daysAgo(3) },
    { id: "ann2", title: "Manej Bakım Çalışması", content: "Ana Manej'de zemin yenileme çalışması yapılacaktır. 2 gün boyunca kapalı.", priority: "NORMAL", targetRoles: ["MEMBER", "TRAINER", "GROOM"], authorId: "user_admin", createdAt: daysAgo(5) },
    { id: "ann3", title: "Yeni Veteriner Anlaşma", content: "Dr. Seda Toprak ile anlaşmamız yenilenmiştir.", priority: "LOW", targetRoles: ["ADMIN", "TRAINER", "GROOM"], authorId: "user_admin", createdAt: daysAgo(7) },
    { id: "ann4", title: "Bayram Tatili Programı", content: "Bayram tatili boyunca ders programı değişecektir.", priority: "NORMAL", targetRoles: ["MEMBER", "TRAINER", "GROOM"], authorId: "user_admin", createdAt: daysAgo(10) },
  ];
  await writeCollection("Duyurular", `${cp}/announcements`, anns);

  // 21. Notifications
  const notifs = [
    { id: "n1", userId: "user_zeynep", title: "Yarın ders hatırlatma", body: "Yarın 14:00'te Ana Manej'de dersiniz var.", type: "appointment", isRead: false, createdAt: hoursAgo(2) },
    { id: "n2", userId: "user_selin", title: "Ödeme vadesi geçti", body: "Aylık Sınırsız paket ödemeniz vadesi geçmiştir.", type: "payment", isRead: false, createdAt: hoursAgo(5) },
    { id: "n3", userId: "user_groom1", title: "Yeni görev atandı", body: "Yıldız için tımarlık görevi atandı.", type: "task", isRead: true, createdAt: hoursAgo(12) },
    { id: "n4", userId: "user_trainer1", title: "Yeni binici kaydı", body: "Barış Yılmaz yeni başlangıç paketine kaydoldu.", type: "announcement", isRead: true, createdAt: daysAgo(1) },
    { id: "n5", userId: "user_admin", title: "Düşük stok uyarısı", body: "Arpa Kırığı stoku minimum seviyenin altında.", type: "stock", isRead: false, createdAt: daysAgo(2) },
    { id: "n6", userId: "user_admin", title: "Sağlık kontrolü hatırlatma", body: "Yıldız için nalbur randevusu yaklaşıyor.", type: "health", isRead: false, createdAt: daysAgo(1) },
    { id: "n7", userId: "user_mehmet", title: "Pansiyon faturası oluşturuldu", body: "Sultan - Şubat pansiyon faturası hazır.", type: "payment", isRead: false, createdAt: daysAgo(3) },
    { id: "n8", userId: "user_deniz", title: "2 ders hakkınız kaldı", body: "10'lu İleri Paket'te 2 ders hakkınız kalmıştır.", type: "payment", isRead: true, createdAt: daysAgo(4) },
  ];
  await writeCollection("Bildirimler", `${cp}/notifications`, notifs);

  // 22. Horse Documents
  const docs = [
    { id: "hd1", horseId: "horse_yildiz", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
    { id: "hd2", horseId: "horse_firtina", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
    { id: "hd3", horseId: "horse_bora", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
    { id: "hd4", horseId: "horse_sultan", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
    { id: "hd5", horseId: "horse_sultan", type: "insurance", title: "Sigorta Poliçesi", fileUrl: "", expiryDate: daysFromNow(180) },
    { id: "hd6", horseId: "horse_prenses", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
    { id: "hd7", horseId: "horse_prenses", type: "insurance", title: "Sigorta Poliçesi", fileUrl: "", expiryDate: daysFromNow(60) },
    { id: "hd8", horseId: "horse_ruzgar", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
    { id: "hd9", horseId: "horse_safak", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
    { id: "hd10", horseId: "horse_aslan", type: "passport", title: "FEI Pasaportu", fileUrl: "", expiryDate: daysFromNow(365) },
  ];
  await writeCollection("At Belgeleri", `${cp}/horseDocuments`, docs);

  // 23. Package Templates (ders paket sablonlari)
  // NOT: Kullanici id'si iceren alan yok; remap gerekmez.
  const packageTemplates = [
    { id: "tpl01", clubId: CLUB_ID, name: "Baslangic Paketi 8 Ders", totalLessons: 8, price: 4800, lessonCategory: "FLAT_RIDE", validityDays: 60, isActive: true, description: "Yeni baslayanlar icin", sortOrder: 1, createdAt: new Date() },
    { id: "tpl02", clubId: CLUB_ID, name: "Temel Egitim 10 Ders", totalLessons: 10, price: 7500, lessonCategory: "BASIC_TRAINING", validityDays: 90, isActive: true, description: "Temel egitim seviyesindeki biniciler icin", sortOrder: 2, createdAt: new Date() },
    { id: "tpl03", clubId: CLUB_ID, name: "Engel Atlama 12 Ders", totalLessons: 12, price: 10800, lessonCategory: "SHOW_JUMPING", validityDays: 90, isActive: true, description: "Engel atlama calisan ileri seviye biniciler icin", sortOrder: 3, createdAt: new Date() },
  ];
  await writeCollection("Paket Sablonlari", `${cp}/packageTemplates`, packageTemplates);

  // 24. Guest Rides (misafir ucretli gezinti - bugunun sirasi)
  // createdBy alani duz string user_* id'dir; uidMap remap mekanizmasina uyumludur.
  const guestRides = [
    { id: "gr1", clubId: CLUB_ID, guestName: "Emre Toprak", guestPhone: "+90 544 111 22 33", partySize: 1, date: dayKey(0), queueNumber: 1, status: "COMPLETED", amount: 500, isPaid: true, notes: "", createdBy: "user_admin", calledAt: hoursAgo(3), startedAt: hoursAgo(2.5), completedAt: hoursAgo(2), createdAt: hoursAgo(4) },
    { id: "gr2", clubId: CLUB_ID, guestName: "Gamze Aydin", guestPhone: "+90 545 222 33 44", partySize: 2, date: dayKey(0), queueNumber: 2, status: "IN_PROGRESS", amount: 1000, isPaid: true, notes: "Cift kisilik gezinti", createdBy: "user_admin", calledAt: hoursAgo(1), startedAt: hoursAgo(0.5), createdAt: hoursAgo(3) },
    { id: "gr3", clubId: CLUB_ID, guestName: "Tolga Sen", guestPhone: "+90 546 333 44 55", partySize: 1, date: dayKey(0), queueNumber: 3, status: "WAITING", amount: 500, isPaid: false, notes: "", createdBy: "user_admin", createdAt: hoursAgo(1) },
  ];
  await writeCollection("Misafir Gezintileri", `${cp}/guestRides`, guestRides);

  // 25. Horse Activity Logs (gunluk cikis / lonj takibi - bugun)
  // recordedBy alani duz string user_* id'dir; uidMap remap mekanizmasina uyumludur.
  const horseActivityLogs = [
    { id: "hal1", clubId: CLUB_ID, horseId: "horse_yildiz", horseName: "Yıldız", date: dayKey(0), activityType: "LUNGE", durationMinutes: 30, notes: "Lonj dairesinde sakin calisti.", recordedBy: "user_groom1", recordedByName: "Hasan Çelik", createdAt: hoursAgo(5) },
    { id: "hal2", clubId: CLUB_ID, horseId: "horse_bulut", horseName: "Bulut", date: dayKey(0), activityType: "TURNOUT", durationMinutes: 60, notes: "Padokta serbest birakildi.", recordedBy: "user_groom1", recordedByName: "Hasan Çelik", createdAt: hoursAgo(4) },
    { id: "hal3", clubId: CLUB_ID, horseId: "horse_sultan", horseName: "Sultan", date: dayKey(0), activityType: "WALKER", durationMinutes: 20, notes: "Yuruyus bandinda 20 dakika.", recordedBy: "user_groom1", recordedByName: "Hasan Çelik", createdAt: hoursAgo(2) },
  ];
  await writeCollection("At Aktivite Kayitlari", `${cp}/horseActivityLogs`, horseActivityLogs);

  // 26. Member Documents (uye saglik/efor raporlari, muvafakatname, lisans)
  // userId ve uploadedBy alanlari duz string user_* id'dir; uidMap remap mekanizmasina uyumludur.
  const memberDocuments = [
    { id: "md1", clubId: CLUB_ID, userId: "user_zeynep", userName: "Zeynep Arslan", type: "health_report", title: "Saglik Raporu", issueDate: daysAgo(90), expiryDate: daysFromNow(180), notes: "Binicilige engel durum yok.", uploadedBy: "user_admin", createdAt: daysAgo(90) },
    { id: "md2", clubId: CLUB_ID, userId: "user_zeynep", userName: "Zeynep Arslan", type: "consent", title: "Muvafakatname", issueDate: daysAgo(90), notes: "Velisi Fatma Arslan tarafindan imzalandi.", uploadedBy: "user_admin", createdAt: daysAgo(90) },
    { id: "md3", clubId: CLUB_ID, userId: "user_cem", userName: "Cem Öztürk", type: "effort_report", title: "Efor Testi Raporu", issueDate: daysAgo(160), expiryDate: daysFromNow(20), notes: "", uploadedBy: "user_admin", createdAt: daysAgo(160) },
    { id: "md4", clubId: CLUB_ID, userId: "user_deniz", userName: "Deniz Şahin", type: "license", title: "Binicilik Lisansi", issueDate: daysAgo(30), expiryDate: daysFromNow(365), notes: "TBF yarisma lisansi.", uploadedBy: "user_admin", createdAt: daysAgo(30) },
  ];
  await writeCollection("Uye Belgeleri", `${cp}/memberDocuments`, memberDocuments);

  // 27. Boarder Resources (pansiyoner calisma programi / video / kilavuz)
  // createdBy alani duz string user_* id'dir; uidMap remap mekanizmasina uyumludur.
  const boarderResources = [
    { id: "br1", clubId: CLUB_ID, title: "Haftalik Calisma Programi", type: "note", description: "Pansiyoner atlar icin haftalik plan", content: "Pazartesi ve Persembe lonj calismasi, Sali ve Cuma binis, Carsamba padok dinlenmesi, hafta sonu serbest calisma onerilir. Detaylar icin antrenorunuze danisiniz.", createdBy: "user_admin", createdAt: daysAgo(7) },
    { id: "br2", clubId: CLUB_ID, title: "Sultan Icin Lonj Teknigi Videosu", type: "video", description: "Sultan icin onerilen lonj calisma teknigi", url: "https://www.youtube.com/watch?v=SkKGtc8HXbo", horseId: "horse_sultan", horseName: "Sultan", createdBy: "user_admin", createdAt: daysAgo(5) },
    { id: "br3", clubId: CLUB_ID, title: "At Bakim Kilavuzu", type: "guide", description: "Tum pansiyoner at sahipleri icin genel bakim kilavuzu", url: "https://example.com/kilavuz/at-bakimi.pdf", createdBy: "user_admin", createdAt: daysAgo(10) },
  ];
  await writeCollection("Pansiyoner Kaynaklari", `${cp}/boarderResources`, boarderResources);

  const totalDocs = results.reduce((s, r) => s + (r.count || 0), 0);
  const errors = results.filter((r) => r.status === "error");

  return NextResponse.json({
    success: errors.length === 0,
    totalDocuments: totalDocs,
    totalSteps: results.length,
    errorCount: errors.length,
    results,
  });
}
