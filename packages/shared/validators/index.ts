// ============================================================================
// BenimKulubum - Zod Validation Schemas
// Horse Club Management System
// ============================================================================

import { z } from "zod";

// ---- Enum Schemas ----

export const userRoleSchema = z.enum(["ADMIN", "TRAINER", "GROOM", "MEMBER"]);
export const riderLevelSchema = z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"]);
export const horseGenderSchema = z.enum(["stallion", "mare", "gelding"]);
export const arenaTypeSchema = z.enum(["indoor", "outdoor", "mini", "round_pen"]);
export const appointmentTypeSchema = z.enum([
  "LESSON",
  "OWNER_RIDE",
  "FREE_RIDE",
  "TRAINING",
  "COMPETITION_PREP",
  "TRAIL_RIDE",
  "GROUP_RIDE",
]);
export const appointmentStatusSchema = z.enum([
  "PENDING_OWNER_APPROVAL",
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "COMPLETED",
  "NO_SHOW",
]);
export const lessonCategorySchema = z.enum([
  "FLAT_RIDE",
  "BASIC_TRAINING",
  "SHOW_JUMPING",
]);
export const ageGroupSchema = z.enum(["AGE_6_10", "AGE_10_16", "AGE_16_PLUS"]);
export const horseActivityTypeSchema = z.enum(["RIDE", "LUNGE", "TURNOUT", "WALKER"]);
export const guestRideStatusSchema = z.enum([
  "WAITING",
  "CALLED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
]);
export const boarderResourceTypeSchema = z.enum(["note", "video", "guide"]);
export const memberDocumentTypeSchema = z.enum([
  "health_report",
  "effort_report",
  "consent",
  "license",
  "other",
]);
export const arenaLevelMixPolicySchema = z.enum(["ALLOW", "WARN", "BLOCK"]);
export const slotReservationStatusSchema = z.enum([
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
]);
export const healthRecordTypeSchema = z.enum([
  "vaccination",
  "vet_visit",
  "farrier",
  "dental",
  "injury",
  "parasite",
]);
export const observationAppetiteSchema = z.enum(["good", "reduced", "none"]);
export const observationDroppingsSchema = z.enum(["normal", "soft", "hard", "diarrhea"]);
export const observationBehaviorSchema = z.enum([
  "calm",
  "restless",
  "lethargic",
  "aggressive",
]);
export const observationFlagSchema = z.enum(["NORMAL", "ATTENTION", "URGENT"]);
export const taskTypeSchema = z.enum([
  "GROOMING",
  "FEEDING",
  "TACK_UP",
  "COOL_DOWN",
  "MEDICATION",
  "CLEANING",
  "EQUIPMENT_CHECK",
]);
export const taskStatusSchema = z.enum([
  "PENDING",
  "IN_PROGRESS",
  "COMPLETED",
  "SKIPPED",
]);
export const equipmentTypeSchema = z.enum([
  "saddle",
  "bridle",
  "martingale",
  "boots",
  "blanket",
  "other",
]);
export const equipmentStatusSchema = z.enum(["ACTIVE", "MAINTENANCE", "RETIRED"]);
export const stockCategorySchema = z.enum([
  "feed_hay",
  "feed_grain",
  "supplement",
  "medicine",
  "grooming",
  "other",
]);
export const stockUnitSchema = z.enum(["kg", "litre", "piece"]);
export const paymentStatusSchema = z.enum([
  "PENDING",
  "PAID",
  "PARTIAL",
  "OVERDUE",
  "CANCELLED",
]);
export const paymentCategorySchema = z.enum([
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
]);
export const documentTypeSchema = z.enum([
  "passport",
  "visa",
  "health_cert",
  "insurance",
]);
export const competitionTypeSchema = z.enum([
  "showjumping",
  "dressage",
  "endurance",
  "eventing",
]);
export const announcementPrioritySchema = z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]);
export const notificationTypeSchema = z.enum([
  "appointment",
  "payment",
  "health",
  "stock",
  "task",
  "announcement",
  "package",
  "queue",
]);
export const membershipPeriodSchema = z.enum(["monthly", "yearly"]);

// ---- Helper Schemas ----

const timeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Gecerli bir saat giriniz (HH:MM)");

const phoneSchema = z
  .string()
  .regex(
    /^(\+90|0)?[1-9]\d{9}$/,
    "Gecerli bir Turkiye telefon numarasi giriniz"
  );

const emailSchema = z.string().email("Gecerli bir e-posta adresi giriniz");

