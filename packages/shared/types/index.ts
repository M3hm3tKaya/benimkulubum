// ============================================================================
// BenimKulubum - Shared TypeScript Types
// Horse Club Management System
// ============================================================================

// ---- Enums / Union Types ----

export type UserRole = "ADMIN" | "TRAINER" | "GROOM" | "MEMBER";

export type RiderLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export type HorseGender = "stallion" | "mare" | "gelding";

export type ArenaType = "indoor" | "outdoor" | "mini" | "round_pen";

export type AppointmentType =
  | "LESSON"
  | "OWNER_RIDE"
  | "FREE_RIDE"
  | "TRAINING"
  | "COMPETITION_PREP"
  | "TRAIL_RIDE"
  | "GROUP_RIDE";

/** Ders kategorisi - fiyatlandirma icin (duz binis / temel egitim / engel atlama) */
export type LessonCategory = "FLAT_RIDE" | "BASIC_TRAINING" | "SHOW_JUMPING";

/** Yas grubu - kayit kapsami ve randevu kurallari icin */
export type AgeGroup = "AGE_6_10" | "AGE_10_16" | "AGE_16_PLUS";

/** At gunluk aktivite turu (cikis/lonj takibi) */
export type HorseActivityType = "RIDE" | "LUNGE" | "TURNOUT" | "WALKER";

/** Misafir gezinti talebi durumu */
export type GuestRideStatus =
  | "WAITING"
  | "CALLED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED";

/** Pansiyoner kaynak turu (calisma programi notu / video / kilavuz) */
export type BoarderResourceType = "note" | "video" | "guide";

/** Uye belgesi turu (saglik raporu / efor raporu / muvafakatname / lisans) */
export type MemberDocumentType =
  | "health_report"
  | "effort_report"
  | "consent"
  | "license"
  | "other";

/** Modul bazli yetkilendirme anahtarlari */
export type PermissionModule =
  | "appointments"
  | "horses"
  | "users"
  | "payments"
  | "packages"
  | "memberships"
  | "stock"
  | "equipment"
  | "competitions"
  | "announcements"
  | "reports"
  | "guestRides"
  | "boarderResources";

/** Ayni manejde seviye karisimi politikasi */
export type ArenaLevelMixPolicy = "ALLOW" | "WARN" | "BLOCK";

export type AppointmentStatus =
  | "PENDING_OWNER_APPROVAL"
  | "PENDING"
  | "CONFIRMED"
  | "CANCELLED"
  | "COMPLETED"
  | "NO_SHOW";

export type HealthRecordType =
  | "vaccination"
  | "vet_visit"
  | "farrier"
  | "dental"
  | "injury"
  | "parasite";

export type ObservationAppetite = "good" | "reduced" | "none";

export type ObservationDroppings = "normal" | "soft" | "hard" | "diarrhea";

export type ObservationBehavior = "calm" | "restless" | "lethargic" | "aggressive";

export type ObservationFlag = "NORMAL" | "ATTENTION" | "URGENT";

export type TaskType =
  | "GROOMING"
  | "FEEDING"
  | "TACK_UP"
  | "COOL_DOWN"
  | "MEDICATION"
  | "CLEANING"
  | "EQUIPMENT_CHECK";

export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";

export type EquipmentType =
  | "saddle"
  | "bridle"
  | "martingale"
  | "boots"
  | "blanket"
  | "other";

export type EquipmentStatus = "ACTIVE" | "MAINTENANCE" | "RETIRED";

export type StockCategory =
  | "feed_hay"
  | "feed_grain"
  | "supplement"
  | "medicine"
  | "grooming"
  | "other";

export type StockUnit = "kg" | "litre" | "piece";

export type PaymentStatus =
  | "PENDING"
  | "PAID"
  | "PARTIAL"
  | "OVERDUE"
  | "CANCELLED";

export type PaymentCategory =
  | "lesson"
  | "boarding"
  | "membership"
  | "veterinary"
  | "farrier"
  | "guest_ride"
  | "penalty"
  | "rental"
  | "subscription"
  | "other";

export type DocumentType = "passport" | "visa" | "health_cert" | "insurance";

