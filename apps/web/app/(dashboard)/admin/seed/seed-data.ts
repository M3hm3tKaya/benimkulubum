// Timestamp yerine Date kullanıyoruz - Firestore otomatik dönüştürür


// ============================================================================
// Helper functions
// ============================================================================

function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * 86400000);
}
function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86400000);
}
function hoursAgo(hours: number): Date {
  return new Date(Date.now() - hours * 3600000);
}
function todayAt(hours: number, minutes: number = 0): Date {
  const d = new Date();
  d.setHours(hours, minutes, 0, 0);
  return d;
}
function dateAt(daysOffset: number, hours: number, minutes: number = 0): Date {
  const d = new Date(Date.now() + daysOffset * 86400000);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

// ============================================================================
// CLUB
// ============================================================================

export const CLUB_ID = "club_demo_01";

export const CLUB_DATA = {
  name: "Yıldız Binicilik Kulübü",
  slug: "yildiz-binicilik",
  address: "Zekeriyaköy Mah. Orman Yolu Cad. No:42, Sarıyer / İstanbul",
  phone: "+90 212 345 67 89",
  logoUrl: "",
  settings: {
    boardingBaseFee: 15000,
    defaultLessonDuration: 30,
    timeSlots: {
      ownerPriority: { start: "08:00", end: "14:00" },
      lessonPriority: { start: "14:00", end: "21:00" },
    },
    // Appointment settings (admin-configurable)
    timeSlotStart: "07:00",
    timeSlotEnd: "20:30",
    timeSlotIntervalMinutes: 30,
    adminDurationOptions: [30, 45, 60],
    memberDurationOptions: [30, 45, 60, 90, 120],
    defaultDuration: 60,
    ownerPriorityStart: "08:00",
    ownerPriorityEnd: "14:00",
    lessonPriorityStart: "14:00",
    lessonPriorityEnd: "21:00",
    bookingLeadTimeHours: 2,
    cancellationDeadlineHours: 24,
    maxRidersPerLesson: 6,
    defaultMaxDailyLessons: 3,
    defaultMaxDailyWorkMinutes: 180,
    dailyLimitEnforcement: "SOFT",
    memberSelectableTypes: ["LESSON", "FREE_RIDE", "TRAINING", "COMPETITION_PREP"],
    levelCompatibility: {
      BEGINNER: { BEGINNER: "COMPATIBLE", INTERMEDIATE: "CONDITIONAL", ADVANCED: "INCOMPATIBLE" },
      INTERMEDIATE: { BEGINNER: "COMPATIBLE", INTERMEDIATE: "COMPATIBLE", ADVANCED: "CONDITIONAL" },
      ADVANCED: { BEGINNER: "COMPATIBLE", INTERMEDIATE: "COMPATIBLE", ADVANCED: "COMPATIBLE" },
    },
    // ---- Yeni ozellik ayarlari ----
    lessonCategoryPricing: { FLAT_RIDE: 600, BASIC_TRAINING: 750, SHOW_JUMPING: 900 },
    memberCanChooseHorse: true,
    defaultWizardMode: "DATE_FIRST",
    beginnerIntroText:
      "Binicilige hos geldiniz! Ilk dersinizden once lutfen uzun pantolon ve kapali ayakkabi ile geliniz. " +
      "Kask ve guvenlik ekipmani kulubumuz tarafindan saglanir. Dersten 15 dakika once tesiste olmanizi rica ederiz.",
    levelSelectableTypes: {
      BEGINNER: ["LESSON"],
      INTERMEDIATE: ["LESSON", "FREE_RIDE", "TRAINING", "GROUP_RIDE"],
      ADVANCED: ["LESSON", "FREE_RIDE", "TRAINING", "COMPETITION_PREP", "TRAIL_RIDE", "GROUP_RIDE"],
    },
    blockStallionMareMix: true,
    levelMixPolicy: "WARN",
    groupRideQuota: 5,
    cancellationPenaltyEnabled: true,
    cancellationPenaltyAmount: 250,
    guestRidePrice: 500,
    guestRideDurationMinutes: 15,
    whatsappEnabled: true,
    whatsappNumber: "+905551112233",
    federationIframeUrl: "https://www.binicilik.org.tr",
    packageLowThreshold: 2,
  },
};

// ============================================================================
// USERS (12)
// ============================================================================

export const USER_DATA = [
  { id: "user_admin", email: "admin@yildizbinicilik.com", firstName: "Ahmet", lastName: "Yıldırım", role: "ADMIN", phone: "+90 532 111 22 33", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(365) },
  { id: "user_trainer1", email: "antrenor@yildizbinicilik.com", firstName: "Elif", lastName: "Korkmaz", role: "TRAINER", riderLevel: "ADVANCED", phone: "+90 533 222 33 44", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(300) },
  { id: "user_trainer2", email: "antrenor2@yildizbinicilik.com", firstName: "Burak", lastName: "Demir", role: "TRAINER", riderLevel: "ADVANCED", phone: "+90 534 333 44 55", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(280) },
  { id: "user_groom1", email: "seyis@yildizbinicilik.com", firstName: "Hasan", lastName: "Çelik", role: "GROOM", phone: "+90 535 444 55 66", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(350) },
  { id: "user_groom2", email: "seyis2@yildizbinicilik.com", firstName: "Mustafa", lastName: "Kaya", role: "GROOM", phone: "+90 536 555 66 77", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(320) },
  { id: "user_zeynep", email: "ogrenci1@gmail.com", firstName: "Zeynep", lastName: "Arslan", role: "MEMBER", riderLevel: "BEGINNER", phone: "+90 537 666 77 88", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(180), dateOfBirth: new Date(2015, 4, 12), guardian: { name: "Fatma Arslan", phone: "+90 555 123 45 67", relation: "Anne" }, attendanceNote: "Annesi birakiyor, servisle donuyor" },
  { id: "user_cem", email: "ogrenci2@gmail.com", firstName: "Cem", lastName: "Öztürk", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 538 777 88 99", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(150), dateOfBirth: new Date(1998, 7, 3), preferredHorseIds: ["horse_bora"] },
  { id: "user_deniz", email: "ogrenci3@gmail.com", firstName: "Deniz", lastName: "Şahin", role: "MEMBER", riderLevel: "ADVANCED", phone: "+90 539 888 99 00", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(200), dateOfBirth: new Date(1990, 2, 20), preferredHorseIds: ["horse_firtina"] },
  { id: "user_mehmet", email: "atsahibi1@gmail.com", firstName: "Mehmet", lastName: "Güler", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 540 999 00 11", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(250) },
  { id: "user_ayse", email: "atsahibi2@gmail.com", firstName: "Ayşe", lastName: "Eren", role: "MEMBER", riderLevel: "ADVANCED", phone: "+90 541 000 11 22", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(220) },
  { id: "user_baris", email: "ogrenci4@gmail.com", firstName: "Barış", lastName: "Yılmaz", role: "MEMBER", riderLevel: "BEGINNER", phone: "+90 542 111 22 33", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(30) },
  { id: "user_selin", email: "ogrenci5@gmail.com", firstName: "Selin", lastName: "Aksoy", role: "MEMBER", riderLevel: "INTERMEDIATE", phone: "+90 543 222 33 44", isActive: true, clubId: CLUB_ID, createdAt: daysAgo(60) },
];

// ============================================================================
// HORSES (10)
// ============================================================================

export const HORSES_DATA = [
  { id: "horse_yildiz", name: "Yıldız", breed: "Arap", dateOfBirth: "2018-03-15", gender: "mare", color: "Doru", microchipNumber: "TR-2018-00451", level: "BEGINNER", height: 155, weight: 420, bodyCondScore: "6", isClubOwned: true, ownerId: "", notes: "Sakin ve uyumlu. Başlangıç seviyesi biniciler için ideal.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_bora", name: "Bora", breed: "İngiliz", dateOfBirth: "2014-06-20", gender: "gelding", color: "Al", microchipNumber: "TR-2014-00234", level: "INTERMEDIATE", height: 168, weight: 510, bodyCondScore: "7", isClubOwned: true, ownerId: "", notes: "Tecrübeli ve güvenilir. Orta seviye eğitimde kullanılıyor.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_firtina", name: "Fırtına", breed: "Holstain", dateOfBirth: "2020-01-10", gender: "stallion", color: "Siyah", microchipNumber: "TR-2020-00567", level: "ADVANCED", height: 172, weight: 550, bodyCondScore: "7", isClubOwned: true, ownerId: "", notes: "Yarışma atı. Sadece ileri seviye binicilerle çalışır.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_safak", name: "Şafak", breed: "Arap", dateOfBirth: "2016-04-05", gender: "mare", color: "Kır", microchipNumber: "TR-2016-00789", level: "BEGINNER", height: 152, weight: 400, bodyCondScore: "5", isClubOwned: true, ownerId: "", notes: "Çocuk derslerinde sıklıkla kullanılıyor. Çok sakin.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_karamel", name: "Karamel", breed: "Haflinger", dateOfBirth: "2012-08-12", gender: "gelding", color: "Doru", microchipNumber: "TR-2012-00123", level: "BEGINNER", height: 148, weight: 480, bodyCondScore: "7", isClubOwned: true, ownerId: "", notes: "Yaşlı ama sağlıklı. Terapi binicilik için uygun.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_sultan", name: "Sultan", breed: "Hanoverian", dateOfBirth: "2017-05-22", gender: "stallion", color: "Koyu Doru", microchipNumber: "TR-2017-00890", level: "ADVANCED", height: 175, weight: 580, bodyCondScore: "8", isClubOwned: false, ownerId: "user_mehmet", notes: "Pansiyon atı. Sahibi: Mehmet Güler. Dresaj ve engel atlama.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_ruzgar", name: "Rüzgar", breed: "Thoroughbred", dateOfBirth: "2019-02-14", gender: "gelding", color: "Al", microchipNumber: "TR-2019-00456", level: "INTERMEDIATE", height: 165, weight: 500, bodyCondScore: "6", isClubOwned: false, ownerId: "user_mehmet", notes: "Pansiyon atı. Sahibi: Mehmet Güler. Engel atlama odaklı.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_prenses", name: "Prenses", breed: "Lipizzaner", dateOfBirth: "2015-09-30", gender: "mare", color: "Beyaz", microchipNumber: "TR-2015-00678", level: "ADVANCED", height: 160, weight: 520, bodyCondScore: "7", isClubOwned: false, ownerId: "user_ayse", notes: "Pansiyon atı. Sahibi: Ayşe Eren. Dresaj uzmanı.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_bulut", name: "Bulut", breed: "Connemara", dateOfBirth: "2011-11-08", gender: "gelding", color: "Boz", microchipNumber: "TR-2011-00345", level: "BEGINNER", height: 145, weight: 390, bodyCondScore: "6", isClubOwned: true, ownerId: "", notes: "En yaşlı at. Çok sakin, yeni başlayanlar için mükemmel.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
  { id: "horse_aslan", name: "Aslan", breed: "Trakehner", dateOfBirth: "2021-07-03", gender: "stallion", color: "Kestane", microchipNumber: "TR-2021-00901", level: "INTERMEDIATE", height: 170, weight: 530, bodyCondScore: "8", isClubOwned: true, ownerId: "", notes: "Genç ve enerjik. Engel atlama potansiyeli yüksek.", maxDailyWorkMinutes: 180, maxDailyLessons: 3 },
];

// ============================================================================
// ARENAS (4)
// ============================================================================

export const ARENAS_DATA = [
  {
    id: "arena_ana", name: "Ana Manej", type: "indoor", capacity: 6, surface: "Kum", isActive: true, hasLighting: true, hasMirrors: true,
    schedule: [
      { dayKey: "monday", enabled: true, start: "08:00", end: "21:00" },
      { dayKey: "tuesday", enabled: true, start: "08:00", end: "21:00" },
      { dayKey: "wednesday", enabled: true, start: "08:00", end: "21:00" },
      { dayKey: "thursday", enabled: true, start: "08:00", end: "21:00" },
      { dayKey: "friday", enabled: true, start: "08:00", end: "21:00" },
      { dayKey: "saturday", enabled: true, start: "08:00", end: "18:00" },
      { dayKey: "sunday", enabled: true, start: "09:00", end: "16:00" },
    ],
  },
  {
    id: "arena_acik", name: "Açık Manej", type: "outdoor", capacity: 8, surface: "Kum-Çim", isActive: true, hasLighting: false, hasMirrors: false,
    schedule: [
      { dayKey: "monday", enabled: true, start: "08:00", end: "20:00" },
      { dayKey: "tuesday", enabled: true, start: "08:00", end: "20:00" },
      { dayKey: "wednesday", enabled: true, start: "08:00", end: "20:00" },
      { dayKey: "thursday", enabled: true, start: "08:00", end: "20:00" },
      { dayKey: "friday", enabled: true, start: "08:00", end: "20:00" },
      { dayKey: "saturday", enabled: true, start: "08:00", end: "18:00" },
      { dayKey: "sunday", enabled: true, start: "09:00", end: "16:00" },
    ],
  },
  {
    id: "arena_mini", name: "Mini Manej", type: "mini", capacity: 2, surface: "Kum", isActive: true, hasLighting: false, hasMirrors: false,
    schedule: [
      { dayKey: "monday", enabled: true, start: "09:00", end: "17:00" },
      { dayKey: "tuesday", enabled: true, start: "09:00", end: "17:00" },
      { dayKey: "wednesday", enabled: true, start: "09:00", end: "17:00" },
      { dayKey: "thursday", enabled: true, start: "09:00", end: "17:00" },
      { dayKey: "friday", enabled: true, start: "09:00", end: "17:00" },
      { dayKey: "saturday", enabled: true, start: "09:00", end: "14:00" },
      { dayKey: "sunday", enabled: false, start: "00:00", end: "00:00" },
    ],
  },
  {
    id: "arena_lonj", name: "Lonj Dairesi", type: "round_pen", capacity: 1, surface: "Kum", isActive: true, hasLighting: false, hasMirrors: false,
    schedule: [
      { dayKey: "monday", enabled: true, start: "08:00", end: "18:00" },
      { dayKey: "tuesday", enabled: true, start: "08:00", end: "18:00" },
      { dayKey: "wednesday", enabled: true, start: "08:00", end: "18:00" },
      { dayKey: "thursday", enabled: true, start: "08:00", end: "18:00" },
      { dayKey: "friday", enabled: true, start: "08:00", end: "18:00" },
      { dayKey: "saturday", enabled: true, start: "08:00", end: "14:00" },
      { dayKey: "sunday", enabled: false, start: "00:00", end: "00:00" },
    ],
  },
];

// ============================================================================
// STOCK ITEMS (14)
// ============================================================================

export const STOCK_ITEMS_DATA = [
  { id: "stock_yonca", name: "Yonca", category: "feed_hay", unit: "kg", currentQuantity: 2500, minimumQuantity: 500, unitPrice: 12, supplierName: "Tarım Kooperatifi", createdAt: daysAgo(180) },
  { id: "stock_saman", name: "Saman", category: "feed_hay", unit: "kg", currentQuantity: 3000, minimumQuantity: 800, unitPrice: 6, supplierName: "Tarım Kooperatifi", createdAt: daysAgo(180) },
  { id: "stock_timothy", name: "Timothy", category: "feed_hay", unit: "kg", currentQuantity: 800, minimumQuantity: 200, unitPrice: 18, supplierName: "Premium Yem Ltd.", createdAt: daysAgo(150) },
  { id: "stock_arpa", name: "Arpa Kırığı", category: "feed_grain", unit: "kg", currentQuantity: 600, minimumQuantity: 150, unitPrice: 15, supplierName: "Tarım Kooperatifi", createdAt: daysAgo(180) },
  { id: "stock_mix", name: "Yulaf+Arpa Mix", category: "feed_grain", unit: "kg", currentQuantity: 400, minimumQuantity: 100, unitPrice: 22, supplierName: "Premium Yem Ltd.", createdAt: daysAgo(150) },
  { id: "stock_yulaf", name: "Yulaf", category: "feed_grain", unit: "kg", currentQuantity: 300, minimumQuantity: 80, unitPrice: 20, supplierName: "Tarım Kooperatifi", createdAt: daysAgo(180) },
  { id: "stock_elektrolit", name: "Elektrolit Plus", category: "supplement", unit: "kg", currentQuantity: 5, minimumQuantity: 2, unitPrice: 450, supplierName: "VetSupply", createdAt: daysAgo(120) },
  { id: "stock_vitamin", name: "Vitamin E+Selenium", category: "supplement", unit: "kg", currentQuantity: 3, minimumQuantity: 1, unitPrice: 680, supplierName: "VetSupply", createdAt: daysAgo(120) },
  { id: "stock_sampuan", name: "At Şampuanı", category: "grooming", unit: "litre", currentQuantity: 12, minimumQuantity: 3, unitPrice: 180, supplierName: "EkipmanStore", createdAt: daysAgo(90) },
  { id: "stock_sprey", name: "Tımar Spreyi", category: "grooming", unit: "litre", currentQuantity: 8, minimumQuantity: 2, unitPrice: 220, supplierName: "EkipmanStore", createdAt: daysAgo(90) },
  { id: "stock_toynakYagi", name: "Tırnak Yağı", category: "grooming", unit: "litre", currentQuantity: 4, minimumQuantity: 1, unitPrice: 350, supplierName: "EkipmanStore", createdAt: daysAgo(90) },
  { id: "stock_yaraSprey", name: "Yara Spreyi", category: "medicine", unit: "piece", currentQuantity: 6, minimumQuantity: 2, unitPrice: 280, supplierName: "VetPharm", createdAt: daysAgo(60) },
  { id: "stock_sinekIlaci", name: "Sinek İlacı", category: "medicine", unit: "litre", currentQuantity: 3, minimumQuantity: 1, unitPrice: 420, supplierName: "VetPharm", createdAt: daysAgo(60) },
  { id: "stock_talasi", name: "Altlık Talaşı", category: "other", unit: "kg", currentQuantity: 5000, minimumQuantity: 1000, unitPrice: 3, supplierName: "Kereste Ltd.", createdAt: daysAgo(180) },
];

// ============================================================================
// FEEDING PLANS (10 - one per horse)
// ============================================================================

export const FEEDING_PLANS_DATA = [
  {
    id: "fp_yildiz", horseId: "horse_yildiz",
    rations: [
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "07:00", notes: "Sabah ana yem", unitPrice: 12 },
      { feedType: "Saman", brand: "Tarım Kooperatifi", amountKg: 2, time: "07:00", notes: "", unitPrice: 6 },
      { feedType: "Arpa Kırığı", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "12:00", notes: "Öğle takviye", unitPrice: 15 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 2.5, time: "18:00", notes: "Akşam yemi", unitPrice: 12 },
      { feedType: "Saman", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "18:00", notes: "", unitPrice: 6 },
    ],
    generalNotes: "Sakin at, standart başlangıç rasyonu. Kilo kontrolü yapılmalı.", isActive: true,
  },
  {
    id: "fp_bora", horseId: "horse_bora",
    rations: [
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3.5, time: "07:00", notes: "Sabah ana yem", unitPrice: 12 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 2, time: "07:00", notes: "Enerji takviyesi", unitPrice: 22 },
      { feedType: "Timothy", brand: "Premium Yem Ltd.", amountKg: 2, time: "12:00", notes: "Öğle kaliteli ot", unitPrice: 18 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "18:00", notes: "Akşam yemi", unitPrice: 12 },
      { feedType: "Arpa Kırığı", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "18:00", notes: "Akşam tahıl", unitPrice: 15 },
    ],
    generalNotes: "Orta seviye ders atı. Ders günlerinde ekstra enerji gerekli.", isActive: true,
  },
  {
    id: "fp_firtina", horseId: "horse_firtina",
    rations: [
      { feedType: "Timothy", brand: "Premium Yem Ltd.", amountKg: 3, time: "06:30", notes: "Sabah kaliteli ot", unitPrice: 18 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 3, time: "06:30", notes: "Yüksek enerji", unitPrice: 22 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "12:00", notes: "Öğle yem", unitPrice: 12 },
      { feedType: "Yulaf", brand: "Tarım Kooperatifi", amountKg: 2, time: "12:00", notes: "Ek tahıl", unitPrice: 20 },
      { feedType: "Timothy", brand: "Premium Yem Ltd.", amountKg: 3, time: "18:00", notes: "Akşam kaliteli ot", unitPrice: 18 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 2, time: "18:00", notes: "Akşam enerji", unitPrice: 22 },
      { feedType: "Elektrolit Plus", brand: "VetSupply", amountKg: 0.05, time: "18:00", notes: "Antrenman sonrası", unitPrice: 450 },
    ],
    generalNotes: "Yarışma atı, yüksek performans rasyonu. Antrenman günlerinde elektrolit eklenmeli.", isActive: true,
  },
  {
    id: "fp_safak", horseId: "horse_safak",
    rations: [
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "07:00", notes: "Sabah ana yem", unitPrice: 12 },
      { feedType: "Saman", brand: "Tarım Kooperatifi", amountKg: 2, time: "07:00", notes: "", unitPrice: 6 },
      { feedType: "Arpa Kırığı", brand: "Tarım Kooperatifi", amountKg: 1, time: "12:00", notes: "Öğle takviye", unitPrice: 15 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 2.5, time: "18:00", notes: "Akşam yemi", unitPrice: 12 },
      { feedType: "Saman", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "18:00", notes: "", unitPrice: 6 },
    ],
    generalNotes: "Hafif kilolu, porsiyon kontrolü önemli. Takviye yem az tutulmalı.", isActive: true,
  },
  {
    id: "fp_karamel", horseId: "horse_karamel",
    rations: [
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "07:00", notes: "Sabah ana yem", unitPrice: 12 },
      { feedType: "Saman", brand: "Tarım Kooperatifi", amountKg: 2.5, time: "07:00", notes: "", unitPrice: 6 },
      { feedType: "Arpa Kırığı", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "12:00", notes: "Öğle takviye", unitPrice: 15 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "18:00", notes: "Akşam yemi", unitPrice: 12 },
      { feedType: "Vitamin E+Selenium", brand: "VetSupply", amountKg: 0.03, time: "18:00", notes: "Yaşlılık takviyesi", unitPrice: 680 },
    ],
    generalNotes: "Yaşlı at, eklem sağlığı için vitamin takviyesi alıyor.", isActive: true,
  },
  {
    id: "fp_sultan", horseId: "horse_sultan",
    rations: [
      { feedType: "Timothy", brand: "Premium Yem Ltd.", amountKg: 4, time: "06:30", notes: "Sabah premium ot", unitPrice: 18 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 3, time: "06:30", notes: "Yüksek enerji", unitPrice: 22 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "12:00", notes: "Öğle yem", unitPrice: 12 },
      { feedType: "Yulaf", brand: "Tarım Kooperatifi", amountKg: 2, time: "12:00", notes: "Ek tahıl", unitPrice: 20 },
      { feedType: "Timothy", brand: "Premium Yem Ltd.", amountKg: 3, time: "18:00", notes: "Akşam premium ot", unitPrice: 18 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 2.5, time: "18:00", notes: "Akşam enerji", unitPrice: 22 },
      { feedType: "Elektrolit Plus", brand: "VetSupply", amountKg: 0.05, time: "18:00", notes: "Egzersiz sonrası", unitPrice: 450 },
    ],
    generalNotes: "Pansiyon atı - premium rasyon. Sahibi özel yem talep ediyor.", isActive: true,
  },
  {
    id: "fp_ruzgar", horseId: "horse_ruzgar",
    rations: [
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3.5, time: "07:00", notes: "Sabah ana yem", unitPrice: 12 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 2, time: "07:00", notes: "Enerji takviyesi", unitPrice: 22 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 2.5, time: "12:00", notes: "Öğle yem", unitPrice: 12 },
      { feedType: "Arpa Kırığı", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "12:00", notes: "", unitPrice: 15 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "18:00", notes: "Akşam yemi", unitPrice: 12 },
      { feedType: "Yulaf", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "18:00", notes: "", unitPrice: 20 },
    ],
    generalNotes: "Pansiyon atı. Engel atlama çalışmalarına uygun rasyon.", isActive: true,
  },
  {
    id: "fp_prenses", horseId: "horse_prenses",
    rations: [
      { feedType: "Timothy", brand: "Premium Yem Ltd.", amountKg: 4, time: "07:00", notes: "Sabah premium ot", unitPrice: 18 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 2.5, time: "07:00", notes: "Enerji", unitPrice: 22 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "12:00", notes: "Öğle yem", unitPrice: 12 },
      { feedType: "Yulaf", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "12:00", notes: "", unitPrice: 20 },
      { feedType: "Timothy", brand: "Premium Yem Ltd.", amountKg: 3, time: "18:00", notes: "Akşam premium ot", unitPrice: 18 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 2, time: "18:00", notes: "Akşam enerji", unitPrice: 22 },
      { feedType: "Vitamin E+Selenium", brand: "VetSupply", amountKg: 0.03, time: "18:00", notes: "Kas sağlığı", unitPrice: 680 },
    ],
    generalNotes: "Pansiyon atı - dresaj odaklı premium rasyon. Sahibi kaliteli ot istiyor.", isActive: true,
  },
  {
    id: "fp_bulut", horseId: "horse_bulut",
    rations: [
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 2.5, time: "07:00", notes: "Sabah ana yem", unitPrice: 12 },
      { feedType: "Saman", brand: "Tarım Kooperatifi", amountKg: 2, time: "07:00", notes: "", unitPrice: 6 },
      { feedType: "Arpa Kırığı", brand: "Tarım Kooperatifi", amountKg: 1, time: "12:00", notes: "Öğle takviye", unitPrice: 15 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 2.5, time: "18:00", notes: "Akşam yemi", unitPrice: 12 },
      { feedType: "Saman", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "18:00", notes: "", unitPrice: 6 },
      { feedType: "Vitamin E+Selenium", brand: "VetSupply", amountKg: 0.03, time: "18:00", notes: "Yaşlılık takviyesi", unitPrice: 680 },
    ],
    generalNotes: "En yaşlı at, düşük enerjili rasyon. Vitamin takviyesi zorunlu.", isActive: true,
  },
  {
    id: "fp_aslan", horseId: "horse_aslan",
    rations: [
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 4, time: "07:00", notes: "Sabah ana yem", unitPrice: 12 },
      { feedType: "Yulaf+Arpa Mix", brand: "Premium Yem Ltd.", amountKg: 2, time: "07:00", notes: "Enerji takviyesi", unitPrice: 22 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "12:00", notes: "Öğle yem", unitPrice: 12 },
      { feedType: "Arpa Kırığı", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "12:00", notes: "", unitPrice: 15 },
      { feedType: "Yonca", brand: "Tarım Kooperatifi", amountKg: 3, time: "18:00", notes: "Akşam yemi", unitPrice: 12 },
      { feedType: "Yulaf", brand: "Tarım Kooperatifi", amountKg: 1.5, time: "18:00", notes: "", unitPrice: 20 },
    ],
    generalNotes: "Genç at, büyüme döneminde ekstra protein gerekli.", isActive: true,
  },
];