// ---- Entity Schemas ----

/** Emergency Contact sub-schema */
export const emergencyContactSchema = z.object({
  name: z.string().min(2, "Isim en az 2 karakter olmalidir"),
  phone: phoneSchema,
  relation: z.string().min(1, "Yakinlik derecesi gereklidir"),
});

/** User creation/update schema */
export const userSchema = z.object({
  email: emailSchema,
  displayName: z
    .string()
    .min(2, "Isim en az 2 karakter olmalidir")
    .max(100, "Isim en fazla 100 karakter olabilir"),
  phone: phoneSchema.optional(),
  role: userRoleSchema,
  clubId: z.string().min(1, "Kulup ID gereklidir"),
  riderLevel: riderLevelSchema.optional(),
  dateOfBirth: z.coerce.date().optional(),
  emergencyContact: emergencyContactSchema.optional(),
  isActive: z.boolean().default(true),
});

/** Club creation/update schema */
export const clubSchema = z.object({
  name: z
    .string()
    .min(2, "Kulup adi en az 2 karakter olmalidir")
    .max(200, "Kulup adi en fazla 200 karakter olabilir"),
  slug: z
    .string()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug sadece kucuk harf, rakam ve tire icerebilir"),
  address: z.string().optional(),
  city: z.string().optional(),
  phone: phoneSchema.optional(),
  email: emailSchema.optional(),
  website: z.string().url("Gecerli bir URL giriniz").optional(),
  description: z.string().max(1000).optional(),
  isActive: z.boolean().default(true),
});

/** Club Settings schema */
export const clubSettingsSchema = z.object({
  defaultLessonDurationMinutes: z.number().int().min(15).max(180).default(60),
  maxRidersPerLesson: z.number().int().min(1).max(20).default(6),
  bookingLeadTimeHours: z.number().int().min(0).max(168).default(2),
  cancellationDeadlineHours: z.number().int().min(0).max(168).default(24),
  workingHours: z.object({
    start: timeStringSchema,
    end: timeStringSchema,
  }),
  workingDays: z.array(z.number().int().min(0).max(6)),
  currency: z.string().default("TRY"),
  timezone: z.string().default("Europe/Istanbul"),
});

/** Horse creation/update schema */
export const horseSchema = z.object({
  name: z
    .string()
    .min(1, "At adi gereklidir")
    .max(100, "At adi en fazla 100 karakter olabilir"),
  breed: z.string().max(100).optional(),
  color: z.string().max(50).optional(),
  gender: horseGenderSchema,
  dateOfBirth: z.coerce.date().optional(),
  registrationNumber: z.string().max(50).optional(),
  microchipNumber: z.string().max(50).optional(),
  ownerId: z.string().optional(),
  level: riderLevelSchema,
  maxDailyWorkMinutes: z.number().int().min(0).max(480).default(120),
  maxDailyLessons: z.number().int().min(0).max(10).default(3),
  isActive: z.boolean().default(true),
  notes: z.string().max(2000).optional(),
  weight: z.number().min(0).max(2000).optional(),
  height: z.number().min(0).max(250).optional(),
  specialNeeds: z.array(z.string()).optional(),
});

/** Arena creation/update schema */
export const arenaSchema = z.object({
  name: z
    .string()
    .min(1, "Manej adi gereklidir")
    .max(100, "Manej adi en fazla 100 karakter olabilir"),
  type: arenaTypeSchema,
  capacity: z.number().int().min(1, "Kapasite en az 1 olmalidir").max(50),
  surface: z.string().max(100).optional(),
  dimensions: z.string().max(50).optional(),
  hasLighting: z.boolean().default(false),
  hasMirrors: z.boolean().default(false),
  isActive: z.boolean().default(true),
  notes: z.string().max(1000).optional(),
});

/** Appointment creation/update schema */
export const appointmentSchema = z.object({
  type: appointmentTypeSchema,
  status: appointmentStatusSchema.default("PENDING"),
  title: z.string().max(200).optional(),
  date: z.coerce.date(),
  startTime: timeStringSchema,
  endTime: timeStringSchema,
  durationMinutes: z.number().int().min(15).max(300),
  arenaId: z.string().min(1, "Manej secimi gereklidir"),
  arenaName: z.string().optional(),
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().optional(),
  riderId: z.string().min(1, "Binici secimi gereklidir"),
  riderName: z.string().optional(),
  trainerId: z.string().optional(),
  trainerName: z.string().optional(),
  packageId: z.string().optional(),
  lessonNumber: z.number().int().min(1).optional(),
  totalLessons: z.number().int().min(1).optional(),
  notes: z.string().max(1000).optional(),
  subType: appointmentTypeSchema.optional(),
  lessonCategory: lessonCategorySchema.optional(),
  price: z.number().min(0).optional(),
  trainerInstruction: z.string().max(1000).optional(),
});