export type CompetitionType = "showjumping" | "dressage" | "endurance" | "eventing";

export type AnnouncementPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export type NotificationType =
  | "appointment"
  | "payment"
  | "health"
  | "stock"
  | "task"
  | "announcement"
  | "package"
  | "queue";

export type MembershipPeriod = "monthly" | "yearly";

export type LevelCompatibility = "COMPATIBLE" | "CONDITIONAL" | "INCOMPATIBLE";

// ---- Interfaces ----

/** Base fields shared across all Firestore documents */
export interface BaseEntity {
  id: string;
  createdAt: Date;
  updatedAt?: Date;
}

/** User account - maps to `users` collection */
export interface User extends BaseEntity {
  uid: string;
  email: string;
  displayName: string;
  firstName?: string;
  lastName?: string;
  photoURL?: string;
  phone?: string;
  role: UserRole;
  clubId: string;
  riderLevel?: RiderLevel;
  assignedTrainerId?: string;
  dateOfBirth?: Date;
  emergencyContact?: {
    name: string;
    phone: string;
    relation: string;
  };
  /** Muhatap (veli/refakatci) bilgisi - ozellikle 18 yas alti uyeler icin */
  guardian?: {
    name: string;
    phone: string;
    relation: string;
  };
  /** Derse kimle geldigi / nasil geldigi hakkinda not */
  attendanceNote?: string;
  /** Modul bazli yetki haritasi; tanimsizsa rolun tum yetkileri gecerli */
  permissions?: Partial<Record<PermissionModule, boolean>>;
  /** Tercih edilen atlar - musait olunca bildirim icin */
  preferredHorseIds?: string[];
  isActive: boolean;
  fcmTokens?: string[];
  lastLoginAt?: Date;
}

/** Club - maps to `clubs` collection */
export interface Club extends BaseEntity {
  name: string;
  slug: string;
  ownerId: string;
  logoURL?: string;
  address?: string;
  city?: string;
  phone?: string;
  email?: string;
  website?: string;
  description?: string;
  settings: ClubSettings;
  isActive: boolean;
}

export interface ClubSettings {
  defaultLessonDurationMinutes: number;
  maxRidersPerLesson: number;
  bookingLeadTimeHours: number;
  cancellationDeadlineHours: number;
  workingHours: {
    start: string; // "08:00"
    end: string;   // "20:00"
  };
  workingDays: number[]; // 0=Sunday, 1=Monday, ...
  currency: string;
  timezone: string;
}

/** Horse - maps to `clubs/{clubId}/horses` collection */
export interface Horse extends BaseEntity {
  clubId: string;
  name: string;
  breed?: string;
  color?: string;
  gender: HorseGender;
  age?: number;
  dateOfBirth?: Date;
  registrationNumber?: string;
  microchipNumber?: string;
  chipNumber?: string;
  photoURL?: string;
  photoUrls?: string[];
  ownerId?: string;
  level: RiderLevel;
  maxDailyWorkMinutes: number;
  maxDailyLessons: number;
  isActive: boolean;
  isClubOwned?: boolean;
  isBoarder?: boolean;
  paddockId?: string;
  bodyCondScore?: number;
  notes?: string;
  weight?: number;
  height?: number; // in cm (withers)
  feedingPlanId?: string;
  specialNeeds?: string[];
  /** Kiralanma profili */
  isAvailableForRental?: boolean;
  rentalPricePerHour?: number;
  rentalNotes?: string;
}

/** Arena / Riding area - maps to `clubs/{clubId}/arenas` collection */
export interface Arena extends BaseEntity {
  clubId: string;
  name: string;
  type: ArenaType;
  capacity: number;
  surface?: string;
  dimensions?: string;
  hasLighting: boolean;
  hasMirrors: boolean;
  isActive: boolean;
  notes?: string;
  /** Manej kiralama */
  isAvailableForRental?: boolean;
  rentalPricePerHour?: number;
}

/** Arena Schedule Override - date-specific schedule changes */
export interface ArenaScheduleOverride extends BaseEntity {
  clubId: string;
  arenaId: string;
  date: string; // "2026-04-15" format
  isClosed: boolean;
  customHours?: { start: string; end: string };
  reason?: string;
  createdBy: string;
}

