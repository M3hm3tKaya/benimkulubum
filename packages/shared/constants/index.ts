// ============================================================================
// BenimKulübüm - Shared Constants & Turkish Label Mappings
// Horse Club Management System
// ============================================================================

import type {
  UserRole,
  RiderLevel,
  HorseGender,
  ArenaType,
  AppointmentType,
  AppointmentStatus,
  LessonCategory,
  AgeGroup,
  HorseActivityType,
  GuestRideStatus,
  BoarderResourceType,
  MemberDocumentType,
  PermissionModule,
  ArenaLevelMixPolicy,
  WizardStartMode,
  HealthRecordType,
  ObservationAppetite,
  ObservationDroppings,
  ObservationBehavior,
  ObservationFlag,
  TaskType,
  TaskStatus,
  EquipmentType,
  EquipmentStatus,
  StockCategory,
  StockUnit,
  PaymentStatus,
  PaymentCategory,
  DocumentType,
  CompetitionType,
  AnnouncementPriority,
  NotificationType,
  MembershipPeriod,
  LevelCompatibility,
} from "../types";

// ---- User Roles ----

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Yönetici",
  TRAINER: "Antrenör",
  GROOM: "Seyis",
  MEMBER: "Üye",
};

export const USER_ROLES: UserRole[] = ["ADMIN", "TRAINER", "GROOM", "MEMBER"];

// ---- Rider Levels ----

export const RIDER_LEVEL_LABELS: Record<RiderLevel, string> = {
  BEGINNER: "Başlangıç",
  INTERMEDIATE: "Orta",
  ADVANCED: "İleri",
};

export const RIDER_LEVELS: RiderLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

// ---- Horse Gender ----

export const HORSE_GENDER_LABELS: Record<HorseGender, string> = {
  stallion: "Aygır",
  mare: "Kısrak",
  gelding: "İğdiş",
};

export const HORSE_GENDERS: HorseGender[] = ["stallion", "mare", "gelding"];

// ---- Arena Type ----

export const ARENA_TYPE_LABELS: Record<ArenaType, string> = {
  indoor: "Kapalı Manej",
  outdoor: "Açık Manej",
  mini: "Mini Manej",
  round_pen: "Yuvarlak Padok",
};

export const ARENA_TYPES: ArenaType[] = ["indoor", "outdoor", "mini", "round_pen"];

// ---- Appointment Type ----

export const APPOINTMENT_TYPE_LABELS: Record<AppointmentType, string> = {
  LESSON: "Ders",
  OWNER_RIDE: "Sahip Binişi",
  FREE_RIDE: "Serbest Biniş",
  TRAINING: "Antrenman",
  COMPETITION_PREP: "Yarışma Hazırlık",
  TRAIL_RIDE: "Arazi Binisi",
  GROUP_RIDE: "Gruplu Binis",
};

export const APPOINTMENT_TYPES: AppointmentType[] = [
  "LESSON",
  "OWNER_RIDE",
  "FREE_RIDE",
  "TRAINING",
  "COMPETITION_PREP",
  "TRAIL_RIDE",
  "GROUP_RIDE",
];

/** OWNER_RIDE hariç, kullanıcının seçebileceği türler */
export const MEMBER_SELECTABLE_TYPES: AppointmentType[] = [
  "LESSON",
  "FREE_RIDE",
  "TRAINING",
  "COMPETITION_PREP",
  "TRAIL_RIDE",
  "GROUP_RIDE",
];

/** Admin/antrenor randevu olustururken secebilecegi tum turler (OWNER_RIDE otomatik tespit edilir) */
export const ADMIN_SELECTABLE_TYPES: AppointmentType[] = [
  "LESSON",
  "FREE_RIDE",
  "TRAINING",
  "COMPETITION_PREP",
  "TRAIL_RIDE",
  "GROUP_RIDE",
];

/** Randevu görüntü etiketi — OWNER_RIDE ise "Sahip Binişi - Ders" formatı */
export function getAppointmentDisplayLabel(
  type: AppointmentType,
  subType?: AppointmentType
): string {
  if (type === "OWNER_RIDE" && subType) {
    return `Sahip Binişi - ${APPOINTMENT_TYPE_LABELS[subType]}`;
  }
  return APPOINTMENT_TYPE_LABELS[type];
}