/** Lesson Package schema */
export const lessonPackageSchema = z.object({
  memberId: z.string().min(1, "Uye secimi gereklidir"),
  memberName: z.string().min(1),
  trainerId: z.string().optional(),
  trainerName: z.string().optional(),
  totalLessons: z.number().int().min(1, "Ders sayisi en az 1 olmalidir").max(100),
  usedLessons: z.number().int().min(0).default(0),
  pricePerLesson: z.number().min(0, "Fiyat negatif olamaz"),
  totalPrice: z.number().min(0),
  startDate: z.coerce.date(),
  expiryDate: z.coerce.date().optional(),
  isActive: z.boolean().default(true),
  notes: z.string().max(1000).optional(),
});

/** Health Record schema */
export const healthRecordSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().optional(),
  type: healthRecordTypeSchema,
  date: z.coerce.date(),
  title: z
    .string()
    .min(1, "Baslik gereklidir")
    .max(200, "Baslik en fazla 200 karakter olabilir"),
  description: z.string().max(2000).optional(),
  veterinarian: z.string().max(200).optional(),
  clinic: z.string().max(200).optional(),
  cost: z.number().min(0).optional(),
  nextDueDate: z.coerce.date().optional(),
  medications: z.array(z.string()).optional(),
  attachments: z.array(z.string().url()).optional(),
});

/** Feeding Item sub-schema */
export const feedingItemSchema = z.object({
  name: z.string().min(1, "Yem adi gereklidir"),
  amount: z.number().min(0, "Miktar negatif olamaz"),
  unit: stockUnitSchema,
});

/** Feeding Meal sub-schema */
export const feedingMealSchema = z.object({
  time: timeStringSchema,
  label: z.string().min(1, "Ogun adi gereklidir"),
  items: z.array(feedingItemSchema).min(1, "En az bir yem kalemi ekleyiniz"),
});

/** Feeding Supplement sub-schema */
export const feedingSupplementSchema = z.object({
  name: z.string().min(1, "Takviye adi gereklidir"),
  amount: z.number().min(0),
  unit: stockUnitSchema,
  frequency: z.string().min(1, "Sikligi belirtiniz"),
});

/** Feeding Plan schema */
export const feedingPlanSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().optional(),
  meals: z.array(feedingMealSchema).min(1, "En az bir ogun ekleyiniz"),
  supplements: z.array(feedingSupplementSchema).optional(),
  specialInstructions: z.string().max(2000).optional(),
});

/** Feeding Log schema */
export const feedingLogSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().optional(),
  date: z.coerce.date(),
  mealLabel: z.string().min(1),
  items: z.array(feedingItemSchema).min(1),
  notes: z.string().max(1000).optional(),
});

/** Observation schema */
export const observationSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().optional(),
  date: z.coerce.date(),
  appetite: observationAppetiteSchema,
  droppings: observationDroppingsSchema,
  behavior: observationBehaviorSchema,
  flag: observationFlagSchema.default("NORMAL"),
  temperature: z.number().min(30).max(45).optional(),
  weight: z.number().min(0).max(2000).optional(),
  notes: z.string().max(2000).optional(),
  photos: z.array(z.string().url()).optional(),
});

/** Task (ClubTask) schema */
export const clubTaskSchema = z.object({
  type: taskTypeSchema,
  status: taskStatusSchema.default("PENDING"),
  title: z
    .string()
    .min(1, "Gorev basligi gereklidir")
    .max(200, "Baslik en fazla 200 karakter olabilir"),
  description: z.string().max(2000).optional(),
  horseId: z.string().optional(),
  horseName: z.string().optional(),
  appointmentId: z.string().optional(),
  assignedTo: z.string().optional(),
  assignedToName: z.string().optional(),
  dueDate: z.coerce.date(),
  dueTime: timeStringSchema.optional(),
  priority: z.number().int().min(1).max(3).default(2),
  notes: z.string().max(1000).optional(),
});