/** Appointment (lesson, ride, training) - maps to `clubs/{clubId}/appointments` */
export interface Appointment extends BaseEntity {
  clubId: string;
  type: AppointmentType;
  status: AppointmentStatus;
  title?: string;
  date: Date;
  startTime: string; // "14:00"
  endTime: string;   // "15:00"
  durationMinutes: number;
  arenaId: string;
  horseId: string;
  riderId: string;
  trainerId?: string;
  packageId?: string;
  lessonNumber?: number; // e.g., 3 of 8
  totalLessons?: number;
  notes?: string;
  subType?: AppointmentType;
  /** Ders kategorisi (fiyatlandirma icin) - type LESSON iken kullanilir */
  lessonCategory?: LessonCategory;
  /** Kategori fiyatlandirmasindan hesaplanan ucret (TL) */
  price?: number;
  /** Antrenore ozel talimat - OGRENCI GOREMEZ (sadece ADMIN/TRAINER arayuzunde gosterilir) */
  trainerInstruction?: string;
  cancelReason?: string;
  cancelledBy?: string;
  cancelledAt?: Date;
  completedAt?: Date;
  ownerApprovalStatus?: "PENDING" | "APPROVED" | "REJECTED";
  ownerApprovedBy?: string;
  ownerApprovedAt?: Date;
  ownerRejectionReason?: string;
  feedback?: {
    rating: number;
    comment?: string;
  };
}

/** Lesson Package - maps to `clubs/{clubId}/lessonPackages` */
export interface LessonPackage extends BaseEntity {
  clubId: string;
  memberId: string;
  trainerId?: string;
  totalLessons: number;
  usedLessons: number;
  remainingLessons: number;
  pricePerLesson: number;
  totalPrice: number;
  startDate: Date;
  expiryDate?: Date;
  isActive: boolean;
  notes?: string;
}

/** Health Record - maps to `clubs/{clubId}/horses/{horseId}/healthRecords` */
export interface HealthRecord extends BaseEntity {
  clubId: string;
  horseId: string;
  type: HealthRecordType;
  date: Date;
  title: string;
  description?: string;
  veterinarian?: string;
  clinic?: string;
  cost?: number;
  nextDueDate?: Date;
  medications?: string[];
  attachments?: string[]; // file URLs
  recordedBy: string;
}

/** Feeding Plan - maps to `clubs/{clubId}/feedingPlans` */
export interface FeedingPlan extends BaseEntity {
  clubId: string;
  horseId: string;
  meals?: FeedingMeal[];
  /** Alternative format used in seed data */
  rations?: FeedingRation[];
  dailyTotalKg?: number;
  dailyCost?: number;
  supplements?: FeedingSupplement[];
  specialInstructions?: string;
  isActive?: boolean;
  createdBy?: string;
  createdById?: string;
  notes?: string;
}

export interface FeedingRation {
  feedType: string;
  brand?: string;
  amountKg: number;
  time: string;
  notes?: string;
}

export interface FeedingMeal {
  time: string; // "07:00"
  label: string; // e.g., "Sabah" (Morning)
  items: FeedingItem[];
}

export interface FeedingItem {
  name: string;
  amount: number;
  unit: StockUnit;
}

export interface FeedingSupplement {
  name: string;
  amount: number;
  unit: StockUnit;
  frequency: string; // e.g., "daily", "twice_weekly"
}

/** Feeding Log - maps to `clubs/{clubId}/feedingLogs` */
export interface FeedingLog extends BaseEntity {
  clubId: string;
  horseId: string;
  date: Date;
  mealLabel: string;
  items: FeedingItem[];
  notes?: string;
  completedBy: string;
  completedAt: Date;
}

/** Daily Observation - maps to `clubs/{clubId}/observations` */
export interface Observation extends BaseEntity {
  clubId: string;
  horseId: string;
  date: Date;
  appetite: ObservationAppetite;
  droppings: ObservationDroppings;
  behavior: ObservationBehavior;
  flag: ObservationFlag;
  temperature?: number;
  weight?: number;
  notes?: string;
  photos?: string[];
  observedBy: string;
}