// ---- Appointment Status ----

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  PENDING_OWNER_APPROVAL: "Sahip Onayi Bekliyor",
  PENDING: "Beklemede",
  CONFIRMED: "Onaylandı",
  CANCELLED: "İptal Edildi",
  COMPLETED: "Tamamlandı",
  NO_SHOW: "Gelmedi",
};

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "PENDING_OWNER_APPROVAL",
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "COMPLETED",
  "NO_SHOW",
];

// ---- Health Record Type ----

export const HEALTH_RECORD_TYPE_LABELS: Record<HealthRecordType, string> = {
  vaccination: "Aşılama",
  vet_visit: "Veteriner Ziyareti",
  farrier: "Nalbur",
  dental: "Diş Bakımı",
  injury: "Yaralanma",
  parasite: "Parazit Tedavisi",
};

export const HEALTH_RECORD_TYPES: HealthRecordType[] = [
  "vaccination",
  "vet_visit",
  "farrier",
  "dental",
  "injury",
  "parasite",
];

// ---- Observation: Appetite ----

export const OBSERVATION_APPETITE_LABELS: Record<ObservationAppetite, string> = {
  good: "İyi",
  reduced: "Azalmış",
  none: "Yok",
};

export const OBSERVATION_APPETITES: ObservationAppetite[] = ["good", "reduced", "none"];

// ---- Observation: Droppings ----

export const OBSERVATION_DROPPINGS_LABELS: Record<ObservationDroppings, string> = {
  normal: "Normal",
  soft: "Yumuşak",
  hard: "Sert",
  diarrhea: "İshal",
};

export const OBSERVATION_DROPPINGS_VALUES: ObservationDroppings[] = [
  "normal",
  "soft",
  "hard",
  "diarrhea",
];

// ---- Observation: Behavior ----

export const OBSERVATION_BEHAVIOR_LABELS: Record<ObservationBehavior, string> = {
  calm: "Sakin",
  restless: "Huzursuz",
  lethargic: "Uyuşuk",
  aggressive: "Saldırgan",
};

export const OBSERVATION_BEHAVIORS: ObservationBehavior[] = [
  "calm",
  "restless",
  "lethargic",
  "aggressive",
];

// ---- Observation: Flag ----

export const OBSERVATION_FLAG_LABELS: Record<ObservationFlag, string> = {
  NORMAL: "Normal",
  ATTENTION: "Dikkat",
  URGENT: "Acil",
};

export const OBSERVATION_FLAGS: ObservationFlag[] = ["NORMAL", "ATTENTION", "URGENT"];

// ---- Task Type ----

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  GROOMING: "Tımarlık",
  FEEDING: "Yemleme",
  TACK_UP: "Takımlama",
  COOL_DOWN: "Soğutma",
  MEDICATION: "İlaç",
  CLEANING: "Temizlik",
  EQUIPMENT_CHECK: "Ekipman Kontrolü",
};

export const TASK_TYPES: TaskType[] = [
  "GROOMING",
  "FEEDING",
  "TACK_UP",
  "COOL_DOWN",
  "MEDICATION",
  "CLEANING",
  "EQUIPMENT_CHECK",
];

// ---- Task Status ----

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: "Beklemede",
  IN_PROGRESS: "Devam Ediyor",
  COMPLETED: "Tamamlandı",
  SKIPPED: "Atlandı",
};

export const TASK_STATUSES: TaskStatus[] = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "SKIPPED",
];

// ---- Equipment Type ----

export const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, string> = {
  saddle: "Eyer",
  bridle: "Başlık",
  martingale: "Martingal",
  boots: "Bacak Koruyucu",
  blanket: "Çul / Örtü",
  other: "Diğer",
};

export const EQUIPMENT_TYPES: EquipmentType[] = [
  "saddle",
  "bridle",
  "martingale",
  "boots",
  "blanket",
  "other",
];

// ---- Equipment Status ----

export const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  ACTIVE: "Aktif",
  MAINTENANCE: "Bakımda",
  RETIRED: "Kullanım Dışı",
};