// ============================================================================
// HEALTH RECORDS (27)
// ============================================================================

export const HEALTH_RECORDS_DATA = [
  // Yıldız
  { id: "hr1", horseId: "horse_yildiz", type: "vaccination", title: "Tetanos ve Influenza Asisi", date: daysAgo(30), description: "Tetanos ve influenza aşısı yapıldı. Herhangi bir yan etki gözlenmedi.", veterinarian: "Dr. Kemal Aydın", cost: 850, nextDueDate: daysFromNow(335), attachments: [] as string[] },
  { id: "hr2", horseId: "horse_yildiz", type: "farrier", title: "Rutin Nal Bakimi ve Yenileme", date: daysAgo(20), description: "Dört nal bakımı ve yenileme. Ön nallar hafif aşınmış, değiştirildi.", veterinarian: "Usta İbrahim", cost: 1200, nextDueDate: daysFromNow(25), attachments: [] as string[] },
  { id: "hr3", horseId: "horse_yildiz", type: "dental", title: "Yillik Dis Kontrolu", date: daysAgo(90), description: "Yıllık diş kontrolü. Keskin kenarlar törpülendi, genel durum iyi.", veterinarian: "Dr. Seda Toprak", cost: 1800, nextDueDate: daysFromNow(275), attachments: [] as string[] },
  // Bora
  { id: "hr4", horseId: "horse_bora", type: "vaccination", title: "Yillik Asi Takvimi", date: daysAgo(60), description: "Yıllık aşı takvimi tamamlandı (tetanos, influenza, EHV).", veterinarian: "Dr. Kemal Aydın", cost: 1200, nextDueDate: daysFromNow(305), attachments: [] as string[] },
  { id: "hr5", horseId: "horse_bora", type: "vet_visit", title: "Topallık Muayenesi", date: daysAgo(14), description: "Sol ön bacakta hafif topallık şikayeti. Muayene sonucu yumuşak doku gerginliği tespit edildi. 3 gün istirahat önerildi.", veterinarian: "Dr. Seda Toprak", cost: 1500, nextDueDate: daysFromNow(14), attachments: [] as string[] },
  { id: "hr6", horseId: "horse_bora", type: "farrier", title: "Rutin Nal Bakimi", date: daysAgo(40), description: "Rutin nal bakımı. Tüm nallar kontrol edildi, arka nallar değiştirildi.", veterinarian: "Usta İbrahim", cost: 1000, nextDueDate: daysFromNow(5), attachments: [] as string[] },
  // Fırtına
  { id: "hr7", horseId: "horse_firtina", type: "vaccination", title: "Influenza Rapel Asisi", date: daysAgo(45), description: "Influenza rapel aşısı. Yarışma takvimi öncesi zorunlu.", veterinarian: "Dr. Kemal Aydın", cost: 750, nextDueDate: daysFromNow(135), attachments: [] as string[] },
  { id: "hr8", horseId: "horse_firtina", type: "vet_visit", title: "Yarisma Oncesi Kontrol", date: daysAgo(7), description: "Yarışma öncesi genel sağlık kontrolü. Kalp, solunum ve kas-iskelet sistemi normal.", veterinarian: "Dr. Seda Toprak", cost: 2000, nextDueDate: daysFromNow(83), attachments: [] as string[] },
  { id: "hr9", horseId: "horse_firtina", type: "farrier", title: "Yarisma Nal Takimi", date: daysAgo(10), description: "Yarışma için özel nal takımı. Hafif alüminyum naller tercih edildi.", veterinarian: "Usta İbrahim", cost: 2000, nextDueDate: daysFromNow(35), attachments: [] as string[] },
  // Şafak
  { id: "hr10", horseId: "horse_safak", type: "vaccination", title: "Tetanos ve Influenza Asisi", date: daysAgo(120), description: "Tetanos ve influenza aşısı yapıldı.", veterinarian: "Dr. Kemal Aydın", cost: 850, nextDueDate: daysFromNow(245), attachments: [] as string[] },
  { id: "hr11", horseId: "horse_safak", type: "parasite", title: "Ic Parazit Tedavisi", date: daysAgo(35), description: "İç parazit tedavisi (İvermektin). Dışkı numunesi temiz çıktı.", veterinarian: "Dr. Kemal Aydın", cost: 500, nextDueDate: daysFromNow(55), attachments: [] as string[] },
  // Karamel
  { id: "hr12", horseId: "horse_karamel", type: "vaccination", title: "Yillik Asi Takvimi Tamamlama", date: daysAgo(75), description: "Yıllık aşı takvimi tamamlandı.", veterinarian: "Dr. Kemal Aydın", cost: 1200, nextDueDate: daysFromNow(290), attachments: [] as string[] },
  { id: "hr13", horseId: "horse_karamel", type: "vet_visit", title: "Yaslilik Kontrolu", date: daysAgo(25), description: "Yaşlılık kontrolü. Eklem sertliği hafif artmış, takviye önerildi.", veterinarian: "Dr. Seda Toprak", cost: 1800, nextDueDate: daysFromNow(65), attachments: [] as string[] },
  { id: "hr14", horseId: "horse_karamel", type: "dental", title: "Dis Bakimi", date: daysAgo(50), description: "Diş bakımı. Yaşa bağlı aşınma normal sınırlarda.", veterinarian: "Dr. Seda Toprak", cost: 2000, nextDueDate: daysFromNow(130), attachments: [] as string[] },
  // Sultan
  { id: "hr15", horseId: "horse_sultan", type: "vaccination", title: "Influenza ve Tetanos Rapel Asisi", date: daysAgo(20), description: "Influenza ve tetanos rapel aşısı. Yarışma lisansı için zorunlu.", veterinarian: "Dr. Kemal Aydın", cost: 1000, nextDueDate: daysFromNow(160), attachments: [] as string[] },
  { id: "hr16", horseId: "horse_sultan", type: "farrier", title: "Dresaj Nali Yenileme", date: daysAgo(15), description: "Dresaj nalları yenilendi. Özel ortopedik nal takımı kullanıldı.", veterinarian: "Usta İbrahim", cost: 1800, nextDueDate: daysFromNow(30), attachments: [] as string[] },
  { id: "hr17", horseId: "horse_sultan", type: "vet_visit", title: "Aylik Kontrol", date: daysAgo(5), description: "Aylık kontrol. Sahibi Mehmet Bey eşliğinde yapıldı. Genel durum mükemmel.", veterinarian: "Dr. Seda Toprak", cost: 1200, nextDueDate: daysFromNow(25), attachments: [] as string[] },
  // Rüzgar
  { id: "hr18", horseId: "horse_ruzgar", type: "vaccination", title: "Yillik Asilar", date: daysAgo(55), description: "Yıllık aşılar yapıldı.", veterinarian: "Dr. Kemal Aydın", cost: 1100, nextDueDate: daysFromNow(310), attachments: [] as string[] },
  { id: "hr19", horseId: "horse_ruzgar", type: "injury", title: "Bacak Siyrigi Tedavisi", date: daysAgo(8), description: "Sağ arka bacakta sıyrık tespit edildi. Yara temizliği yapıldı, antibiyotik sprey uygulandı.", veterinarian: "Dr. Kemal Aydın", cost: 600, nextDueDate: daysFromNow(3), attachments: [] as string[] },
  // Prenses
  { id: "hr20", horseId: "horse_prenses", type: "vaccination", title: "Tetanos Rapeli ve Influenza Asisi", date: daysAgo(40), description: "Tetanos rapeli ve influenza aşısı.", veterinarian: "Dr. Kemal Aydın", cost: 900, nextDueDate: daysFromNow(325), attachments: [] as string[] },
  { id: "hr21", horseId: "horse_prenses", type: "dental", title: "Kapsamli Dis Bakimi", date: daysAgo(100), description: "Kapsamlı diş bakımı. Arka azı dişlerinde keskin kenarlar törpülendi.", veterinarian: "Dr. Seda Toprak", cost: 2500, nextDueDate: daysFromNow(265), attachments: [] as string[] },
  { id: "hr22", horseId: "horse_prenses", type: "farrier", title: "Dresaj Nali Kontrol ve Bakim", date: daysAgo(30), description: "Dresaj nalları kontrol ve bakım. Ön nallar değiştirildi.", veterinarian: "Usta İbrahim", cost: 1500, nextDueDate: daysFromNow(15), attachments: [] as string[] },
  // Bulut
  { id: "hr23", horseId: "horse_bulut", type: "vaccination", title: "Yillik Asi Takvimi", date: daysAgo(80), description: "Yıllık aşı takvimi tamamlandı.", veterinarian: "Dr. Kemal Aydın", cost: 1200, nextDueDate: daysFromNow(285), attachments: [] as string[] },
  { id: "hr24", horseId: "horse_bulut", type: "vet_visit", title: "Yaslilik Kontrolu", date: daysAgo(18), description: "Yaşlılık kontrolü. Eklem hareketleri yaşına göre iyi. Düşük yoğunluklu egzersiz önerildi.", veterinarian: "Dr. Seda Toprak", cost: 1500, nextDueDate: daysFromNow(72), attachments: [] as string[] },
  { id: "hr25", horseId: "horse_bulut", type: "parasite", title: "Ic Parazit Tedavisi", date: daysAgo(50), description: "İç parazit tedavisi. Fenbendazol uygulandı.", veterinarian: "Dr. Kemal Aydın", cost: 500, nextDueDate: daysFromNow(40), attachments: [] as string[] },
  // Aslan
  { id: "hr26", horseId: "horse_aslan", type: "vaccination", title: "Ilk Yil Asi Takvimi", date: daysAgo(25), description: "İlk yıl aşı takvimi (tetanos, influenza, EHV). Genç at protokolü uygulandı.", veterinarian: "Dr. Kemal Aydın", cost: 1500, nextDueDate: daysFromNow(60), attachments: [] as string[] },
  { id: "hr27", horseId: "horse_aslan", type: "farrier", title: "Ilk Profesyonel Nal Takimi", date: daysAgo(12), description: "İlk profesyonel nal takımı. Ayak yapısı değerlendirildi, standart nallar uygulandı.", veterinarian: "Usta İbrahim", cost: 800, nextDueDate: daysFromNow(33), attachments: [] as string[] },
];