/** Horse Document schema */
export const horseDocumentSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().optional(),
  type: documentTypeSchema,
  title: z
    .string()
    .min(1, "Belge basligi gereklidir")
    .max(200),
  documentNumber: z.string().max(100).optional(),
  issueDate: z.coerce.date().optional(),
  expiryDate: z.coerce.date().optional(),
  fileURL: z.string().url().optional(),
  fileName: z.string().max(200).optional(),
  notes: z.string().max(1000).optional(),
});

/** Equipment schema */
export const equipmentSchema = z.object({
  name: z
    .string()
    .min(1, "Ekipman adi gereklidir")
    .max(200),
  type: equipmentTypeSchema,
  status: equipmentStatusSchema.default("ACTIVE"),
  brand: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  purchaseDate: z.coerce.date().optional(),
  purchasePrice: z.number().min(0).optional(),
  assignedHorseId: z.string().optional(),
  assignedHorseName: z.string().optional(),
  condition: z.string().max(200).optional(),
  lastMaintenanceDate: z.coerce.date().optional(),
  nextMaintenanceDate: z.coerce.date().optional(),
  notes: z.string().max(1000).optional(),
});

/** Equipment Assignment schema */
export const equipmentAssignmentSchema = z.object({
  equipmentId: z.string().min(1, "Ekipman secimi gereklidir"),
  equipmentName: z.string().min(1),
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().min(1),
  assignedDate: z.coerce.date(),
  returnedDate: z.coerce.date().optional(),
  notes: z.string().max(1000).optional(),
});

/** Stock Item schema */
export const stockItemSchema = z.object({
  name: z
    .string()
    .min(1, "Stok adi gereklidir")
    .max(200),
  category: stockCategorySchema,
  unit: stockUnitSchema,
  currentQuantity: z.number().min(0, "Miktar negatif olamaz"),
  minimumQuantity: z.number().min(0, "Minimum miktar negatif olamaz"),
  location: z.string().max(200).optional(),
  supplier: z.string().max(200).optional(),
  unitPrice: z.number().min(0).optional(),
  notes: z.string().max(1000).optional(),
});

/** Stock Movement schema */
export const stockMovementSchema = z.object({
  stockItemId: z.string().min(1, "Stok kalemi secimi gereklidir"),
  stockItemName: z.string().min(1),
  type: z.enum([
    "in",
    "out",
    "adjustment",
    "spoiled",
    "expired",
    "waste",
    "ratio_problem",
    "disposal",
  ]),
  quantity: z.number().min(0, "Miktar negatif olamaz"),
  reason: z.string().max(500).optional(),
  date: z.coerce.date(),
});

/** Payment schema */
export const paymentSchema = z.object({
  memberId: z.string().min(1, "Uye secimi gereklidir"),
  memberName: z.string().min(1),
  amount: z.number().min(0, "Tutar negatif olamaz"),
  status: paymentStatusSchema.default("PENDING"),
  category: paymentCategorySchema,
  description: z.string().max(500).optional(),
  dueDate: z.coerce.date(),
  paidDate: z.coerce.date().optional(),
  paidAmount: z.number().min(0).optional(),
  invoiceId: z.string().optional(),
  packageId: z.string().optional(),
  paymentMethod: z.string().max(100).optional(),
  transactionRef: z.string().max(200).optional(),
  notes: z.string().max(1000).optional(),
});

/** Boarding Invoice Item sub-schema */
export const boardingInvoiceItemSchema = z.object({
  description: z.string().min(1, "Kalem aciklamasi gereklidir"),
  quantity: z.number().min(0),
  unitPrice: z.number().min(0),
  total: z.number().min(0),
});

/** Boarding Invoice schema */
export const boardingInvoiceSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().min(1),
  ownerId: z.string().min(1, "Sahip secimi gereklidir"),
  ownerName: z.string().min(1),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
  items: z
    .array(boardingInvoiceItemSchema)
    .min(1, "En az bir fatura kalemi ekleyiniz"),
  subtotal: z.number().min(0),
  tax: z.number().min(0).optional(),
  total: z.number().min(0),
  status: paymentStatusSchema.default("PENDING"),
  dueDate: z.coerce.date(),
  paidDate: z.coerce.date().optional(),
  notes: z.string().max(1000).optional(),
});

/** Trainer Note schema */
export const trainerNoteSchema = z.object({
  horseId: z.string().optional(),
  horseName: z.string().optional(),
  riderId: z.string().optional(),
  riderName: z.string().optional(),
  appointmentId: z.string().optional(),
  date: z.coerce.date(),
  content: z
    .string()
    .min(1, "Not icerigi gereklidir")
    .max(5000, "Not en fazla 5000 karakter olabilir"),
  isPrivate: z.boolean().default(false),
});