export const EQUIPMENT_STATUS_VALUES: EquipmentStatus[] = [
  "ACTIVE",
  "MAINTENANCE",
  "RETIRED",
];

// ---- Equipment Document Type ----

export const EQUIPMENT_DOCUMENT_TYPE_LABELS: Record<import("../types").EquipmentDocumentType, string> = {
  warranty: "Garanti Belgesi",
  invoice: "Fatura",
  manual: "Kullanim Kilavuzu",
  other: "Diger",
};

export const EQUIPMENT_DOCUMENT_TYPES: import("../types").EquipmentDocumentType[] = [
  "warranty", "invoice", "manual", "other",
];

// ---- Stock Category ----

export const STOCK_CATEGORY_LABELS: Record<StockCategory, string> = {
  feed_hay: "Kuru Ot",
  feed_grain: "Tahıl Yem",
  supplement: "Takviye",
  medicine: "İlaç",
  grooming: "Bakım Malzemesi",
  other: "Diğer",
};

export const STOCK_CATEGORIES: StockCategory[] = [
  "feed_hay",
  "feed_grain",
  "supplement",
  "medicine",
  "grooming",
  "other",
];

// ---- System Stock Categories ----

export const SYSTEM_STOCK_CATEGORIES: { slug: string; name: string; sortOrder: number }[] = [
  { slug: "feed_hay", name: "Kuru Ot", sortOrder: 1 },
  { slug: "feed_grain", name: "Tahil Yem", sortOrder: 2 },
  { slug: "supplement", name: "Takviye", sortOrder: 3 },
  { slug: "medicine", name: "Ilac", sortOrder: 4 },
  { slug: "grooming", name: "Bakim Malzemesi", sortOrder: 5 },
  { slug: "other", name: "Diger", sortOrder: 6 },
];

// ---- Stock Ownership ----

export const STOCK_OWNERSHIP_LABELS: Record<import("../types").StockOwnership, string> = {
  CLUB: "Kulup Mali",
  OWNER: "Sahip Mali",
  POOL: "Havuz",
  CONSIGNMENT: "Emanet",
};

export const STOCK_OWNERSHIPS: import("../types").StockOwnership[] = [
  "CLUB", "OWNER", "POOL", "CONSIGNMENT",
];

// ---- Stock Unit ----

export const STOCK_UNIT_LABELS: Record<StockUnit, string> = {
  kg: "Kilogram",
  litre: "Litre",
  piece: "Adet",
};

export const STOCK_UNITS: StockUnit[] = ["kg", "litre", "piece"];

// ---- Stock Movement Type ----

export const STOCK_MOVEMENT_TYPE_LABELS: Record<import("../types").StockMovementType, string> = {
  in: "Giris",
  out: "Cikis",
  adjustment: "Duzeltme",
  spoiled: "Bozulma",
  expired: "Suresi Gecmis",
  waste: "Fire",
  ratio_problem: "Rasyon Problemi",
  disposal: "Imha / Kalan Stok Cikisi",
};

export const STOCK_MOVEMENT_TYPES: import("../types").StockMovementType[] = [
  "in", "out", "adjustment", "spoiled", "expired", "waste", "ratio_problem", "disposal",
];

export const STOCK_LOSS_TYPES: import("../types").StockMovementType[] = [
  "spoiled", "expired", "waste", "ratio_problem", "disposal",
];

// ---- Payment Status ----

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Beklemede",
  PAID: "Ödendi",
  PARTIAL: "Kısmi Ödeme",
  OVERDUE: "Vadesi Geçmiş",
  CANCELLED: "İptal",
};

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "PENDING",
  "PAID",
  "PARTIAL",
  "OVERDUE",
  "CANCELLED",
];

// ---- Payment Category ----

export const PAYMENT_CATEGORY_LABELS: Record<PaymentCategory, string> = {
  lesson: "Ders",
  boarding: "Pansiyon",
  membership: "Üyelik",
  veterinary: "Veteriner",
  farrier: "Nalbur",
  guest_ride: "Misafir Gezinti",
  penalty: "Iptal Cezasi",
  rental: "Kiralama",
  subscription: "Abonelik",
  other: "Diğer",
};