/** Task (grooming, feeding, etc.) - maps to `clubs/{clubId}/tasks` */
export interface ClubTask extends BaseEntity {
  clubId: string;
  type: TaskType;
  status: TaskStatus;
  title: string;
  description?: string;
  horseId?: string;
  appointmentId?: string;
  assignedTo?: string;
  dueDate: Date;
  dueTime?: string;
  completedAt?: Date;
  completedBy?: string;
  priority: number; // 1=low, 2=medium, 3=high
  notes?: string;
}

/** Horse Document (passport, etc.) - maps to `clubs/{clubId}/horses/{horseId}/documents` */
export interface HorseDocument extends BaseEntity {
  clubId: string;
  horseId: string;
  type: DocumentType;
  title: string;
  documentNumber?: string;
  issueDate?: Date;
  expiryDate?: Date;
  fileURL?: string;
  fileName?: string;
  notes?: string;
  uploadedBy: string;
}

/** Equipment - maps to `clubs/{clubId}/equipment` */
export interface Equipment extends BaseEntity {
  clubId: string;
  name: string;
  type: EquipmentType;
  status: EquipmentStatus;
  brand?: string;
  serialNumber?: string;
  purchaseDate?: Date;
  purchasePrice?: number;
  assignedHorseId?: string;
  condition?: string;
  lastMaintenanceDate?: Date;
  nextMaintenanceDate?: Date;
  notes?: string;
  photoURL?: string;
  warrantyEndDate?: Date;
  warrantyProvider?: string;
  documents?: EquipmentDocument[];
}

export interface EquipmentDocument {
  id: string;
  title: string;
  fileURL: string;
  uploadedAt: Date;
  type: EquipmentDocumentType;
}

export type EquipmentDocumentType = "warranty" | "invoice" | "manual" | "other";

/** Equipment Assignment log - maps to `clubs/{clubId}/equipmentAssignments` */
export interface EquipmentAssignment extends BaseEntity {
  clubId: string;
  equipmentId: string;
  horseId: string;
  assignedDate: Date;
  returnedDate?: Date;
  assignedBy: string;
  notes?: string;
}

/** Dynamic Stock Category - maps to `clubs/{clubId}/stockCategories` */
export interface StockCategoryDynamic extends BaseEntity {
  clubId: string;
  name: string;
  slug: string;
  parentSlug?: string;
  sortOrder: number;
  isSystem: boolean;
}

export type StockOwnership = "CLUB" | "OWNER" | "POOL" | "CONSIGNMENT";

/** Stock Item - maps to `clubs/{clubId}/stockItems` */
export interface StockItem extends BaseEntity {
  clubId: string;
  name: string;
  category: string;
  unit: StockUnit;
  currentQuantity: number;
  /** Alias used in some seed data */
  currentQty?: number;
  minimumQuantity: number;
  /** Alias used in some seed data */
  minQty?: number;
  location?: string;
  supplier?: string;
  /** Alias used in some seed data */
  supplierName?: string;
  unitPrice?: number;
  isLowStock: boolean;
  lastRestockedAt?: Date;
  notes?: string;
  ownership?: StockOwnership;
  ownerId?: string;          // for OWNER type - which horse owner
  vendorName?: string;       // for CONSIGNMENT type
  vendorContact?: string;    // for CONSIGNMENT type
  assignedHorseId?: string;  // default horse this item is for
  expiryDate?: Date;         // expiry tracking
}

export type StockMovementType =
  | "in"
  | "out"
  | "adjustment"
  | "spoiled"
  | "expired"
  | "waste"
  | "ratio_problem"
  | "disposal";

/** Stock Movement (in/out) - maps to `clubs/{clubId}/stockMovements` */
export interface StockMovement extends BaseEntity {
  clubId: string;
  stockItemId: string;
  type: StockMovementType;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason?: string;
  performedBy: string;
  date: Date;
  targetHorseId?: string;    // which horse consumed this
  targetHorseName?: string;  // denormalized
}