// ============================================================================
// EQUIPMENT (11)
// ============================================================================

export const EQUIPMENT_DATA = [
  { id: "eq_wintec", name: "Wintec 500 Eyer", type: "saddle", status: "ACTIVE", purchaseCost: 18000, nextMaintenanceDate: daysFromNow(30) },
  { id: "eq_prestige", name: "Prestige Eyer", type: "saddle", status: "ACTIVE", purchaseCost: 35000, nextMaintenanceDate: daysFromNow(60) },
  { id: "eq_stubben", name: "Stubben Eyer", type: "saddle", status: "MAINTENANCE", purchaseCost: 28000, nextMaintenanceDate: null as Date | null },
  { id: "eq_baslikA", name: "Deri Başlık Set A", type: "bridle", status: "ACTIVE", purchaseCost: 4500, nextMaintenanceDate: null as Date | null },
  { id: "eq_baslikB", name: "Deri Başlık Set B", type: "bridle", status: "ACTIVE", purchaseCost: 4500, nextMaintenanceDate: null as Date | null },
  { id: "eq_baslikC", name: "Deri Başlık Set C", type: "bridle", status: "ACTIVE", purchaseCost: 3800, nextMaintenanceDate: null as Date | null },
  { id: "eq_martingal", name: "Martingal", type: "martingale", status: "ACTIVE", purchaseCost: 2200, nextMaintenanceDate: null as Date | null },
  { id: "eq_tozluk1", name: "Ön Tozluk Seti (4'lü)", type: "boots", status: "ACTIVE", purchaseCost: 3200, nextMaintenanceDate: null as Date | null },
  { id: "eq_tozluk2", name: "Ön Tozluk Seti 2", type: "boots", status: "ACTIVE", purchaseCost: 2800, nextMaintenanceDate: null as Date | null },
  { id: "eq_kisOrtu", name: "Kış Örtü Seti", type: "blanket", status: "ACTIVE", purchaseCost: 4800, nextMaintenanceDate: null as Date | null },
  { id: "eq_sinekOrtu", name: "Yaz Sinek Örtüsü", type: "blanket", status: "RETIRED", purchaseCost: 1500, nextMaintenanceDate: null as Date | null },
];