export const PAYMENT_CATEGORIES: PaymentCategory[] = [
  "lesson",
  "boarding",
  "membership",
  "veterinary",
  "farrier",
  "guest_ride",
  "penalty",
  "rental",
  "subscription",
  "other",
];

// ---- Document Type ----

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  passport: "Pasaport",
  visa: "Vize",
  health_cert: "Sağlık Belgesi",
  insurance: "Sigorta",
};

export const DOCUMENT_TYPES: DocumentType[] = [
  "passport",
  "visa",
  "health_cert",
  "insurance",
];

// ---- Competition Type ----

export const COMPETITION_TYPE_LABELS: Record<CompetitionType, string> = {
  showjumping: "Engel Atlama",
  dressage: "Dresaj",
  endurance: "Dayanıklılık",
  eventing: "At Terbiyesi",
};

export const COMPETITION_TYPES: CompetitionType[] = [
  "showjumping",
  "dressage",
  "endurance",
  "eventing",
];

// ---- Announcement Priority ----

export const ANNOUNCEMENT_PRIORITY_LABELS: Record<AnnouncementPriority, string> = {
  LOW: "Düşük",
  NORMAL: "Normal",
  HIGH: "Yüksek",
  URGENT: "Acil",
};

export const ANNOUNCEMENT_PRIORITIES: AnnouncementPriority[] = [
  "LOW",
  "NORMAL",
  "HIGH",
  "URGENT",
];

// ---- Notification Type ----

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  appointment: "Randevu",
  payment: "Ödeme",
  health: "Sağlık",
  stock: "Stok",
  task: "Görev",
  announcement: "Duyuru",
  package: "Ders Paketi",
  queue: "Sira",
};

export const NOTIFICATION_TYPES: NotificationType[] = [
  "appointment",
  "payment",
  "health",
  "stock",
  "task",
  "announcement",
  "package",
  "queue",
];

// ---- Membership Period ----

export const MEMBERSHIP_PERIOD_LABELS: Record<MembershipPeriod, string> = {
  monthly: "Aylık",
  yearly: "Yıllık",
};

export const MEMBERSHIP_PERIODS: MembershipPeriod[] = ["monthly", "yearly"];

// ---- Level Compatibility ----

export const LEVEL_COMPATIBILITY_LABELS: Record<LevelCompatibility, string> = {
  COMPATIBLE: "Uyumlu",
  CONDITIONAL: "Koşullu",
  INCOMPATIBLE: "Uyumsuz",
};

export const LEVEL_COMPATIBILITIES: LevelCompatibility[] = [
  "COMPATIBLE",
  "CONDITIONAL",
  "INCOMPATIBLE",
];

// ---- Application-wide constants ----

export const APP_NAME = "BenimKulübüm";
export const DEFAULT_CURRENCY = "TRY";
export const DEFAULT_TIMEZONE = "Europe/Istanbul";
export const DEFAULT_LOCALE = "tr-TR";
export const DEFAULT_LESSON_DURATION_MINUTES = 60;
export const MAX_RIDERS_PER_LESSON = 6;
export const DEFAULT_BOOKING_LEAD_TIME_HOURS = 2;
export const DEFAULT_CANCELLATION_DEADLINE_HOURS = 24;

// ---- Default Appointment Settings (admin-configurable) ----