/** Payment - maps to `clubs/{clubId}/payments` */
export interface Payment extends BaseEntity {
  clubId: string;
  memberId: string;
  amount: number;
  status: PaymentStatus;
  category: PaymentCategory;
  description?: string;
  dueDate: Date;
  paidDate?: Date;
  paidAmount?: number;
  invoiceId?: string;
  packageId?: string;
  paymentMethod?: string;
  transactionRef?: string;
  notes?: string;
}

/** Boarding Invoice - maps to `clubs/{clubId}/boardingInvoices` */
export interface BoardingInvoice extends BaseEntity {
  clubId: string;
  horseId: string;
  ownerId: string;
  month: number; // 1-12
  year: number;
  items: BoardingInvoiceItem[];
  subtotal: number;
  tax?: number;
  total: number;
  status: PaymentStatus;
  dueDate: Date;
  paidDate?: Date;
  notes?: string;
}

export interface BoardingInvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

/** Trainer Note - maps to `clubs/{clubId}/trainerNotes` */
export interface TrainerNote extends BaseEntity {
  clubId: string;
  trainerId: string;
  horseId?: string;
  riderId?: string;
  appointmentId?: string;
  date: Date;
  content?: string;
  notes?: string;
  performance?: number;
  levelUpRecommend?: boolean;
  isPrivate?: boolean;
}

/** Trainer Feedback from riders - maps to `clubs/{clubId}/trainerFeedbacks` */
export interface TrainerFeedback extends BaseEntity {
  clubId: string;
  trainerId: string;
  riderId: string;
  appointmentId: string;
  date: Date;
  rating: number; // 1-5 overall
  communication: number; // 1-5
  punctuality: number; // 1-5
  teaching: number; // 1-5
  comment?: string;
  isAnonymous: boolean;
}

/** Competition - maps to `clubs/{clubId}/competitions` */
export interface Competition extends BaseEntity {
  clubId: string;
  name: string;
  type: CompetitionType;
  location: string;
  startDate: Date;
  endDate?: Date;
  organizer?: string;
  description?: string;
  registrationDeadline?: Date;
  entryFee?: number;
  isActive: boolean;
}

/** Competition Entry - maps to `clubs/{clubId}/competitions/{compId}/entries` */
export interface CompetitionEntry extends BaseEntity {
  clubId: string;
  competitionId: string;
  riderId: string;
  horseId: string;
  category?: string;
  startNumber?: number;
  result?: string;
  ranking?: number;
  score?: number;
  penalties?: number;
  notes?: string;
  isWithdrawn: boolean;
}

/** Membership Type - maps to `clubs/{clubId}/membershipTypes` */
export interface MembershipType extends BaseEntity {
  clubId: string;
  name: string;
  description?: string;
  period: MembershipPeriod;
  price: number;
  lessonsIncluded?: number;
  benefits?: string[];
  isActive: boolean;
  sortOrder: number;
}

/** Membership Subscription - maps to `clubs/{clubId}/membershipSubs` */
export interface MembershipSub extends BaseEntity {
  clubId: string;
  memberId: string;
  membershipTypeId: string;
  startDate: Date;
  endDate: Date;
  isAutoRenew: boolean;
  isActive: boolean;
  paymentId?: string;
}

/** Announcement - maps to `clubs/{clubId}/announcements` */
export interface Announcement extends BaseEntity {
  clubId: string;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  authorId: string;
  targetRoles?: UserRole[];
  isPublished: boolean;
  publishedAt?: Date;
  expiresAt?: Date;
  attachments?: string[];
}

/** Notification - maps to `clubs/{clubId}/notifications` */
export interface Notification extends BaseEntity {
  clubId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, string>;
  isRead: boolean;
  readAt?: Date;
  link?: string;
}

/** Training Plan - maps to `clubs/{clubId}/trainingPlans` */
export interface TrainingPlan extends BaseEntity {
  clubId?: string;
  trainerId: string;
  riderId: string;
  weekStart: string;
  days: Record<string, TrainingDayPlan>;
}

export interface TrainingDayPlan {
  active: boolean;
  activityType?: string;
  duration?: number;
  horse?: string;
  focusNotes?: string;
}

/** Payment alias: userId -> memberId (seed data compatibility) */
export interface PaymentCompat extends Payment {
  userId?: string;
}