// ============================================================================
// EQUIPMENT ASSIGNMENTS (6)
// ============================================================================

export const EQUIPMENT_ASSIGNMENTS_DATA = [
  { id: "ea1", equipmentId: "eq_wintec", horseId: "horse_bora", assignedDate: daysAgo(180), assignedBy: "user_admin" },
  { id: "ea2", equipmentId: "eq_prestige", horseId: "horse_sultan", assignedDate: daysAgo(120), assignedBy: "user_admin" },
  { id: "ea3", equipmentId: "eq_baslikA", horseId: "horse_yildiz", assignedDate: daysAgo(200), assignedBy: "user_admin" },
  { id: "ea4", equipmentId: "eq_baslikB", horseId: "horse_firtina", assignedDate: daysAgo(150), assignedBy: "user_admin" },
  { id: "ea5", equipmentId: "eq_tozluk1", horseId: "horse_firtina", assignedDate: daysAgo(90), assignedBy: "user_admin" },
  { id: "ea6", equipmentId: "eq_tozluk2", horseId: "horse_sultan", assignedDate: daysAgo(100), assignedBy: "user_admin" },
];

// ============================================================================
// MEMBERSHIP TYPES (4)
// ============================================================================

export const MEMBERSHIP_TYPES_DATA = [
  { id: "mt_standart", name: "Standart Üyelik", price: 500, period: "yearly" },
  { id: "mt_premium", name: "Premium Üyelik", price: 1500, period: "yearly" },
  { id: "mt_atsahibi", name: "At Sahibi Üyelik", price: 2500, period: "yearly" },
  { id: "mt_ogrenci", name: "Öğrenci Üyelik", price: 300, period: "yearly" },
];

// ============================================================================
// LESSON PACKAGES (6)
// ============================================================================

export const LESSON_PACKAGES_DATA = [
  { id: "pkg1", userId: "user_zeynep", name: "10'lu Başlangıç Paketi", totalLessons: 10, usedLessons: 6, price: 8000, startDate: daysAgo(60), expiryDate: daysFromNow(30), isActive: true },
  { id: "pkg2", userId: "user_cem", name: "Aylık Sınırsız", totalLessons: 20, usedLessons: 14, price: 12000, startDate: daysAgo(30), expiryDate: daysFromNow(15), isActive: true },
  { id: "pkg3", userId: "user_deniz", name: "10'lu İleri Paket", totalLessons: 10, usedLessons: 8, price: 15000, startDate: daysAgo(45), expiryDate: daysFromNow(14), isActive: true },
  { id: "pkg4", userId: "user_baris", name: "10'lu Başlangıç Paketi", totalLessons: 10, usedLessons: 3, price: 8000, startDate: daysAgo(21), expiryDate: daysFromNow(60), isActive: true },
  { id: "pkg5", userId: "user_selin", name: "Aylık Sınırsız", totalLessons: 20, usedLessons: 10, price: 12000, startDate: daysAgo(20), expiryDate: daysFromNow(10), isActive: true },
  { id: "pkg6", userId: "user_zeynep", name: "5'li Deneme Paketi", totalLessons: 5, usedLessons: 5, price: 4500, startDate: daysAgo(120), expiryDate: daysAgo(60), isActive: false },
];

// ============================================================================
// ANNOUNCEMENTS (4)
// ============================================================================

export const ANNOUNCEMENTS_DATA = [
  { id: "ann1", title: "Bahar Turnuvası Kayıtları Açıldı", content: "Yıldız Binicilik Kulübü Bahar İç Turnuvası için kayıtlar başlamıştır. Son kayıt tarihi: 2 hafta sonra. Katılım için antrenörünüzle görüşün.", priority: "HIGH", targetRoles: ["MEMBER", "TRAINER"], authorId: "user_admin" },
  { id: "ann2", title: "Manej Bakım Çalışması", content: "Ana Manej'de zemin yenileme çalışması yapılacaktır. 2 gün boyunca Ana Manej kullanıma kapalı olacaktır. Dersler Açık Manej'e aktarılacaktır.", priority: "NORMAL", targetRoles: ["MEMBER", "TRAINER", "GROOM"], authorId: "user_admin" },
  { id: "ann3", title: "Yeni Veteriner Anlaşma", content: "Dr. Seda Toprak ile anlaşmamız yenilenmiştir. Bundan sonra aylık kontroller için Dr. Toprak'a randevu alınacaktır.", priority: "LOW", targetRoles: ["ADMIN", "TRAINER", "GROOM"], authorId: "user_admin" },
  { id: "ann4", title: "Bayram Tatili Programı", content: "Bayram tatili boyunca ders programı değişecektir. Detaylı program antrenörleriniz tarafından paylaşılacaktır. Seyis ekibi normal mesai ile devam edecektir.", priority: "NORMAL", targetRoles: ["MEMBER", "TRAINER", "GROOM"], authorId: "user_admin" },
];

// ============================================================================
// COMPETITIONS (3)
// ============================================================================

export const COMPETITIONS_DATA = [
  { id: "comp1", name: "Yıldız Kulübü İç Turnuva - Bahar", date: daysFromNow(21), startDate: daysFromNow(21), location: "Yıldız Binicilik Kulübü", type: "showjumping" },
  { id: "comp2", name: "İstanbul Bölgesi Dresaj Şampiyonası", date: daysFromNow(60), startDate: daysFromNow(60), location: "Ataköy Hipodromu", type: "dressage" },
  { id: "comp3", name: "Kış Engel Atlama Kupası", date: daysAgo(30), startDate: daysAgo(30), location: "Kemer Country", type: "showjumping" },
];

// ============================================================================
// COMPETITION ENTRIES (6)
// ============================================================================

export const COMPETITION_ENTRIES_DATA = [
  { id: "ce1", competitionId: "comp3", riderId: "user_deniz", horseId: "horse_firtina", ranking: 2, score: 0, time: "45.3", result: "2. - Sıfır hata" },
  { id: "ce2", competitionId: "comp3", riderId: "user_ayse", horseId: "horse_prenses", ranking: 5, score: 4, time: "52.1", result: "5. - 1 hata" },
  { id: "ce3", competitionId: "comp1", riderId: "user_deniz", horseId: "horse_firtina", ranking: null as number | null, score: null as number | null, time: null as string | null, result: null as string | null },
  { id: "ce4", competitionId: "comp1", riderId: "user_cem", horseId: "horse_bora", ranking: null as number | null, score: null as number | null, time: null as string | null, result: null as string | null },
  { id: "ce5", competitionId: "comp1", riderId: "user_selin", horseId: "horse_aslan", ranking: null as number | null, score: null as number | null, time: null as string | null, result: null as string | null },
  { id: "ce6", competitionId: "comp1", riderId: "user_ayse", horseId: "horse_prenses", ranking: null as number | null, score: null as number | null, time: null as string | null, result: null as string | null },
];

// ============================================================================
// PAYMENTS (13)
// ============================================================================