export const DEFAULT_APPOINTMENT_SETTINGS = {
  timeSlotStart: "07:00",
  timeSlotEnd: "20:30",
  timeSlotIntervalMinutes: 30,
  adminDurationOptions: [30, 45, 60] as number[],
  memberDurationOptions: [30, 45, 60, 90, 120] as number[],
  defaultDuration: 60,
  ownerPriorityStart: "08:00",
  ownerPriorityEnd: "10:00",
  lessonPriorityStart: "10:00",
  lessonPriorityEnd: "18:00",
  bookingLeadTimeHours: 2,
  cancellationDeadlineHours: 24,
  maxRidersPerLesson: 6,
  defaultMaxDailyLessons: 3,
  defaultMaxDailyWorkMinutes: 180,
  dailyLimitEnforcement: "SOFT" as "SOFT" | "HARD",
  memberSelectableTypes: ["LESSON", "FREE_RIDE", "TRAINING", "COMPETITION_PREP"] as AppointmentType[],
  levelCompatibility: {
    BEGINNER: { BEGINNER: "COMPATIBLE", INTERMEDIATE: "CONDITIONAL", ADVANCED: "INCOMPATIBLE" },
    INTERMEDIATE: { BEGINNER: "COMPATIBLE", INTERMEDIATE: "COMPATIBLE", ADVANCED: "CONDITIONAL" },
    ADVANCED: { BEGINNER: "COMPATIBLE", INTERMEDIATE: "COMPATIBLE", ADVANCED: "COMPATIBLE" },
  } as Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>,
  // ---- Ders kategorisi fiyatlandirma (TL) ----
  lessonCategoryPricing: {
    FLAT_RIDE: 600,
    BASIC_TRAINING: 750,
    SHOW_JUMPING: 900,
  } as Record<LessonCategory, number>,
  // ---- At secme secenegi: uye randevu alirken at secebilsin mi ----
  memberCanChooseHorse: true,
  // ---- Randevu baslarken varsayilan akis (hangisi oncelikli) ----
  defaultWizardMode: "DATE_FIRST" as WizardStartMode,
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
  } as Record<RiderLevel, AppointmentType[]>,
  // ---- Ayni manejde bulunma kurallari ----
  blockStallionMareMix: true,
  levelMixPolicy: "WARN" as ArenaLevelMixPolicy,
  // ---- Gruplu binis saat basi kota ----
  groupRideQuota: 5,
  // ---- Iptal cezalari ----
  cancellationPenaltyEnabled: false,
  cancellationPenaltyAmount: 250,
  // ---- Misafir gezinti ----
  guestRidePrice: 500,
  guestRideDurationMinutes: 15,
  // ---- WhatsApp asistan ----
  whatsappEnabled: false,
  whatsappNumber: "",
  // ---- Federasyon iframe ----
  federationIframeUrl: "https://www.binicilik.org.tr",
  // ---- Ders sayaci bildirimi esigi (kalan ders sayisi) ----
  packageLowThreshold: 2,
};

// ---- Feedback System ----

export const FEEDBACK_TYPE_LABELS: Record<import("../types").FeedbackType, string> = {
  suggestion: "Oneri",
  complaint: "Sikayet",
  request: "Talep",
};

export const FEEDBACK_TYPES: import("../types").FeedbackType[] = [
  "suggestion", "complaint", "request",
];

export const FEEDBACK_STATUS_LABELS: Record<import("../types").FeedbackStatus, string> = {
  OPEN: "Acik",
  IN_PROGRESS: "Inceleniyor",
  RESOLVED: "Cozuldu",
  CLOSED: "Kapatildi",
};

export const FEEDBACK_STATUSES: import("../types").FeedbackStatus[] = [
  "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED",
];

// ---- Trainer Feedback ----

export const TRAINER_FEEDBACK_CRITERIA_LABELS: Record<string, string> = {
  rating: "Genel Puan",
  communication: "Iletisim",
  punctuality: "Dakiklik",
  teaching: "Ogretme Becerisi",
};

// ---- Slot Reservation ----

export const SLOT_RESERVATION_STATUS_LABELS: Record<import("../types").SlotReservationStatus, string> = {
  PENDING: "Onay Bekliyor",
  APPROVED: "Onaylandi",
  REJECTED: "Reddedildi",
  CANCELLED: "Iptal",
};

// ---- Wizard Start Mode ----

export const WIZARD_START_MODE_LABELS: Record<import("../types").WizardStartMode, string> = {
  DATE_FIRST: "Tarih ile Basla",
  HORSE_FIRST: "At ile Basla",
  TRAINER_FIRST: "Antrenor ile Basla",
};

// ---- Lesson Category (ders kategorisi fiyatlandirma) ----

export const LESSON_CATEGORY_LABELS: Record<LessonCategory, string> = {
  FLAT_RIDE: "Duz Binis",
  BASIC_TRAINING: "Temel Egitim",
  SHOW_JUMPING: "Engel Atlama",
};