/** Competition schema */
export const competitionSchema = z.object({
  name: z
    .string()
    .min(1, "Yarisma adi gereklidir")
    .max(200),
  type: competitionTypeSchema,
  location: z.string().min(1, "Konum gereklidir").max(300),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().optional(),
  organizer: z.string().max(200).optional(),
  description: z.string().max(2000).optional(),
  registrationDeadline: z.coerce.date().optional(),
  entryFee: z.number().min(0).optional(),
  isActive: z.boolean().default(true),
});

/** Competition Entry schema */
export const competitionEntrySchema = z.object({
  competitionId: z.string().min(1, "Yarisma secimi gereklidir"),
  competitionName: z.string().min(1),
  riderId: z.string().min(1, "Binici secimi gereklidir"),
  riderName: z.string().min(1),
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().min(1),
  category: z.string().max(100).optional(),
  startNumber: z.number().int().min(1).optional(),
  result: z.string().max(200).optional(),
  ranking: z.number().int().min(1).optional(),
  score: z.number().optional(),
  penalties: z.number().min(0).optional(),
  notes: z.string().max(1000).optional(),
  isWithdrawn: z.boolean().default(false),
});

/** Membership Type schema */
export const membershipTypeSchema = z.object({
  name: z
    .string()
    .min(1, "Uyelik adi gereklidir")
    .max(200),
  description: z.string().max(1000).optional(),
  period: membershipPeriodSchema,
  price: z.number().min(0, "Fiyat negatif olamaz"),
  lessonsIncluded: z.number().int().min(0).optional(),
  benefits: z.array(z.string()).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

/** Membership Subscription schema */
export const membershipSubSchema = z.object({
  memberId: z.string().min(1, "Uye secimi gereklidir"),
  memberName: z.string().min(1),
  membershipTypeId: z.string().min(1, "Uyelik tipi secimi gereklidir"),
  membershipTypeName: z.string().min(1),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  isAutoRenew: z.boolean().default(false),
  isActive: z.boolean().default(true),
  paymentId: z.string().optional(),
});

/** Announcement schema */
export const announcementSchema = z.object({
  title: z
    .string()
    .min(1, "Duyuru basligi gereklidir")
    .max(200),
  content: z
    .string()
    .min(1, "Duyuru icerigi gereklidir")
    .max(5000),
  priority: announcementPrioritySchema.default("NORMAL"),
  targetRoles: z.array(userRoleSchema).optional(),
  isPublished: z.boolean().default(false),
  expiresAt: z.coerce.date().optional(),
  attachments: z.array(z.string().url()).optional(),
});

/** Notification schema */
export const notificationSchema = z.object({
  userId: z.string().min(1, "Kullanici ID gereklidir"),
  type: notificationTypeSchema,
  title: z.string().min(1, "Bildirim basligi gereklidir").max(200),
  body: z.string().min(1, "Bildirim icerigi gereklidir").max(1000),
  data: z.record(z.string()).optional(),
  isRead: z.boolean().default(false),
  link: z.string().optional(),
});

/** Member Document schema (saglik raporu / efor raporu / muvafakatname) */
export const memberDocumentSchema = z.object({
  userId: z.string().min(1, "Uye secimi gereklidir"),
  userName: z.string().optional(),
  type: memberDocumentTypeSchema,
  title: z.string().min(1, "Belge basligi gereklidir").max(200),
  description: z.string().max(1000).optional(),
  issueDate: z.coerce.date().optional(),
  expiryDate: z.coerce.date().optional(),
  fileURL: z.string().url("Gecerli bir dosya adresi giriniz").optional().or(z.literal("")),
  fileName: z.string().max(200).optional(),
  notes: z.string().max(1000).optional(),
});

/** Horse Activity Log schema (gunluk cikis / lonj) */
export const horseActivityLogSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  horseName: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Gecerli bir tarih giriniz"),
  activityType: horseActivityTypeSchema,
  durationMinutes: z.number().int().min(1).max(480).optional(),
  notes: z.string().max(500).optional(),
});