export const PAYMENTS_DATA = [
  { id: "pay1", userId: "user_zeynep", memberId: "user_zeynep", description: "10'lu Başlangıç Paketi - Zeynep Arslan", category: "lesson", amount: 8000, status: "PAID", dueDate: daysAgo(60), paidAmount: 8000, paymentHistory: [{ id: "ph-seed-1", amount: 8000, date: daysAgo(60).toISOString(), notes: "" }] },
  { id: "pay2", userId: "user_cem", memberId: "user_cem", description: "Aylık Sınırsız Paket - Cem Öztürk", category: "lesson", amount: 12000, status: "PAID", dueDate: daysAgo(30), paidAmount: 12000, paymentHistory: [{ id: "ph-seed-2", amount: 12000, date: daysAgo(29).toISOString(), notes: "" }] },
  { id: "pay3", userId: "user_deniz", memberId: "user_deniz", description: "10'lu İleri Paket - Deniz Şahin", category: "lesson", amount: 15000, status: "PAID", dueDate: daysAgo(45), paidAmount: 15000, paymentHistory: [{ id: "ph-seed-3", amount: 15000, date: daysAgo(45).toISOString(), notes: "" }] },
  { id: "pay4", userId: "user_baris", memberId: "user_baris", description: "10'lu Başlangıç Paketi - Barış Yılmaz", category: "lesson", amount: 8000, status: "PARTIAL", dueDate: daysAgo(21), paidAmount: 5000, paymentHistory: [{ id: "ph-seed-4", amount: 5000, date: daysAgo(21).toISOString(), notes: "Kismi odeme" }] },
  { id: "pay5", userId: "user_selin", memberId: "user_selin", description: "Aylık Sınırsız Paket - Selin Aksoy", category: "lesson", amount: 12000, status: "PAID", dueDate: daysAgo(20), paidAmount: 12000, paymentHistory: [{ id: "ph-seed-5", amount: 12000, date: daysAgo(19).toISOString(), notes: "" }] },
  { id: "pay6", userId: "user_mehmet", memberId: "user_mehmet", description: "Sultan - Ocak Pansiyon Ücreti", category: "boarding", amount: 18500, status: "PAID", dueDate: daysAgo(55), paidAmount: 18500, paymentHistory: [{ id: "ph-seed-6", amount: 18500, date: daysAgo(53).toISOString(), notes: "" }] },
  { id: "pay7", userId: "user_mehmet", memberId: "user_mehmet", description: "Rüzgar - Ocak Pansiyon Ücreti", category: "boarding", amount: 17200, status: "PAID", dueDate: daysAgo(55), paidAmount: 17200, paymentHistory: [{ id: "ph-seed-7", amount: 17200, date: daysAgo(53).toISOString(), notes: "" }] },
  { id: "pay8", userId: "user_ayse", memberId: "user_ayse", description: "Prenses - Ocak Pansiyon Ücreti", category: "boarding", amount: 18000, status: "PAID", dueDate: daysAgo(55), paidAmount: 18000, paymentHistory: [{ id: "ph-seed-8", amount: 18000, date: daysAgo(50).toISOString(), notes: "" }] },
  { id: "pay9", userId: "user_mehmet", memberId: "user_mehmet", description: "Sultan - Şubat Pansiyon Ücreti", category: "boarding", amount: 18800, status: "PENDING", dueDate: daysFromNow(5), paidAmount: 0, paymentHistory: [] },
  { id: "pay10", userId: "user_mehmet", memberId: "user_mehmet", description: "Rüzgar - Şubat Pansiyon Ücreti", category: "boarding", amount: 17500, status: "PENDING", dueDate: daysFromNow(5), paidAmount: 0, paymentHistory: [] },
  { id: "pay11", userId: "user_ayse", memberId: "user_ayse", description: "Prenses - Şubat Pansiyon Ücreti", category: "boarding", amount: 18200, status: "PENDING", dueDate: daysFromNow(5), paidAmount: 0, paymentHistory: [] },
  { id: "pay12", userId: "user_zeynep", memberId: "user_zeynep", description: "5'li Deneme Paketi - Zeynep Arslan", category: "lesson", amount: 4500, status: "PAID", dueDate: daysAgo(120), paidAmount: 4500, paymentHistory: [{ id: "ph-seed-12", amount: 4500, date: daysAgo(120).toISOString(), notes: "" }] },
  { id: "pay13", userId: "user_mehmet", memberId: "user_mehmet", description: "Sultan veteriner muayene - Dr. Seda Toprak", category: "veterinary", amount: 1200, status: "PAID", dueDate: daysAgo(5), paidAmount: 1200, paymentHistory: [{ id: "ph-seed-13", amount: 1200, date: daysAgo(4).toISOString(), notes: "" }] },
];

// ============================================================================
// BOARDING INVOICES (6)
// ============================================================================

export const BOARDING_INVOICES_DATA = [
  // January
  {
    id: "bi1", horseId: "horse_sultan", ownerId: "user_mehmet",
    month: 1, year: 2026, status: "PAID", dueDate: daysAgo(55), paidDate: daysAgo(53),
    baseFee: 15000, feedCost: 2500, vetCost: 800, farrierCost: 0, extraCost: 200,
    items: [
      { description: "Pansiyon temel ücret", quantity: 1, unitPrice: 15000, total: 15000 },
      { description: "Premium yem farkı", quantity: 1, unitPrice: 2500, total: 2500 },
      { description: "Veteriner kontrol payı", quantity: 1, unitPrice: 800, total: 800 },
      { description: "Ek hizmetler (tımar vb.)", quantity: 1, unitPrice: 200, total: 200 },
    ],
    total: 18500,
  },
  {
    id: "bi2", horseId: "horse_ruzgar", ownerId: "user_mehmet",
    month: 1, year: 2026, status: "PAID", dueDate: daysAgo(55), paidDate: daysAgo(53),
    baseFee: 15000, feedCost: 1800, vetCost: 0, farrierCost: 0, extraCost: 400,
    items: [
      { description: "Pansiyon temel ücret", quantity: 1, unitPrice: 15000, total: 15000 },
      { description: "Yem farkı", quantity: 1, unitPrice: 1800, total: 1800 },
      { description: "Ek hizmetler", quantity: 1, unitPrice: 400, total: 400 },
    ],
    total: 17200,
  },
  {
    id: "bi3", horseId: "horse_prenses", ownerId: "user_ayse",
    month: 1, year: 2026, status: "PAID", dueDate: daysAgo(55), paidDate: daysAgo(50),
    baseFee: 15000, feedCost: 2200, vetCost: 500, farrierCost: 0, extraCost: 300,
    items: [
      { description: "Pansiyon temel ücret", quantity: 1, unitPrice: 15000, total: 15000 },
      { description: "Premium yem farkı", quantity: 1, unitPrice: 2200, total: 2200 },
      { description: "Veteriner kontrol payı", quantity: 1, unitPrice: 500, total: 500 },
      { description: "Ek hizmetler", quantity: 1, unitPrice: 300, total: 300 },
    ],
    total: 18000,
  },
  // February
  {
    id: "bi4", horseId: "horse_sultan", ownerId: "user_mehmet",
    month: 2, year: 2026, status: "PENDING", dueDate: daysFromNow(5), paidDate: null as Date | null,
    baseFee: 15000, feedCost: 2500, vetCost: 1000, farrierCost: 0, extraCost: 300,
    items: [
      { description: "Pansiyon temel ücret", quantity: 1, unitPrice: 15000, total: 15000 },
      { description: "Premium yem farkı", quantity: 1, unitPrice: 2500, total: 2500 },
      { description: "Veteriner kontrol payı", quantity: 1, unitPrice: 1000, total: 1000 },
      { description: "Ek hizmetler", quantity: 1, unitPrice: 300, total: 300 },
    ],
    total: 18800,
  },
  {
    id: "bi5", horseId: "horse_ruzgar", ownerId: "user_mehmet",
    month: 2, year: 2026, status: "PENDING", dueDate: daysFromNow(5), paidDate: null as Date | null,
    baseFee: 15000, feedCost: 1800, vetCost: 600, farrierCost: 0, extraCost: 100,
    items: [
      { description: "Pansiyon temel ücret", quantity: 1, unitPrice: 15000, total: 15000 },
      { description: "Yem farkı", quantity: 1, unitPrice: 1800, total: 1800 },
      { description: "Yara tedavi payı", quantity: 1, unitPrice: 600, total: 600 },
      { description: "Ek hizmetler", quantity: 1, unitPrice: 100, total: 100 },
    ],
    total: 17500,
  },
  {
    id: "bi6", horseId: "horse_prenses", ownerId: "user_ayse",
    month: 2, year: 2026, status: "PENDING", dueDate: daysFromNow(5), paidDate: null as Date | null,
    baseFee: 15000, feedCost: 2200, vetCost: 700, farrierCost: 0, extraCost: 300,
    items: [
      { description: "Pansiyon temel ücret", quantity: 1, unitPrice: 15000, total: 15000 },
      { description: "Premium yem farkı", quantity: 1, unitPrice: 2200, total: 2200 },
      { description: "Veteriner kontrol payı", quantity: 1, unitPrice: 700, total: 700 },
      { description: "Ek hizmetler", quantity: 1, unitPrice: 300, total: 300 },
    ],
    total: 18200,
  },
];

// ============================================================================
// APPOINTMENTS (35)
// ============================================================================