export const LESSON_CATEGORIES: LessonCategory[] = [
  "FLAT_RIDE",
  "BASIC_TRAINING",
  "SHOW_JUMPING",
];

// ---- Age Groups (yas gruplari) ----

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  AGE_6_10: "Cocuk (6-10 yas)",
  AGE_10_16: "Genc (10-16 yas)",
  AGE_16_PLUS: "Yetiskin (16 yas ustu)",
};

export const AGE_GROUPS: AgeGroup[] = ["AGE_6_10", "AGE_10_16", "AGE_16_PLUS"];

// ---- Horse Activity (gunluk cikis / lonj) ----

export const HORSE_ACTIVITY_TYPE_LABELS: Record<HorseActivityType, string> = {
  RIDE: "Binis",
  LUNGE: "Lonj",
  TURNOUT: "Padok Cikisi",
  WALKER: "Yuruyus Bandi",
};

export const HORSE_ACTIVITY_TYPES: HorseActivityType[] = [
  "RIDE",
  "LUNGE",
  "TURNOUT",
  "WALKER",
];

// ---- Guest Ride (misafir gezinti) ----

export const GUEST_RIDE_STATUS_LABELS: Record<GuestRideStatus, string> = {
  WAITING: "Sirada",
  CALLED: "Cagrildi",
  IN_PROGRESS: "Biniste",
  COMPLETED: "Tamamlandi",
  CANCELLED: "Iptal",
};

export const GUEST_RIDE_STATUSES: GuestRideStatus[] = [
  "WAITING",
  "CALLED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

// ---- Boarder Resource (pansiyoner kaynaklari) ----

export const BOARDER_RESOURCE_TYPE_LABELS: Record<BoarderResourceType, string> = {
  note: "Calisma Notu",
  video: "Video",
  guide: "Kilavuz",
};

export const BOARDER_RESOURCE_TYPES: BoarderResourceType[] = ["note", "video", "guide"];

// ---- Member Document (uye belgeleri) ----

export const MEMBER_DOCUMENT_TYPE_LABELS: Record<MemberDocumentType, string> = {
  health_report: "Saglik Raporu",
  effort_report: "Efor Raporu",
  consent: "Muvafakatname",
  license: "Lisans",
  other: "Diger",
};

export const MEMBER_DOCUMENT_TYPES: MemberDocumentType[] = [
  "health_report",
  "effort_report",
  "consent",
  "license",
  "other",
];

// ---- Permission Modules (modul bazli yetkilendirme) ----

export const PERMISSION_MODULE_LABELS: Record<PermissionModule, string> = {
  appointments: "Randevular",
  horses: "Atlar",
  users: "Kullanicilar",
  payments: "Odemeler",
  packages: "Ders Paketleri",
  memberships: "Uyelikler",
  stock: "Stok",
  equipment: "Ekipman",
  competitions: "Yarismalar",
  announcements: "Duyurular",
  reports: "Raporlar",
  guestRides: "Misafir Gezinti",
  boarderResources: "Pansiyoner Kaynaklari",
};

export const PERMISSION_MODULES: PermissionModule[] = [
  "appointments",
  "horses",
  "users",
  "payments",
  "packages",
  "memberships",
  "stock",
  "equipment",
  "competitions",
  "announcements",
  "reports",
  "guestRides",
  "boarderResources",
];

/** Kullanicinin bir modul icin yetkisi var mi? permissions tanimsizsa TRUE (rol yetkisi gecerli) */
export function hasModulePermission(
  permissions: Partial<Record<PermissionModule, boolean>> | undefined,
  module: PermissionModule
): boolean {
  if (!permissions) return true;
  return permissions[module] !== false;
}

// ---- Arena Level Mix Policy ----

export const ARENA_LEVEL_MIX_POLICY_LABELS: Record<ArenaLevelMixPolicy, string> = {
  ALLOW: "Serbest",
  WARN: "Uyari Ver",
  BLOCK: "Engelle",
};

export const ARENA_LEVEL_MIX_POLICIES: ArenaLevelMixPolicy[] = ["ALLOW", "WARN", "BLOCK"];