/** Guest Ride schema (misafir ucretli gezinti talebi) */
export const guestRideSchema = z.object({
  guestName: z.string().min(2, "Misafir adi en az 2 karakter olmalidir").max(100),
  guestPhone: z.string().min(10, "Gecerli bir telefon numarasi giriniz").max(20),
  partySize: z.number().int().min(1, "Kisi sayisi en az 1 olmalidir").max(20),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Gecerli bir tarih giriniz"),
  amount: z.number().min(0, "Tutar negatif olamaz"),
  notes: z.string().max(500).optional(),
});

/** Package Template schema (ders paket tarzlari) */
export const packageTemplateSchema = z.object({
  name: z.string().min(2, "Sablon adi en az 2 karakter olmalidir").max(100),
  description: z.string().max(500).optional(),
  totalLessons: z.number().int().min(1, "Ders sayisi en az 1 olmalidir").max(100),
  price: z.number().min(0, "Fiyat negatif olamaz"),
  lessonCategory: lessonCategorySchema.optional(),
  validityDays: z.number().int().min(1).max(730).optional(),
  isActive: z.boolean().default(true),
});

/** Boarder Resource schema (pansiyoner calisma programi / video / kilavuz) */
export const boarderResourceSchema = z.object({
  title: z.string().min(2, "Baslik en az 2 karakter olmalidir").max(200),
  type: boarderResourceTypeSchema,
  description: z.string().max(1000).optional(),
  url: z.string().url("Gecerli bir adres giriniz").optional().or(z.literal("")),
  content: z.string().max(5000).optional(),
  horseId: z.string().optional(),
});

/** Slot Reservation schema */
export const slotReservationSchema = z.object({
  horseId: z.string().min(1, "At secimi gereklidir"),
  arenaId: z.string().min(1, "Manej secimi gereklidir"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Gecerli bir tarih giriniz"),
  startTime: timeStringSchema,
  endTime: timeStringSchema,
  companionCount: z.number().int().min(0).max(10).default(0),
  status: slotReservationStatusSchema.default("PENDING"),
  recurrenceGroupId: z.string().optional(),
  isRental: z.boolean().optional(),
});

// ---- Inferred Types (useful for form handling) ----

export type UserFormData = z.infer<typeof userSchema>;
export type ClubFormData = z.infer<typeof clubSchema>;
export type ClubSettingsFormData = z.infer<typeof clubSettingsSchema>;
export type HorseFormData = z.infer<typeof horseSchema>;
export type ArenaFormData = z.infer<typeof arenaSchema>;
export type AppointmentFormData = z.infer<typeof appointmentSchema>;
export type LessonPackageFormData = z.infer<typeof lessonPackageSchema>;
export type HealthRecordFormData = z.infer<typeof healthRecordSchema>;
export type FeedingPlanFormData = z.infer<typeof feedingPlanSchema>;
export type FeedingLogFormData = z.infer<typeof feedingLogSchema>;
export type ObservationFormData = z.infer<typeof observationSchema>;
export type ClubTaskFormData = z.infer<typeof clubTaskSchema>;
export type HorseDocumentFormData = z.infer<typeof horseDocumentSchema>;
export type EquipmentFormData = z.infer<typeof equipmentSchema>;
export type EquipmentAssignmentFormData = z.infer<typeof equipmentAssignmentSchema>;
export type StockItemFormData = z.infer<typeof stockItemSchema>;
export type StockMovementFormData = z.infer<typeof stockMovementSchema>;
export type PaymentFormData = z.infer<typeof paymentSchema>;
export type BoardingInvoiceFormData = z.infer<typeof boardingInvoiceSchema>;
export type TrainerNoteFormData = z.infer<typeof trainerNoteSchema>;
export type CompetitionFormData = z.infer<typeof competitionSchema>;
export type CompetitionEntryFormData = z.infer<typeof competitionEntrySchema>;
export type MembershipTypeFormData = z.infer<typeof membershipTypeSchema>;
export type MembershipSubFormData = z.infer<typeof membershipSubSchema>;
export type AnnouncementFormData = z.infer<typeof announcementSchema>;
export type NotificationFormData = z.infer<typeof notificationSchema>;
export type MemberDocumentFormData = z.infer<typeof memberDocumentSchema>;
export type HorseActivityLogFormData = z.infer<typeof horseActivityLogSchema>;
export type GuestRideFormData = z.infer<typeof guestRideSchema>;
export type PackageTemplateFormData = z.infer<typeof packageTemplateSchema>;
export type BoarderResourceFormData = z.infer<typeof boarderResourceSchema>;
export type SlotReservationFormData = z.infer<typeof slotReservationSchema>;