// ---- Feedback System ----

export type FeedbackType = "suggestion" | "complaint" | "request";
export type FeedbackStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";

/** User Feedback - maps to `clubs/{clubId}/feedbacks` */
export interface Feedback extends BaseEntity {
  clubId: string;
  userId: string;
  type: FeedbackType;
  subject: string;
  content: string;
  status: FeedbackStatus;
  priority: "LOW" | "NORMAL" | "HIGH";
  adminResponse?: string;
  respondedBy?: string;
  respondedAt?: Date;
  isAnonymous: boolean;
}

// ---- Slot Reservation ----

export type SlotReservationStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

/** Slot Reservation - maps to `clubs/{clubId}/slotReservations` */
export interface SlotReservation extends BaseEntity {
  clubId: string;
  ownerId: string;
  ownerName: string;
  horseId: string;
  horseName: string;
  arenaId: string;
  arenaName: string;
  date: string; // "2026-04-15"
  startTime: string; // "09:00"
  endTime: string; // "10:00"
  companionCount: number; // 0 = private, N = N more people
  status: SlotReservationStatus;
  rejectionReason?: string;
  approvedBy?: string;
  approvedAt?: Date;
  /** Tekrarlayan (aylik) rezervasyon grubu - ayni gruptaki haftalik kayitlar ayni id'yi tasir */
  recurrenceGroupId?: string;
  /** Manej kiralama olarak isaretlenmis rezervasyon */
  isRental?: boolean;
}

export type WizardStartMode = "DATE_FIRST" | "HORSE_FIRST" | "TRAINER_FIRST";

// ---- Member Documents (saglik raporu / efor raporu / muvafakatname) ----

/** Uye belgesi - maps to `clubs/{clubId}/memberDocuments` */
export interface MemberDocument extends BaseEntity {
  clubId: string;
  userId: string;
  userName?: string;
  type: MemberDocumentType;
  title: string;
  description?: string;
  issueDate?: Date;
  expiryDate?: Date;
  fileURL?: string;
  fileName?: string;
  notes?: string;
  uploadedBy: string;
}

// ---- Horse Activity Log (gunluk cikis / lonj takibi) ----

/** At gunluk aktivite kaydi - maps to `clubs/{clubId}/horseActivityLogs` */
export interface HorseActivityLog extends BaseEntity {
  clubId: string;
  horseId: string;
  horseName?: string;
  date: string; // "2026-07-02" formatinda gun anahtari
  activityType: HorseActivityType;
  durationMinutes?: number;
  notes?: string;
  recordedBy: string;
  recordedByName?: string;
}

// ---- Guest Ride (misafir ucretli gezinti + sira) ----

/** Misafir gezinti talebi - maps to `clubs/{clubId}/guestRides` */
export interface GuestRide extends BaseEntity {
  clubId: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  date: string; // "2026-07-02" gun anahtari
  queueNumber: number;
  status: GuestRideStatus;
  amount: number;
  isPaid: boolean;
  paymentId?: string;
  notes?: string;
  createdBy: string;
  calledAt?: Date;
  startedAt?: Date;
  completedAt?: Date;
}

// ---- Package Template (ders paket tarzlari) ----

/** Ders paketi sablonu - maps to `clubs/{clubId}/packageTemplates` */
export interface PackageTemplate extends BaseEntity {
  clubId: string;
  name: string;
  description?: string;
  totalLessons: number;
  price: number;
  lessonCategory?: LessonCategory;
  validityDays?: number;
  isActive: boolean;
  sortOrder?: number;
}

// ---- Boarder Resource (pansiyoner calisma programi / video / kilavuz) ----

/** Pansiyoner kaynagi - maps to `clubs/{clubId}/boarderResources` */
export interface BoarderResource extends BaseEntity {
  clubId: string;
  title: string;
  type: BoarderResourceType;
  description?: string;
  /** Video/kilavuz linki veya dosya URL'i */
  url?: string;
  /** Not turu icin metin icerigi */
  content?: string;
  /** Belirli bir at icin (bos = tum pansiyonerler) */
  horseId?: string;
  horseName?: string;
  createdBy: string;
}