export const APPOINTMENTS_DATA = [
  // ---- Day -14 (Thursday) ----
  { id: "apt01", type: "OWNER_RIDE", status: "COMPLETED", date: dateAt(-14, 9, 0), startTime: "09:00", endTime: "10:00", durationMinutes: 60, arenaId: "arena_acik", horseId: "horse_sultan", riderId: "user_mehmet", trainerId: null as string | null, notes: "Sabah binişi, düz çalışma" },
  { id: "apt02", type: "LESSON", status: "COMPLETED", date: dateAt(-14, 15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_yildiz", riderId: "user_zeynep", trainerId: "user_trainer1", notes: "Temel oturuş çalışması" },
  { id: "apt03", type: "LESSON", status: "COMPLETED", date: dateAt(-14, 16, 0), startTime: "16:00", endTime: "16:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_bora", riderId: "user_cem", trainerId: "user_trainer1", notes: "Trot geçişleri" },
  { id: "apt04", type: "LESSON", status: "COMPLETED", date: dateAt(-14, 17, 0), startTime: "17:00", endTime: "17:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_firtina", riderId: "user_deniz", trainerId: "user_trainer2", notes: "Engel atlama serisi" },
  // ---- Day -13 (Friday) ----
  { id: "apt05", type: "OWNER_RIDE", status: "COMPLETED", date: dateAt(-13, 10, 0), startTime: "10:00", endTime: "11:00", durationMinutes: 60, arenaId: "arena_acik", horseId: "horse_prenses", riderId: "user_ayse", trainerId: null as string | null, notes: "Dresaj çalışması" },
  { id: "apt06", type: "LESSON", status: "COMPLETED", date: dateAt(-13, 14, 0), startTime: "14:00", endTime: "14:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_safak", riderId: "user_baris", trainerId: "user_trainer1", notes: "Yürüyüş ve hafif trot" },
  { id: "apt07", type: "LESSON", status: "COMPLETED", date: dateAt(-13, 15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_aslan", riderId: "user_selin", trainerId: "user_trainer2", notes: "Galop geçişleri" },
  { id: "apt08", type: "LESSON", status: "CONFIRMED", date: dateAt(-13, 18, 0), startTime: "18:00", endTime: "18:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_ruzgar", riderId: "user_cem", trainerId: "user_trainer1", notes: "Engel tanıma" },
  // ---- Day -11 (Sunday - reduced) ----
  { id: "apt09", type: "LESSON", status: "COMPLETED", date: dateAt(-11, 10, 0), startTime: "10:00", endTime: "10:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_karamel", riderId: "user_zeynep", trainerId: "user_trainer1", notes: "Hafta sonu ek ders" },
  // ---- Day -10 (Monday) ----
  { id: "apt10", type: "OWNER_RIDE", status: "COMPLETED", date: dateAt(-10, 8, 30), startTime: "08:30", endTime: "09:30", durationMinutes: 60, arenaId: "arena_ana", horseId: "horse_sultan", riderId: "user_mehmet", trainerId: null as string | null, notes: "Dresaj çalışması" },
  { id: "apt11", type: "LESSON", status: "COMPLETED", date: dateAt(-10, 15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_yildiz", riderId: "user_baris", trainerId: "user_trainer1", notes: "Temel kontrol" },
  { id: "apt12", type: "LESSON", status: "COMPLETED", date: dateAt(-10, 16, 0), startTime: "16:00", endTime: "16:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_bora", riderId: "user_selin", trainerId: "user_trainer2", notes: "Dressage temelleri" },
  { id: "apt13", type: "LESSON", status: "COMPLETED", date: dateAt(-10, 17, 0), startTime: "17:00", endTime: "17:30", durationMinutes: 30, arenaId: "arena_acik", horseId: "horse_firtina", riderId: "user_deniz", trainerId: "user_trainer2", notes: "Açık alan engel parkuru" },
  // ---- Day -7 (Thursday) ----
  { id: "apt14", type: "OWNER_RIDE", status: "COMPLETED", date: dateAt(-7, 9, 0), startTime: "09:00", endTime: "10:00", durationMinutes: 60, arenaId: "arena_acik", horseId: "horse_ruzgar", riderId: "user_mehmet", trainerId: null as string | null, notes: "Rüzgar ile serbest biniş" },
  { id: "apt15", type: "LESSON", status: "COMPLETED", date: dateAt(-7, 14, 30), startTime: "14:30", endTime: "15:00", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_bulut", riderId: "user_zeynep", trainerId: "user_trainer1", notes: "Denge çalışması" },
  { id: "apt16", type: "LESSON", status: "COMPLETED", date: dateAt(-7, 16, 0), startTime: "16:00", endTime: "16:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_aslan", riderId: "user_cem", trainerId: "user_trainer2", notes: "Galop kontrolü" },
  { id: "apt17", type: "LESSON", status: "COMPLETED", date: dateAt(-7, 17, 0), startTime: "17:00", endTime: "17:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_prenses", riderId: "user_deniz", trainerId: "user_trainer2", notes: "İleri dresaj hareketleri" },
  { id: "apt18", type: "TRAINING", status: "COMPLETED", date: dateAt(-7, 18, 0), startTime: "18:00", endTime: "19:00", durationMinutes: 60, arenaId: "arena_lonj", horseId: "horse_aslan", riderId: "user_trainer2", trainerId: "user_trainer2", notes: "At eğitimi - lonj çalışması" },
  // ---- Day -5 (Saturday - reduced) ----
  { id: "apt19", type: "LESSON", status: "COMPLETED", date: dateAt(-5, 10, 0), startTime: "10:00", endTime: "10:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_safak", riderId: "user_baris", trainerId: "user_trainer1", notes: "Hafta sonu dersi" },
  { id: "apt20", type: "OWNER_RIDE", status: "COMPLETED", date: dateAt(-5, 11, 0), startTime: "11:00", endTime: "12:00", durationMinutes: 60, arenaId: "arena_acik", horseId: "horse_prenses", riderId: "user_ayse", trainerId: null as string | null, notes: "Hafta sonu binişi" },
  // ---- Day -3 (Monday) ----
  { id: "apt21", type: "OWNER_RIDE", status: "COMPLETED", date: dateAt(-3, 8, 0), startTime: "08:00", endTime: "09:00", durationMinutes: 60, arenaId: "arena_ana", horseId: "horse_sultan", riderId: "user_mehmet", trainerId: null as string | null, notes: "Sabah erken biniş" },
  { id: "apt22", type: "LESSON", status: "COMPLETED", date: dateAt(-3, 15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_yildiz", riderId: "user_zeynep", trainerId: "user_trainer1", notes: "Trot geçişleri" },
  { id: "apt23", type: "LESSON", status: "COMPLETED", date: dateAt(-3, 16, 0), startTime: "16:00", endTime: "16:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_bora", riderId: "user_cem", trainerId: "user_trainer1", notes: "Engel atlama giriş" },
  { id: "apt24", type: "LESSON", status: "CANCELLED", date: dateAt(-3, 17, 0), startTime: "17:00", endTime: "17:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_firtina", riderId: "user_deniz", trainerId: "user_trainer2", notes: "İptal - binici rahatsız" },
  // ---- Day -1 (yesterday) ----
  { id: "apt25", type: "LESSON", status: "COMPLETED", date: dateAt(-1, 14, 0), startTime: "14:00", endTime: "14:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_karamel", riderId: "user_baris", trainerId: "user_trainer1", notes: "Yürüyüş ve hafif çalışma" },
  { id: "apt26", type: "LESSON", status: "COMPLETED", date: dateAt(-1, 15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_aslan", riderId: "user_selin", trainerId: "user_trainer2", notes: "Engel atlama - düşük engeller" },
  { id: "apt27", type: "OWNER_RIDE", status: "COMPLETED", date: dateAt(-1, 10, 0), startTime: "10:00", endTime: "11:00", durationMinutes: 60, arenaId: "arena_acik", horseId: "horse_prenses", riderId: "user_ayse", trainerId: null as string | null, notes: "Dresaj çalışması" },
  // ---- Day 0 (today) ----
  { id: "apt28", type: "OWNER_RIDE", status: "CONFIRMED", date: todayAt(9, 0), startTime: "09:00", endTime: "10:00", durationMinutes: 60, arenaId: "arena_ana", horseId: "horse_sultan", riderId: "user_mehmet", trainerId: null as string | null, notes: "Sabah binişi" },
  { id: "apt29", type: "LESSON", status: "CONFIRMED", date: todayAt(15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_yildiz", riderId: "user_zeynep", trainerId: "user_trainer1", notes: "Galop denemesi", lessonCategory: "FLAT_RIDE", price: 600, trainerInstruction: "Bu ders dizgin kontrolu calisilacak, ogrenci gecen ders gerginlik yasadi. Sakin tempoda ilerleyin." },
  { id: "apt30", type: "LESSON", status: "CONFIRMED", date: todayAt(16, 0), startTime: "16:00", endTime: "16:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_bora", riderId: "user_cem", trainerId: "user_trainer1", notes: "Engel atlama ileri", lessonCategory: "SHOW_JUMPING", price: 900 },
  { id: "apt31", type: "LESSON", status: "PENDING", date: todayAt(17, 0), startTime: "17:00", endTime: "17:30", durationMinutes: 30, arenaId: "arena_acik", horseId: "horse_firtina", riderId: "user_deniz", trainerId: "user_trainer2", notes: "Yarışma hazırlık" },
  // ---- Day +2 (future) ----
  { id: "apt32", type: "LESSON", status: "CONFIRMED", date: dateAt(2, 15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_safak", riderId: "user_baris", trainerId: "user_trainer1", notes: "Haftalık ders" },
  { id: "apt33", type: "LESSON", status: "PENDING", date: dateAt(2, 16, 0), startTime: "16:00", endTime: "16:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_aslan", riderId: "user_selin", trainerId: "user_trainer2", notes: "Engel atlama ilerletme" },
  { id: "apt34", type: "OWNER_RIDE", status: "CONFIRMED", date: dateAt(2, 9, 0), startTime: "09:00", endTime: "10:00", durationMinutes: 60, arenaId: "arena_acik", horseId: "horse_prenses", riderId: "user_ayse", trainerId: null as string | null, notes: "Planlı biniş" },
  // ---- Day +5 (future) ----
  { id: "apt35", type: "LESSON", status: "CONFIRMED", date: dateAt(5, 14, 0), startTime: "14:00", endTime: "14:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_bulut", riderId: "user_zeynep", trainerId: "user_trainer1", notes: "Denge ve oturuş" },
  { id: "apt36", type: "LESSON", status: "PENDING", date: dateAt(5, 16, 0), startTime: "16:00", endTime: "16:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_bora", riderId: "user_cem", trainerId: "user_trainer1", notes: "Orta seviye ilerletme" },
  { id: "apt37", type: "LESSON", status: "CANCELLED", date: dateAt(5, 17, 0), startTime: "17:00", endTime: "17:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_firtina", riderId: "user_deniz", trainerId: "user_trainer2", notes: "İptal - manej bakımı" },
  // ---- Day +7 (future) ----
  { id: "apt38", type: "COMPETITION_PREP", status: "CONFIRMED", date: dateAt(7, 10, 0), startTime: "10:00", endTime: "11:00", durationMinutes: 60, arenaId: "arena_acik", horseId: "horse_firtina", riderId: "user_deniz", trainerId: "user_trainer2", notes: "Bahar turnuvası hazırlığı" },
  { id: "apt39", type: "LESSON", status: "CONFIRMED", date: dateAt(7, 15, 0), startTime: "15:00", endTime: "15:30", durationMinutes: 30, arenaId: "arena_ana", horseId: "horse_yildiz", riderId: "user_baris", trainerId: "user_trainer1", notes: "Temel binicilik" },
  { id: "apt40", type: "OWNER_RIDE", status: "CONFIRMED", date: dateAt(7, 8, 0), startTime: "08:00", endTime: "09:00", durationMinutes: 60, arenaId: "arena_ana", horseId: "horse_sultan", riderId: "user_mehmet", trainerId: null as string | null, notes: "Haftalık rutin biniş" },
];

// ============================================================================
// OBSERVATIONS (~30)
// ============================================================================

export const OBSERVATIONS_DATA = [
  // Day -14
  { id: "obs01", horseId: "horse_yildiz", date: daysAgo(14), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Her şey normal, iştahı yerinde.", observedBy: "user_groom1" },
  { id: "obs02", horseId: "horse_firtina", date: daysAgo(14), appetite: "good", droppings: "normal", behavior: "restless", flag: "ATTENTION", lameness: false, wounds: false, notes: "Biraz huzursuz, rüzgarlı hava etkisi olabilir.", observedBy: "user_groom1" },
  { id: "obs03", horseId: "horse_sultan", date: daysAgo(14), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Genel durumu çok iyi.", observedBy: "user_groom2" },
  // Day -12
  { id: "obs04", horseId: "horse_bora", date: daysAgo(12), appetite: "reduced", droppings: "soft", behavior: "lethargic", flag: "ATTENTION", lameness: false, wounds: false, notes: "İştahı biraz düşük, yumuşak dışkı. Takip ediliyor.", observedBy: "user_groom1" },
  { id: "obs05", horseId: "horse_safak", date: daysAgo(12), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Sakin ve huzurlu, normal gözlem.", observedBy: "user_groom2" },
  { id: "obs06", horseId: "horse_karamel", date: daysAgo(12), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Yaşına göre gayet iyi durumda.", observedBy: "user_groom2" },
  // Day -10
  { id: "obs07", horseId: "horse_ruzgar", date: daysAgo(10), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: true, notes: "Yara iyileşiyor, bandaj değiştirildi.", observedBy: "user_groom1" },
  { id: "obs08", horseId: "horse_prenses", date: daysAgo(10), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Mükemmel durumda, tüy parlak.", observedBy: "user_groom2" },
  { id: "obs09", horseId: "horse_bulut", date: daysAgo(10), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Yaşlı ama stabil, eklem hareketleri iyi.", observedBy: "user_groom1" },
  // Day -8
  { id: "obs10", horseId: "horse_yildiz", date: daysAgo(8), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Normal gözlem.", observedBy: "user_groom1" },
  { id: "obs11", horseId: "horse_aslan", date: daysAgo(8), appetite: "good", droppings: "normal", behavior: "restless", flag: "NORMAL", lameness: false, wounds: false, notes: "Enerjik, padokta koşuyor. Genç at davranışı.", observedBy: "user_groom2" },
  { id: "obs12", horseId: "horse_firtina", date: daysAgo(8), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Sakinleşti, normal duruma döndü.", observedBy: "user_groom1" },
  // Day -6
  { id: "obs13", horseId: "horse_bora", date: daysAgo(6), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "İştahı normale döndü, dışkı normal.", observedBy: "user_groom1" },
  { id: "obs14", horseId: "horse_sultan", date: daysAgo(6), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Çok iyi durumda.", observedBy: "user_groom2" },
  { id: "obs15", horseId: "horse_safak", date: daysAgo(6), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Normal.", observedBy: "user_groom2" },
  // Day -4
  { id: "obs16", horseId: "horse_ruzgar", date: daysAgo(4), appetite: "reduced", droppings: "normal", behavior: "restless", flag: "ATTENTION", lameness: false, wounds: true, notes: "Yara bölgesinde hafif şişlik. Veteriner bilgilendirildi.", observedBy: "user_groom1" },
  { id: "obs17", horseId: "horse_karamel", date: daysAgo(4), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Normal gözlem, eklemi iyi.", observedBy: "user_groom2" },
  { id: "obs18", horseId: "horse_prenses", date: daysAgo(4), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Normal.", observedBy: "user_groom2" },
  // Day -2
  { id: "obs19", horseId: "horse_yildiz", date: daysAgo(2), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Normal.", observedBy: "user_groom1" },
  { id: "obs20", horseId: "horse_firtina", date: daysAgo(2), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Yarışma formunda, enerji seviyesi yüksek.", observedBy: "user_groom1" },
  { id: "obs21", horseId: "horse_aslan", date: daysAgo(2), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Sakin ve uyumlu gözüküyor.", observedBy: "user_groom2" },
  { id: "obs22", horseId: "horse_bulut", date: daysAgo(2), appetite: "reduced", droppings: "hard", behavior: "lethargic", flag: "URGENT", lameness: false, wounds: false, notes: "İştahı düşük, dışkı sert. Hafif kolik belirtisi olabilir. Veteriner arandı!", observedBy: "user_groom1" },
  // Day -1
  { id: "obs23", horseId: "horse_bulut", date: daysAgo(1), appetite: "reduced", droppings: "normal", behavior: "calm", flag: "ATTENTION", lameness: false, wounds: false, notes: "Dün akşam veteriner geldi, tedavi uygulandı. Bugün biraz daha iyi ama takip gerekli.", observedBy: "user_groom1" },
  { id: "obs24", horseId: "horse_sultan", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Mükemmel durumda.", observedBy: "user_groom2" },
  { id: "obs25", horseId: "horse_bora", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Tamamen iyileşti, normal performans.", observedBy: "user_groom1" },
  { id: "obs26", horseId: "horse_ruzgar", date: daysAgo(1), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: true, notes: "Yara kapanıyor, şişlik indi.", observedBy: "user_groom1" },
  // Day 0 (today)
  { id: "obs27", horseId: "horse_yildiz", date: hoursAgo(3), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Sabah gözlemi, her şey normal.", observedBy: "user_groom1" },
  { id: "obs28", horseId: "horse_firtina", date: hoursAgo(3), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Form tutmuş, bugün dersi var.", observedBy: "user_groom1" },
  { id: "obs29", horseId: "horse_bulut", date: hoursAgo(2), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "İştahı tamamen düzeldi, eski haline döndü. Veteriner onay verdi.", observedBy: "user_groom1" },
  { id: "obs30", horseId: "horse_safak", date: hoursAgo(2), appetite: "good", droppings: "normal", behavior: "calm", flag: "NORMAL", lameness: false, wounds: false, notes: "Normal sabah gözlemi.", observedBy: "user_groom2" },
];

// ============================================================================
// TRAINER NOTES (15)
// ============================================================================

export const TRAINER_NOTES_DATA = [
  { id: "tn01", trainerId: "user_trainer1", riderId: "user_zeynep", horseId: "horse_yildiz", appointmentId: "apt02", date: daysAgo(14), performance: 6, content: "Zeynep oturuş pozisyonunda ilerleme gösteriyor. Topukları hâlâ yeterince aşağıda değil, bu konuda çalışmaya devam edeceğiz. Yıldız ile uyumu güzel.", isPrivate: false },
  { id: "tn02", trainerId: "user_trainer1", riderId: "user_cem", horseId: "horse_bora", appointmentId: "apt03", date: daysAgo(14), performance: 7, content: "Cem trot geçişlerinde kendinden emin olmaya başladı. Bora ile iyi anlaşıyor. Galop çalışmasına geçebiliriz.", isPrivate: false },
  { id: "tn03", trainerId: "user_trainer2", riderId: "user_deniz", horseId: "horse_firtina", appointmentId: "apt04", date: daysAgo(14), performance: 9, content: "Deniz engel serisini çok iyi geçti. Fırtına ile mükemmel bir uyum içinde. Bahar turnuvasına hazır.", isPrivate: false },
  { id: "tn04", trainerId: "user_trainer1", riderId: "user_baris", horseId: "horse_safak", appointmentId: "apt06", date: daysAgo(13), performance: 5, content: "Barış henüz çok yeni. Yürüyüşte denge sağlamakta zorlanıyor ama motivasyonu yüksek. Şafak çok sabırlı davrandı.", isPrivate: false },
  { id: "tn05", trainerId: "user_trainer2", riderId: "user_selin", horseId: "horse_aslan", appointmentId: "apt07", date: daysAgo(13), performance: 7, content: "Selin galop geçişlerinde iyileşme gösteriyor. Aslan biraz heyecanlı ama Selin kontrol edebildi. Güzel bir ilerleme.", isPrivate: false },
  { id: "tn06", trainerId: "user_trainer1", riderId: "user_zeynep", horseId: "horse_karamel", appointmentId: "apt09", date: daysAgo(11), performance: 6, content: "Hafta sonu ekstra dersi. Zeynep farklı atla çalışmayı denedi. Karamel'in sakin yapısı sayesinde güven kazandı.", isPrivate: false },
  { id: "tn07", trainerId: "user_trainer1", riderId: "user_baris", horseId: "horse_yildiz", appointmentId: "apt11", date: daysAgo(10), performance: 5, content: "Barış yıldız ile temel kontrol çalıştı. Dizginleri tutma şekli düzeltildi. Yavaş ama istikrarlı ilerleme.", isPrivate: false },
  { id: "tn08", trainerId: "user_trainer2", riderId: "user_selin", horseId: "horse_bora", appointmentId: "apt12", date: daysAgo(10), performance: 7, content: "Selin dresaj temellerini kavramaya başladı. Bora'nın tecrübesi burada çok faydalı. Duruş ve geçişler üzerine çalıştık.", isPrivate: false },
  { id: "tn09", trainerId: "user_trainer2", riderId: "user_deniz", horseId: "horse_firtina", appointmentId: "apt13", date: daysAgo(10), performance: 8, content: "Açık alanda engel parkuru çalışması. Deniz rüzgâra rağmen Fırtına'yı iyi kontrol etti. Parkur zamanı iyi.", isPrivate: false },
  { id: "tn10", trainerId: "user_trainer1", riderId: "user_zeynep", horseId: "horse_bulut", appointmentId: "apt15", date: daysAgo(7), performance: 7, content: "Zeynep denge çalışmasında büyük ilerleme kaydetti. Bulut'un sakin yapısı çok yardımcı oldu. Gözleri kapalı denge egzersizi yaptık.", isPrivate: false },
  { id: "tn11", trainerId: "user_trainer2", riderId: "user_cem", horseId: "horse_aslan", appointmentId: "apt16", date: daysAgo(7), performance: 8, content: "Cem galop kontrolünde çok iyi. Aslan'ın enerjisini iyi yönlendiriyor. Engel atlama çalışmasına başlayabiliriz.", isPrivate: false },
  { id: "tn12", trainerId: "user_trainer1", riderId: "user_zeynep", horseId: "horse_yildiz", appointmentId: "apt22", date: daysAgo(3), performance: 7, content: "Trot geçişlerinde belirgin iyileşme! Topuklar artık daha aşağıda. Zeynep hızla ilerliyor.", isPrivate: false },
  { id: "tn13", trainerId: "user_trainer1", riderId: "user_cem", horseId: "horse_bora", appointmentId: "apt23", date: daysAgo(3), performance: 8, content: "Engel atlama girişi mükemmeldi. Cem çok doğal bir his geliştirdi. Bora ile birlikte 60 cm engelleri rahatça geçiyor.", isPrivate: false },
  { id: "tn14", trainerId: "user_trainer1", riderId: "user_baris", horseId: "horse_karamel", appointmentId: "apt25", date: daysAgo(1), performance: 6, content: "Barış yürüyüş ve hafif çalışmada daha rahat hissediyor artık. Oturuş pozisyonu düzeliyor. Bir sonraki derste trot deneyebiliriz.", isPrivate: false },
  { id: "tn15", trainerId: "user_trainer2", riderId: "user_selin", horseId: "horse_aslan", appointmentId: "apt26", date: daysAgo(1), performance: 8, content: "Düşük engeller ile çalıştık. Selin çok güzel bir pozisyon tutuyor. Aslan'ın atlayışları düzgün. Yükseklik artırılabilir.", isPrivate: false },
];

// ============================================================================
// NOTIFICATIONS (20)
// ============================================================================

export const NOTIFICATIONS_DATA = [
  { id: "notif01", userId: "user_zeynep", type: "appointment", title: "Ders Hatırlatma", body: "Yarın saat 15:00'te Yıldız ile dersiniz var. Hazırlıklı gelin!", isRead: true, link: "/member", createdAt: daysAgo(7) },
  { id: "notif02", userId: "user_cem", type: "appointment", title: "Ders Onaylandı", body: "16:00 dersini Elif Korkmaz onayladı. Bora ile çalışacaksınız.", isRead: true, link: "/member", createdAt: daysAgo(6) },
  { id: "notif03", userId: "user_deniz", type: "appointment", title: "Ders İptali", body: "17:00 dersiniz iptal edildi. Yeni tarih için antrenörünüzle görüşün.", isRead: true, link: "/member", createdAt: daysAgo(3) },
  { id: "notif04", userId: "user_mehmet", type: "payment", title: "Fatura Oluşturuldu", body: "Sultan için Şubat pansiyon faturanız hazırlandı. Tutar: 18.800 TL", isRead: true, link: "/member/payments", createdAt: daysAgo(5) },
  { id: "notif05", userId: "user_mehmet", type: "payment", title: "Fatura Oluşturuldu", body: "Rüzgar için Şubat pansiyon faturanız hazırlandı. Tutar: 17.500 TL", isRead: true, link: "/member/payments", createdAt: daysAgo(5) },
  { id: "notif06", userId: "user_ayse", type: "payment", title: "Fatura Oluşturuldu", body: "Prenses için Şubat pansiyon faturanız hazırlandı. Tutar: 18.200 TL", isRead: true, link: "/member/payments", createdAt: daysAgo(5) },
  { id: "notif07", userId: "user_admin", type: "health", title: "Acil Gözlem Bildirimi", body: "Bulut için acil gözlem kaydedildi. İştahı düşük, kolik belirtisi olabilir.", isRead: true, link: "/admin/horses", createdAt: daysAgo(2) },
  { id: "notif08", userId: "user_trainer1", type: "announcement", title: "Yeni Duyuru", body: "Bahar Turnuvası Kayıtları Açıldı - detaylar duyurular sayfasında.", isRead: true, link: "/trainer", createdAt: daysAgo(4) },
  { id: "notif09", userId: "user_groom1", type: "stock", title: "Düşük Stok Uyarısı", body: "Vitamin E+Selenium stoku minimum seviyeye yaklaşıyor. Sipariş verilmeli.", isRead: false, link: "/groom/stock", createdAt: daysAgo(3) },
  { id: "notif10", userId: "user_groom2", type: "task", title: "Görev Atandı", body: "Bulut'un özel bakımı size atandı. Veteriner talimatlarını kontrol edin.", isRead: false, link: "/groom", createdAt: daysAgo(2) },
  { id: "notif11", userId: "user_baris", type: "appointment", title: "Ders Hatırlatma", body: "Yarın saat 15:00'te Şafak ile dersiniz var.", isRead: false, link: "/member", createdAt: daysAgo(1) },
  { id: "notif12", userId: "user_selin", type: "appointment", title: "Ders Hatırlatma", body: "2 gün sonra saat 16:00'da Aslan ile dersiniz var.", isRead: false, link: "/member", createdAt: daysAgo(1) },
  { id: "notif13", userId: "user_zeynep", type: "appointment", title: "Bugünkü Ders", body: "Bugün saat 15:00'te Yıldız ile dersiniz var. İyi dersler!", isRead: false, link: "/member", createdAt: hoursAgo(6) },
  { id: "notif14", userId: "user_cem", type: "appointment", title: "Bugünkü Ders", body: "Bugün saat 16:00'da Bora ile dersiniz var.", isRead: false, link: "/member", createdAt: hoursAgo(6) },
  { id: "notif15", userId: "user_deniz", type: "appointment", title: "Bugünkü Ders", body: "Bugün saat 17:00'de Fırtına ile dersiniz var. Onay bekleniyor.", isRead: false, link: "/member", createdAt: hoursAgo(5) },
  { id: "notif16", userId: "user_admin", type: "stock", title: "Stok Raporu", body: "Haftalık stok raporu hazır. Sinek İlacı stoku minimum seviyeye yakın.", isRead: true, link: "/admin/stock", createdAt: daysAgo(1) },
  { id: "notif17", userId: "user_trainer2", type: "appointment", title: "Yeni Randevu", body: "Deniz Şahin yarışma hazırlık dersi talep etti. Onayınız bekleniyor.", isRead: false, link: "/trainer/calendar", createdAt: hoursAgo(4) },
  { id: "notif18", userId: "user_mehmet", type: "health", title: "Veteriner Raporu", body: "Sultan'ın aylık kontrol raporu sisteme yüklendi.", isRead: true, link: "/member/my-horse", createdAt: daysAgo(5) },
  { id: "notif19", userId: "user_ayse", type: "announcement", title: "Yeni Duyuru", body: "Manej Bakım Çalışması - Ana Manej 2 gün kapalı olacaktır.", isRead: false, link: "/member/announcements", createdAt: daysAgo(2) },
  { id: "notif20", userId: "user_admin", type: "payment", title: "Ödeme Hatırlatma", body: "Barış Yılmaz'ın kısmi ödemesi kaldı. Kalan tutar: 3.000 TL", isRead: true, link: "/admin/payments", createdAt: daysAgo(1) },
];

// ============================================================================
// MEMBERSHIP SUBSCRIPTIONS (7)
// ============================================================================

export const MEMBERSHIP_SUBS_DATA = [
  { id: "ms1", memberId: "user_zeynep", membershipTypeId: "mt_ogrenci", startDate: daysAgo(180), endDate: daysFromNow(185), isAutoRenew: true, isActive: true },
  { id: "ms2", memberId: "user_cem", membershipTypeId: "mt_standart", startDate: daysAgo(120), endDate: daysFromNow(245), isAutoRenew: true, isActive: true },
  { id: "ms3", memberId: "user_deniz", membershipTypeId: "mt_premium", startDate: daysAgo(90), endDate: daysFromNow(275), isAutoRenew: true, isActive: true },
  { id: "ms4", memberId: "user_mehmet", membershipTypeId: "mt_atsahibi", startDate: daysAgo(200), endDate: daysFromNow(165), isAutoRenew: true, isActive: true },
  { id: "ms5", memberId: "user_ayse", membershipTypeId: "mt_atsahibi", startDate: daysAgo(150), endDate: daysFromNow(215), isAutoRenew: false, isActive: true },
  { id: "ms6", memberId: "user_baris", membershipTypeId: "mt_ogrenci", startDate: daysAgo(30), endDate: daysFromNow(335), isAutoRenew: true, isActive: true },
  { id: "ms7", memberId: "user_selin", membershipTypeId: "mt_standart", startDate: daysAgo(60), endDate: daysFromNow(305), isAutoRenew: true, isActive: true },
];

// ============================================================================
// HORSE DOCUMENTS (12)
// ============================================================================

export const HORSE_DOCUMENTS_DATA = [
  // Passports for all 10 horses
  { id: "doc01", horseId: "horse_yildiz", type: "passport", title: "At Pasaportu - Yıldız", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(2000) },
  { id: "doc02", horseId: "horse_bora", type: "passport", title: "At Pasaportu - Bora", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(3000) },
  { id: "doc03", horseId: "horse_firtina", type: "passport", title: "At Pasaportu - Fırtına", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(1500) },
  { id: "doc04", horseId: "horse_safak", type: "passport", title: "At Pasaportu - Şafak", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(2500) },
  { id: "doc05", horseId: "horse_karamel", type: "passport", title: "At Pasaportu - Karamel", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(3500) },
  { id: "doc06", horseId: "horse_sultan", type: "passport", title: "At Pasaportu - Sultan", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(2200) },
  { id: "doc07", horseId: "horse_ruzgar", type: "passport", title: "At Pasaportu - Rüzgar", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(1800) },
  { id: "doc08", horseId: "horse_prenses", type: "passport", title: "At Pasaportu - Prenses", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(2800) },
  { id: "doc09", horseId: "horse_bulut", type: "passport", title: "At Pasaportu - Bulut", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(4000) },
  { id: "doc10", horseId: "horse_aslan", type: "passport", title: "At Pasaportu - Aslan", fileUrl: "", expiryDate: null as Date | null, createdAt: daysAgo(1200) },
  // Insurance for boarder horses
  { id: "doc11", horseId: "horse_sultan", type: "insurance", title: "Kapsamlı At Sigortası - Sultan", fileUrl: "", expiryDate: daysFromNow(305), createdAt: daysAgo(60) },
  { id: "doc12", horseId: "horse_prenses", type: "insurance", title: "At Sigortası - Prenses", fileUrl: "", expiryDate: daysFromNow(275), createdAt: daysAgo(90) },
];

// ============================================================================
// Gun anahtari yardimcisi ("YYYY-MM-DD")
// ============================================================================

function dayKey(daysOffset: number = 0): string {
  const d = new Date(Date.now() + daysOffset * 86400000);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// ============================================================================
// PACKAGE TEMPLATES (3) - Ders paket tarzlari
// ============================================================================

export const PACKAGE_TEMPLATES_DATA = [
  { id: "tpl01", clubId: CLUB_ID, name: "Baslangic Paketi 8 Ders", description: "Yeni baslayanlar icin duz binis agirlikli paket", totalLessons: 8, price: 4800, lessonCategory: "FLAT_RIDE", validityDays: 60, isActive: true, sortOrder: 1, createdAt: daysAgo(90) },
  { id: "tpl02", clubId: CLUB_ID, name: "Temel Egitim 10 Ders", description: "Temel binicilik egitimi paketi", totalLessons: 10, price: 7500, lessonCategory: "BASIC_TRAINING", validityDays: 90, isActive: true, sortOrder: 2, createdAt: daysAgo(90) },
  { id: "tpl03", clubId: CLUB_ID, name: "Engel Atlama 12 Ders", description: "Engel atlama odakli ileri seviye paket", totalLessons: 12, price: 10800, lessonCategory: "SHOW_JUMPING", validityDays: 90, isActive: true, sortOrder: 3, createdAt: daysAgo(90) },
];

// ============================================================================
// GUEST RIDES (3) - Misafir ucretli gezinti (bugun)
// ============================================================================

export const GUEST_RIDES_DATA = [
  { id: "gr01", clubId: CLUB_ID, guestName: "Okan Sezer", guestPhone: "+90 544 111 22 33", partySize: 1, date: dayKey(0), queueNumber: 1, status: "COMPLETED", amount: 500, isPaid: true, notes: "Ilk kez biniyor", createdBy: "user_admin", completedAt: hoursAgo(2), createdAt: hoursAgo(4) },
  { id: "gr02", clubId: CLUB_ID, guestName: "Melis Kurt", guestPhone: "+90 544 222 33 44", partySize: 2, date: dayKey(0), queueNumber: 2, status: "IN_PROGRESS", amount: 1000, isPaid: true, notes: "Cocugu ile birlikte", createdBy: "user_admin", startedAt: hoursAgo(1), createdAt: hoursAgo(3) },
  { id: "gr03", clubId: CLUB_ID, guestName: "Serkan Aydin", guestPhone: "+90 544 333 44 55", partySize: 1, date: dayKey(0), queueNumber: 3, status: "WAITING", amount: 500, isPaid: false, notes: "", createdBy: "user_admin", createdAt: hoursAgo(1) },
];

// ============================================================================
// HORSE ACTIVITY LOGS (3) - Gunluk cikis / lonj kayitlari (bugun)
// ============================================================================

export const HORSE_ACTIVITY_LOGS_DATA = [
  { id: "hal01", clubId: CLUB_ID, horseId: "horse_aslan", horseName: "Aslan", date: dayKey(0), activityType: "LUNGE", durationMinutes: 30, notes: "Sabah lonj calismasi", recordedBy: "user_groom1", recordedByName: "Hasan Celik", createdAt: todayAt(8, 30) },
  { id: "hal02", clubId: CLUB_ID, horseId: "horse_bulut", horseName: "Bulut", date: dayKey(0), activityType: "TURNOUT", durationMinutes: 60, notes: "Padokta serbest birakildi", recordedBy: "user_groom1", recordedByName: "Hasan Celik", createdAt: todayAt(9, 0) },
  { id: "hal03", clubId: CLUB_ID, horseId: "horse_karamel", horseName: "Karamel", date: dayKey(0), activityType: "WALKER", durationMinutes: 20, notes: "", recordedBy: "user_groom2", recordedByName: "Mustafa Kaya", createdAt: todayAt(10, 0) },
];

// ============================================================================
// MEMBER DOCUMENTS (4) - Uye belgeleri (saglik/efor/muvafakatname/lisans)
// ============================================================================

export const MEMBER_DOCUMENTS_DATA = [
  { id: "md01", clubId: CLUB_ID, userId: "user_zeynep", userName: "Zeynep Arslan", type: "health_report", title: "Saglik Raporu 2026", description: "Binicilige engel durum yoktur", issueDate: daysAgo(90), expiryDate: daysFromNow(180), fileURL: "", notes: "", uploadedBy: "user_admin", createdAt: daysAgo(90) },
  { id: "md02", clubId: CLUB_ID, userId: "user_zeynep", userName: "Zeynep Arslan", type: "consent", title: "Veli Muvafakatnamesi", description: "Veli onay belgesi - Fatma Arslan", issueDate: daysAgo(90), expiryDate: null as Date | null, fileURL: "", notes: "18 yas alti uye icin zorunlu", uploadedBy: "user_admin", createdAt: daysAgo(90) },
  { id: "md03", clubId: CLUB_ID, userId: "user_cem", userName: "Cem Ozturk", type: "effort_report", title: "Efor Testi Raporu", description: "Kardiyoloji efor testi sonucu normal", issueDate: daysAgo(340), expiryDate: daysFromNow(20), fileURL: "", notes: "Suresi yaklasixyor, yenileme hatirlatilmali", uploadedBy: "user_admin", createdAt: daysAgo(340) },
  { id: "md04", clubId: CLUB_ID, userId: "user_deniz", userName: "Deniz Sahin", type: "license", title: "TBF Binici Lisansi", description: "Federasyon yarisma lisansi", issueDate: daysAgo(180), expiryDate: daysFromNow(365), fileURL: "", notes: "", uploadedBy: "user_admin", createdAt: daysAgo(180) },
];

// ============================================================================
// BOARDER RESOURCES (3) - Pansiyoner kaynaklari (not/video/kilavuz)
// ============================================================================

export const BOARDER_RESOURCES_DATA = [
  { id: "br01", clubId: CLUB_ID, title: "Haftalik Calisma Programi Notu", type: "note", description: "Pansiyon atlari icin genel calisma duzeni", content: "Pazartesi: Lonj 30 dk. Sali: Duz binis 45 dk. Carsamba: Dinlenme. Persembe: Engel calismasi. Cuma: Arazi yuruyusu. Cumartesi: Serbest padok. Pazar: Dinlenme.", url: "", horseId: "", horseName: "", createdBy: "user_admin", createdAt: daysAgo(14) },
  { id: "br02", clubId: CLUB_ID, title: "Dresaj Temel Hareketler Videosu", type: "video", description: "Sultan icin onerilen dresaj calisma videosu", content: "", url: "https://www.youtube.com/watch?v=SkKGtc8HXbo", horseId: "horse_sultan", horseName: "Sultan", createdBy: "user_admin", createdAt: daysAgo(7) },
  { id: "br03", clubId: CLUB_ID, title: "At Bakim Kilavuzu", type: "guide", description: "Pansiyoner at sahipleri icin mevsimsel bakim rehberi", content: "", url: "https://www.binicilik.org.tr", horseId: "", horseName: "", createdBy: "user_admin", createdAt: daysAgo(30) },
];
