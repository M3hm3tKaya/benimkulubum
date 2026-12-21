"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  CalendarCheck,
  BookOpen,
  Wallet,
  Award,
  Clock,
  CalendarPlus,
  MapPin,
  Hexagon,
  GraduationCap,
  XCircle,
  Star,
  FileText,
  AlertTriangle,
  Heart,
  Lock,
  Download,
  MessageCircle,
  Info,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import {
  MemberBookingDialog,
  type BookingHorse,
  type BookingArena,
  type BookingTrainer,
  type ExistingAppointment,
} from "@/components/appointments/member-booking-dialog";
import {
  TrainerFeedbackDialog,
  type FeedbackAppointmentInfo,
} from "@/components/member/trainer-feedback-dialog";
import {
  OwnerApprovalSection,
  type OwnerApprovalAppointment,
} from "@/components/member/owner-approval-section";
import {
  SlotReservationDialog,
  type SlotReservationArena,
  type SlotReservationHorse,
} from "@/components/member/slot-reservation-dialog";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/lib/auth-context";
import {
  useAppointments,
  usePayments,
  useLessonPackages,
  useTrainerNotes,
  useTrainerFeedbacks,
  useHorses,
  useArenas,
  useClubUsers,
  useHealthRecords,
  useClubMutation,
  useSlotReservations,
} from "@/lib/hooks/use-club-data";
import { useAppointmentSettings } from "@/lib/hooks/use-appointment-settings";
import {
  RIDER_LEVEL_LABELS,
  getAppointmentDisplayLabel,
  generateTimeSlots,
  SLOT_RESERVATION_STATUS_LABELS,
  formatCurrency,
  generateIcs,
  checkLevelCompatibility,
} from "@benimkulubum/shared";
import type { RiderLevel, AppointmentType, LessonCategory, IcsEvent } from "@benimkulubum/shared";
import { collection, getDocs, query, where, doc, updateDoc } from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TYPE_LABELS: Record<string, string> = {
  LESSON: "Ders",
  TRAINING: "Antrenman",
  FREE_RIDE: "Serbest Biniş",
  OWNER_RIDE: "Sahip Binişi",
  COMPETITION_PREP: "Yarışma Hazırlık",
  TRAIL_RIDE: "Arazi Binisi",
  GROUP_RIDE: "Gruplu Binis",
};

const TYPE_COLORS: Record<string, string> = {
  LESSON: "bg-blue-100 text-blue-800 border-blue-200",
  TRAINING: "bg-orange-100 text-orange-800 border-orange-200",
  FREE_RIDE: "bg-purple-100 text-purple-800 border-purple-200",
  OWNER_RIDE: "bg-green-100 text-green-800 border-green-200",
  COMPETITION_PREP: "bg-red-100 text-red-800 border-red-200",
  TRAIL_RIDE: "bg-teal-100 text-teal-800 border-teal-200",
  GROUP_RIDE: "bg-indigo-100 text-indigo-800 border-indigo-200",
};

const DAY_NAMES = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000);
  }
  return null;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function formatDateShort(date: Date): string {
  return date.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function MemberDashboardPage() {
  const { user, userData } = useAuth();
  const { data: allAppointments, loading: loadingAppointments } = useAppointments();
  const { data: allPayments, loading: loadingPayments } = usePayments();
  const { data: allPackages, loading: loadingPackages } = useLessonPackages();
  const { data: allNotes, loading: loadingNotes } = useTrainerNotes();
  const { data: allHorses } = useHorses();
  const { data: allArenas } = useArenas();
  const { data: allUsers } = useClubUsers();
  const { data: allHealthRecords } = useHealthRecords();
  const { data: allTrainerFeedbacks } = useTrainerFeedbacks();
  const { data: allSlotReservations } = useSlotReservations();
  const { settings: aptSettings } = useAppointmentSettings();

  const { addItem: addAppointment, updateItem: updateAppointment } = useClubMutation("appointments");
  const { addItem: addTrainerFeedback } = useClubMutation("trainerFeedbacks");
  const { addItem: addSlotReservation } = useClubMutation("slotReservations");
  const { addItem: addPayment } = useClubMutation("payments");

  const [bookingOpen, setBookingOpen] = useState(false);
  const [slotReservationOpen, setSlotReservationOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [showCancelled, setShowCancelled] = useState(false);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<FeedbackAppointmentInfo | null>(null);
  const [horsePrefOpen, setHorsePrefOpen] = useState(false);
  const [preferredHorseIds, setPreferredHorseIds] = useState<string[]>([]);
  const [savingHorsePrefs, setSavingHorsePrefs] = useState(false);
  const { toast } = useToast();

  const loading = loadingAppointments || loadingPayments || loadingPackages || loadingNotes;

  // Lookup maps
  const horseLookup = useMemo(() => {
    const map: Record<string, string> = {};
    allHorses.forEach((h) => { map[h.id as string] = (h.name as string) || ""; });
    return map;
  }, [allHorses]);

  const arenaLookup = useMemo(() => {
    const map: Record<string, string> = {};
    allArenas.forEach((a) => { map[a.id as string] = (a.name as string) || ""; });
    return map;
  }, [allArenas]);

  const userLookup = useMemo(() => {
    const map: Record<string, string> = {};
    allUsers.forEach((u) => {
      const name = (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim() || "";
      map[u.id as string] = name;
    });
    return map;
  }, [allUsers]);

  // Data for booking dialog
  const bookingHorses: BookingHorse[] = useMemo(() =>
    allHorses.map((h) => ({
      id: h.id as string,
      name: (h.name as string) || "",
      breed: (h.breed as string) || "",
      level: (h.level as string) || "BEGINNER",
      isActive: (h.isActive as boolean) ?? true,
      maxDailyLessons: (h.maxDailyLessons as number) || undefined,
      maxDailyWorkMinutes: (h.maxDailyWorkMinutes as number) || undefined,
      ownerId: (h.ownerId as string) || undefined,
      gender: (h.gender as string) || undefined,
    })),
    [allHorses]
  );

  const bookingArenas: BookingArena[] = useMemo(() =>
    allArenas.map((a) => ({
      id: a.id as string,
      name: (a.name as string) || "",
      type: (a.type as string) || "INDOOR",
      isActive: (a.isActive as boolean) ?? true,
      capacity: (a.capacity as number) || 1,
    })),
    [allArenas]
  );

  const bookingTrainers: BookingTrainer[] = useMemo(() =>
    allUsers
      .filter((u) => (u.role as string) === "TRAINER")
      .map((u) => ({
        id: u.id as string,
        displayName: (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim() || "",
      })),
    [allUsers]
  );

  const bookingAppointments: ExistingAppointment[] = useMemo(() =>
    allAppointments
      .filter((a) => (a.status as string) !== "CANCELLED")
      .map((a) => {
        const apptDate = toDate(a.date) || toDate(a.startTime);
        const dateStr = (typeof a.date === "string" && (a.date as string).includes("-"))
          ? (a.date as string)
          : apptDate
            ? `${apptDate.getFullYear()}-${String(apptDate.getMonth() + 1).padStart(2, "0")}-${String(apptDate.getDate()).padStart(2, "0")}`
            : "";
        const startTimeStr = (typeof a.startTime === "string" && (a.startTime as string).includes(":"))
          ? (a.startTime as string)
          : apptDate ? `${String(apptDate.getHours()).padStart(2, "0")}:${String(apptDate.getMinutes()).padStart(2, "0")}` : "";
        const endTimeStr = (typeof a.endTime === "string" && (a.endTime as string).includes(":"))
          ? (a.endTime as string)
          : "";
        return {
          date: dateStr,
          startTime: startTimeStr,
          endTime: endTimeStr,
          arenaId: (a.arenaId as string) || "",
          horseId: (a.horseId as string) || "",
          riderId: (a.riderId as string) || "",
          trainerId: (a.trainerId as string) || "",
          durationMinutes: (a.durationMinutes as number) || 60,
          type: (a.type as string) || "",
        };
      }),
    [allAppointments]
  );

  const riderLevel = (userData?.riderLevel as RiderLevel | undefined) || undefined;

  // riderId -> binici seviyesi haritasi (manej birliktelik kurallari icin)
  const riderLevelsById = useMemo(() => {
    const map: Record<string, RiderLevel> = {};
    allUsers.forEach((u) => {
      const lvl = u.riderLevel as RiderLevel | undefined;
      if (lvl) map[u.id as string] = lvl;
    });
    return map;
  }, [allUsers]);

  // ONAYLI saat kapatma talepleri sentetik randevu olarak (slot bloklamak icin)
  // admin/appointments/page.tsx'teki "resv_" kalibiyla uyumlu
  const reservationAppointments: ExistingAppointment[] = useMemo(() =>
    allSlotReservations
      .filter((r) => (r.status as string) === "APPROVED" && /^\d{4}-\d{2}-\d{2}$/.test((r.date as string) || ""))
      .map((r) => {
        const start = (r.startTime as string) || "00:00";
        const end = (r.endTime as string) || "00:00";
        const [sh, sm] = start.split(":").map(Number);
        const [eh, em] = end.split(":").map(Number);
        return {
          date: (r.date as string) || "",
          startTime: start,
          endTime: end,
          arenaId: (r.arenaId as string) || "",
          horseId: (r.horseId as string) || "",
          riderId: (r.ownerId as string) || "",
          trainerId: "",
          durationMinutes: Math.max(0, eh * 60 + em - (sh * 60 + sm)),
          type: "OWNER_RIDE",
        };
      }),
    [allSlotReservations]
  );

  // Dialoga verilen randevular: gercek randevular + onayli kapatma talepleri
  const bookingAppointmentsWithReservations = useMemo(
    () => [...bookingAppointments, ...reservationAppointments],
    [bookingAppointments, reservationAppointments]
  );

  const dynamicTimeSlots = useMemo(
    () => generateTimeSlots(aptSettings.timeSlotStart, aptSettings.timeSlotEnd, aptSettings.timeSlotIntervalMinutes),
    [aptSettings.timeSlotStart, aptSettings.timeSlotEnd, aptSettings.timeSlotIntervalMinutes]
  );

  const dynamicDurations = useMemo(
    () => aptSettings.memberDurationOptions.map((d) => ({ value: String(d), label: `${d} dk` })),
    [aptSettings.memberDurationOptions]
  );

  // Filter data for current user
  const myAppointments = useMemo(() => {
    if (!user?.uid) return [];
    return allAppointments.filter((a) => a.riderId === user.uid);
  }, [allAppointments, user?.uid]);

  const myPayments = useMemo(() => {
    if (!user?.uid) return [];
    return allPayments.filter((p) => p.userId === user.uid);
  }, [allPayments, user?.uid]);

  const myPackages = useMemo(() => {
    if (!user?.uid) return [];
    return allPackages.filter((p) => p.userId === user.uid);
  }, [allPackages, user?.uid]);

  const myNotes = useMemo(() => {
    if (!user?.uid) return [];
    return allNotes
      .filter((n) => n.riderId === user.uid)
      .sort((a, b) => {
        const dateA = toDate(a.createdAt || a.date);
        const dateB = toDate(b.createdAt || b.date);
        return (dateB?.getTime() ?? 0) - (dateA?.getTime() ?? 0);
      });
  }, [allNotes, user?.uid]);

  // Upcoming appointments (today + future, sorted ascending)
  const upcomingAppointments = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return myAppointments
      .filter((a) => {
        if (a.status === "CANCELLED") return false;
        const apptDate = toDate(a.date) || toDate(a.startTime);
        if (!apptDate) return false;
        // Randevunun gerçek bitiş zamanını hesapla
        const startTimeStr = typeof a.startTime === "string" && (a.startTime as string).includes(":")
          ? (a.startTime as string)
          : null;
        const endTimeStr = typeof a.endTime === "string" && (a.endTime as string).includes(":")
          ? (a.endTime as string)
          : null;
        if (startTimeStr && endTimeStr) {
          // Bitiş saatine göre kontrol: bitiş saati geçtiyse gösterme
          const [eh, em] = endTimeStr.split(":").map(Number);
          const endDateTime = new Date(apptDate.getFullYear(), apptDate.getMonth(), apptDate.getDate(), eh, em);
          return endDateTime > now;
        }
        // Tarih bilgisi yoksa günün başına göre kontrol
        return apptDate >= todayStart;
      })
      .sort((a, b) => {
        const da = toDate(a.date) || toDate(a.startTime);
        const db = toDate(b.date) || toDate(b.startTime);
        const dayA = da ? new Date(da.getFullYear(), da.getMonth(), da.getDate()).getTime() : 0;
        const dayB = db ? new Date(db.getFullYear(), db.getMonth(), db.getDate()).getTime() : 0;
        if (dayA !== dayB) return dayA - dayB;
        // Aynı gün — startTime string'ine göre sırala
        const stA = typeof a.startTime === "string" ? (a.startTime as string) : "";
        const stB = typeof b.startTime === "string" ? (b.startTime as string) : "";
        return stA.localeCompare(stB);
      });
  }, [myAppointments]);

  // Summary card values
  const nextLessonText = useMemo(() => {
    if (upcomingAppointments.length === 0) return "Randevu yok";
    const next = upcomingAppointments[0];
    const apptDate = toDate(next.date) || toDate(next.startTime);
    if (!apptDate) return "Randevu yok";

    const now = new Date();
    // Takvim günü farkı hesapla (saat farklarından etkilenmesin)
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const apptMidnight = new Date(apptDate.getFullYear(), apptDate.getMonth(), apptDate.getDate());
    const diffDays = Math.round((apptMidnight.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24));

    // Saat gösterimi: string "HH:MM" varsa onu kullan, yoksa date'ten al
    const timeDisplay = (typeof next.startTime === "string" && (next.startTime as string).includes(":"))
      ? (next.startTime as string)
      : formatTime(apptDate);

    if (diffDays === 0) return `Bugün ${timeDisplay}`;
    if (diffDays === 1) return `Yarın ${timeDisplay}`;
    return `${formatDateShort(apptDate)} ${timeDisplay}`;
  }, [upcomingAppointments]);

  const remainingLessonsText = useMemo(() => {
    const activePkg = myPackages.find((p) => p.isActive === true);
    if (!activePkg) return "Paket yok";
    const total = Number(activePkg.totalLessons) || 0;
    const used = Number(activePkg.usedLessons) || 0;
    const remaining = total - used;
    return `${remaining} / ${total}`;
  }, [myPackages]);

  const unpaidAmount = useMemo(() => {
    const total = myPayments
      .filter((p) => p.status === "PENDING" || p.status === "OVERDUE")
      .reduce((sum, p) => {
        const amount = Number(p.amount) || 0;
        const paid = Number(p.paidAmount) || 0;
        return sum + (amount - paid);
      }, 0);
    return new Intl.NumberFormat("tr-TR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(total) + " TL";
  }, [myPayments]);

  const levelText = useMemo(() => {
    const level = userData?.riderLevel as RiderLevel | undefined;
    if (!level) return "-";
    return RIDER_LEVEL_LABELS[level] || level;
  }, [userData]);

  const summaryCards = [
    {
      title: "Yaklaşan Ders",
      value: nextLessonText,
      icon: CalendarCheck,
      bgColor: "bg-blue-500/10",
      iconColor: "text-blue-500",
      borderColor: "border-blue-500/20",
      isText: true,
    },
    {
      title: "Kalan Ders Hakkı",
      value: remainingLessonsText,
      icon: BookOpen,
      bgColor: "bg-green-500/10",
      iconColor: "text-green-500",
      borderColor: "border-green-500/20",
      isText: true,
    },
    {
      title: "Ödenmemiş Tutar",
      value: unpaidAmount,
      icon: Wallet,
      bgColor: "bg-orange-500/10",
      iconColor: "text-orange-500",
      borderColor: "border-orange-500/20",
      isText: true,
    },
    {
      title: "Seviye",
      value: levelText,
      icon: Award,
      bgColor: "bg-purple-500/10",
      iconColor: "text-purple-500",
      borderColor: "border-purple-500/20",
      isText: true,
    },
  ];

  // Map appointments for rendering
  const appointmentRows = useMemo(() => {
    return upcomingAppointments.map((apt) => {
      const apptDate = toDate(apt.date) || toDate(apt.startTime);
      const day = apptDate ? DAY_NAMES[apptDate.getDay()] : "";
      const dateStr = apptDate ? formatDateShort(apptDate) : "";

      // Saat gösterimi: string "HH:MM" varsa onu kullan, yoksa date'ten al
      const startStr = (typeof apt.startTime === "string" && (apt.startTime as string).includes(":"))
        ? (apt.startTime as string)
        : apptDate ? formatTime(apptDate) : "";
      const endStr = (typeof apt.endTime === "string" && (apt.endTime as string).includes(":"))
        ? (apt.endTime as string)
        : "";
      const timeStr = startStr && endStr ? `${startStr} - ${endStr}` : startStr;

      // Cancellation deadline check
      // Ceza sistemi aciksa gec iptal serbest ama ceza uygulanir (latePenalty),
      // kapaliysa gec iptal tamamen engellenir.
      let canCancel = true;
      let cancelBlockReason = "";
      let latePenalty = false;
      if (apptDate && startStr) {
        const [sh, sm] = startStr.split(":").map(Number);
        const aptStartDateTime = new Date(apptDate.getFullYear(), apptDate.getMonth(), apptDate.getDate(), sh, sm);
        const hoursUntil = (aptStartDateTime.getTime() - Date.now()) / 3600000;
        if (hoursUntil < aptSettings.cancellationDeadlineHours) {
          if (aptSettings.cancellationPenaltyEnabled) {
            latePenalty = true;
          } else {
            canCancel = false;
            cancelBlockReason = `Randevu baslangicina ${aptSettings.cancellationDeadlineHours} saatten az kaldi, iptal edilemez`;
          }
        }
      }

      return {
        id: apt.id as string,
        date: dateStr,
        day,
        time: timeStr,
        arena: arenaLookup[(apt.arenaId as string) || ""] || "-",
        horse: horseLookup[(apt.horseId as string) || ""] || "-",
        trainer: userLookup[(apt.trainerId as string) || ""] || "-",
        type: (apt.type as string) || "",
        subType: (apt.subType as string | undefined) || undefined,
        status: (apt.status as string) || "",
        canCancel,
        cancelBlockReason,
        latePenalty,
      };
    });
  }, [upcomingAppointments, horseLookup, arenaLookup, userLookup, aptSettings.cancellationDeadlineHours, aptSettings.cancellationPenaltyEnabled]);

  // Cancelled appointments
  const cancelledAppointments = useMemo(() => {
    return myAppointments
      .filter((a) => a.status === "CANCELLED")
      .map((a) => {
        const apptDate = toDate(a.date) || toDate(a.startTime);
        const dateStr = apptDate ? formatDateShort(apptDate) : "";
        const startStr = (typeof a.startTime === "string" && (a.startTime as string).includes(":"))
          ? (a.startTime as string)
          : apptDate ? formatTime(apptDate) : "";
        const endStr = (typeof a.endTime === "string" && (a.endTime as string).includes(":"))
          ? (a.endTime as string)
          : "";
        const timeStr = startStr && endStr ? `${startStr} - ${endStr}` : startStr;
        const cancelledAt = toDate(a.cancelledAt);
        return {
          id: a.id as string,
          date: dateStr,
          time: timeStr,
          arena: arenaLookup[(a.arenaId as string) || ""] || "-",
          horse: horseLookup[(a.horseId as string) || ""] || "-",
          trainer: userLookup[(a.trainerId as string) || ""] || "-",
          type: (a.type as string) || "",
          subType: (a.subType as string | undefined) || undefined,
          cancelReason: (a.cancelReason as string) || undefined,
          cancelledBy: (a.cancelledBy as string) || undefined,
          riderId: (a.riderId as string) || "",
          cancelledAt: cancelledAt?.getTime() ?? 0,
        };
      })
      .sort((a, b) => b.cancelledAt - a.cancelledAt);
  }, [myAppointments, arenaLookup, horseLookup, userLookup]);

  // Set of appointmentIds that already have trainer feedback from this rider
  const feedbackAppointmentIds = useMemo(() => {
    if (!user?.uid) return new Set<string>();
    const ids = new Set<string>();
    allTrainerFeedbacks.forEach((fb) => {
      if ((fb.riderId as string) === user.uid) {
        ids.add(fb.appointmentId as string);
      }
    });
    return ids;
  }, [allTrainerFeedbacks, user?.uid]);

  // Lesson history from trainer notes (recent 5)
  const lessonHistory = useMemo(() => {
    return myNotes.slice(0, 5).map((note) => {
      const date = toDate(note.createdAt || note.date);
      return {
        appointmentId: (note.appointmentId as string) || "",
        trainerId: (note.trainerId as string) || "",
        trainerName: userLookup[(note.trainerId as string) || ""] || "-",
        date: date ? formatDateShort(date) : "-",
        time: date ? formatTime(date) : "",
        horse: horseLookup[(note.horseId as string) || ""] || "-",
        trainer: userLookup[(note.trainerId as string) || ""] || "-",
        rating: Number(note.performance) || 0,
        note: (note.notes as string) || "",
        hasFeedback: feedbackAppointmentIds.has((note.appointmentId as string) || ""),
      };
    });
  }, [myNotes, horseLookup, userLookup, feedbackAppointmentIds]);

  // Chain 4: Upcoming health alerts for horses owned by the member
  const myHorseIds = useMemo(() => {
    if (!user?.uid && !userData?.id) return new Set<string>();
    const ids = new Set<string>();
    allHorses.forEach((h) => {
      const ownerId = h.ownerId as string;
      if (ownerId && (ownerId === user?.uid || ownerId === (userData?.id as string))) {
        ids.add(h.id as string);
      }
    });
    return ids;
  }, [allHorses, user?.uid, userData?.id]);

  const upcomingHealthAlerts = useMemo(() => {
    if (myHorseIds.size === 0) return [];

    const now = new Date();
    const fourteenDaysLater = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    return allHealthRecords
      .filter((record) => {
        const horseId = record.horseId as string;
        if (!myHorseIds.has(horseId)) return false;
        const nextDue = toDate(record.nextDueDate);
        if (!nextDue) return false;
        return nextDue >= now && nextDue <= fourteenDaysLater;
      })
      .map((record) => {
        const nextDue = toDate(record.nextDueDate)!;
        const diffDays = Math.ceil(
          (nextDue.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        return {
          id: record.id as string,
          horseName: horseLookup[(record.horseId as string) || ""] || "-",
          type: (record.type as string) || "",
          description: (record.description as string) || (record.notes as string) || "",
          dueDate: formatDateShort(nextDue),
          daysUntilDue: diffDays,
          isUrgent: diffDays <= 3,
        };
      })
      .sort((a, b) => a.daysUntilDue - b.daysUntilDue);
  }, [allHealthRecords, myHorseIds, horseLookup]);

  // Slot reservation data for horse owners
  const slotReservationArenas: SlotReservationArena[] = useMemo(
    () =>
      allArenas
        .filter((a) => (a.isActive as boolean) !== false)
        .map((a) => ({
          id: a.id as string,
          name: (a.name as string) || "",
          capacity: (a.capacity as number) || 1,
        })),
    [allArenas]
  );

  const slotReservationHorses: SlotReservationHorse[] = useMemo(
    () =>
      allHorses
        .filter((h) => myHorseIds.has(h.id as string))
        .map((h) => ({
          id: h.id as string,
          name: (h.name as string) || "",
        })),
    [allHorses, myHorseIds]
  );

  const mySlotReservations = useMemo(() => {
    if (!user?.uid) return [];
    return allSlotReservations
      .filter((r) => (r.ownerId as string) === user.uid)
      .map((r) => ({
        id: r.id as string,
        arenaName: (r.arenaName as string) || "-",
        horseName: (r.horseName as string) || "-",
        date: (r.date as string) || "-",
        startTime: (r.startTime as string) || "-",
        endTime: (r.endTime as string) || "-",
        companionCount: (r.companionCount as number) ?? 0,
        status: (r.status as string) || "PENDING",
        rejectionReason: (r.rejectionReason as string) || undefined,
      }))
      .sort((a, b) => {
        // Pending first, then by date
        if (a.status === "PENDING" && b.status !== "PENDING") return -1;
        if (a.status !== "PENDING" && b.status === "PENDING") return 1;
        return a.date.localeCompare(b.date);
      });
  }, [allSlotReservations, user?.uid]);

  const ownerDisplayName = useMemo(() => {
    if (!userData) return "";
    return (userData.displayName as string) ||
      `${(userData.firstName as string) ?? ""} ${(userData.lastName as string) ?? ""}`.trim() || "";
  }, [userData]);

  // Owner approval requests: appointments on my horses pending owner approval
  const ownerApprovalAppointments: OwnerApprovalAppointment[] = useMemo(() => {
    if (myHorseIds.size === 0) return [];
    return allAppointments
      .filter((a) => {
        const horseId = a.horseId as string;
        const status = a.status as string;
        return status === "PENDING_OWNER_APPROVAL" && myHorseIds.has(horseId);
      })
      .map((a) => {
        const apptDate = toDate(a.date) || toDate(a.startTime);
        const dateStr = apptDate ? formatDateShort(apptDate) : "";
        const startStr = (typeof a.startTime === "string" && (a.startTime as string).includes(":"))
          ? (a.startTime as string)
          : apptDate ? formatTime(apptDate) : "";
        const endStr = (typeof a.endTime === "string" && (a.endTime as string).includes(":"))
          ? (a.endTime as string)
          : "";
        const timeStr = startStr && endStr ? `${startStr} - ${endStr}` : startStr;
        return {
          id: a.id as string,
          riderName: userLookup[(a.riderId as string) || ""] || "-",
          horseName: horseLookup[(a.horseId as string) || ""] || "-",
          date: dateStr,
          time: timeStr,
          arena: arenaLookup[(a.arenaId as string) || ""] || "-",
        };
      });
  }, [allAppointments, myHorseIds, userLookup, horseLookup, arenaLookup]);

  const handleOwnerApprove = async (aptId: string) => {
    try {
      await updateAppointment(aptId, {
        status: "PENDING",
        ownerApprovalStatus: "APPROVED",
        ownerApprovedBy: user?.uid || "",
        ownerApprovedAt: new Date(),
      });
      toast({
        title: "Randevu onaylandi",
        description: "At sahibi onayi verildi. Randevu yonetici onayina gonderildi.",
      });
    } catch (error) {
      console.error("Sahip onayi verilemedi:", error);
      toast({
        title: "Hata",
        description: "Onay verilirken bir hata olustu.",
        variant: "destructive",
      });
    }
  };

  const handleOwnerReject = async (aptId: string, reason: string) => {
    try {
      await updateAppointment(aptId, {
        status: "CANCELLED",
        ownerApprovalStatus: "REJECTED",
        ownerRejectionReason: reason,
        cancelledBy: user?.uid || "",
        cancelledAt: new Date(),
        cancelReason: "At sahibi tarafindan reddedildi: " + (reason || "-"),
      });
      toast({
        title: "Randevu reddedildi",
        description: "Randevu at sahibi tarafindan reddedildi.",
      });
    } catch (error) {
      console.error("Sahip reddi yapilamadi:", error);
      toast({
        title: "Hata",
        description: "Red islemi sirasinda bir hata olustu.",
        variant: "destructive",
      });
    }
  };

  // Handlers
  const handleFeedbackClick = (lesson: {
    appointmentId: string;
    trainerName: string;
    date: string;
    time: string;
  }) => {
    setFeedbackTarget({
      id: lesson.appointmentId,
      trainerName: lesson.trainerName,
      date: lesson.date,
      time: lesson.time,
    });
    setFeedbackDialogOpen(true);
  };

  const handleFeedbackSubmit = async (data: {
    rating: number;
    communication: number;
    punctuality: number;
    teaching: number;
    comment: string;
    isAnonymous: boolean;
  }) => {
    if (!feedbackTarget || !user?.uid) return;

    // Find appointment to get trainerId
    const apt = allAppointments.find((a) => (a.id as string) === feedbackTarget.id);
    const trainerId = (apt?.trainerId as string) || "";

    try {
      await addTrainerFeedback({
        trainerId,
        riderId: user.uid,
        appointmentId: feedbackTarget.id,
        date: new Date(),
        rating: data.rating,
        communication: data.communication,
        punctuality: data.punctuality,
        teaching: data.teaching,
        comment: data.comment || "",
        isAnonymous: data.isAnonymous,
      });
      toast({
        title: "Geri bildirim gonderildi",
        description: "Antrenor geri bildiriminiz kaydedildi.",
      });
    } catch (error) {
      console.error("Geri bildirim gonderilemedi:", error);
      toast({
        title: "Hata",
        description: "Geri bildirim gonderilirken bir hata olustu.",
        variant: "destructive",
      });
    }
    setFeedbackDialogOpen(false);
    setFeedbackTarget(null);
  };

  const handleCancelClick = (id: string) => {
    setCancelTarget(id);
    setCancelDialogOpen(true);
  };

  const handleCancelConfirm = async () => {
    if (cancelTarget) {
      // Defensive deadline check
      const row = appointmentRows.find((r) => r.id === cancelTarget);
      if (row && !row.canCancel) {
        toast({
          title: "Iptal edilemez",
          description: row.cancelBlockReason || "Iptal suresi gecmistir.",
          variant: "destructive",
        });
        setCancelDialogOpen(false);
        setCancelTarget(null);
        setCancelReason("");
        return;
      }
      try {
        const trimmedReason = cancelReason.trim();
        await updateAppointment(cancelTarget, {
          status: "CANCELLED",
          ...(trimmedReason ? { cancelReason: trimmedReason } : {}),
          cancelledBy: user?.uid || "",
          cancelledAt: new Date(),
        });
        // Gec iptal cezasi: iptal suresi gectiyse odeme kaydi olustur
        let penaltyApplied = false;
        if (row?.latePenalty && aptSettings.cancellationPenaltyEnabled) {
          try {
            const memberId = (userData?.id as string) || user?.uid || "";
            const dueDate = new Date();
            dueDate.setDate(dueDate.getDate() + 7);
            await addPayment({
              memberId,
              userId: memberId,
              description: `Gec iptal cezasi - ${row.date} ${row.time}`,
              category: "penalty",
              amount: aptSettings.cancellationPenaltyAmount,
              paidAmount: 0,
              status: "PENDING",
              dueDate,
            });
            penaltyApplied = true;
          } catch (penaltyError) {
            console.error("Ceza kaydi olusturulamadi:", penaltyError);
          }
        }
        toast({
          title: "Randevu iptal edildi",
          description: penaltyApplied
            ? `Randevunuz iptal edildi. Gec iptal nedeniyle ${formatCurrency(aptSettings.cancellationPenaltyAmount, { decimals: 0 })} ceza uygulandi.`
            : "Randevunuz başarıyla iptal edildi.",
        });
      } catch (error) {
        console.error("Randevu iptal edilemedi:", error);
        toast({
          title: "Hata",
          description: "Randevu iptal edilirken bir hata oluştu.",
          variant: "destructive",
        });
      }
    }
    setCancelDialogOpen(false);
    setCancelTarget(null);
    setCancelReason("");
  };

  const handleBookingSubmit = async (data: {
    date: string;
    startTime: string;
    endTime: string;
    arenaId: string;
    horseId: string;
    trainerId: string;
    appointmentType: string;
    lessonCategory?: LessonCategory;
    notes: string;
    durationMinutes: number;
    isOwnerRide: boolean;
  }) => {
    const clubId = userData?.clubId;
    if (!clubId) {
      toast({ title: "Hata", description: "Kulup bilgisi bulunamadi.", variant: "destructive" });
      return;
    }

    // ----- Fetch fresh appointments from Firestore to avoid stale onSnapshot data -----
    let freshAppointments: Array<{ date: string; startTime: string; endTime: string; horseId: string; riderId: string; trainerId: string; arenaId: string; status: string }> = [];
    try {
      const snap = await getDocs(collection(db, "clubs", clubId, "appointments"));
      freshAppointments = snap.docs
        .map((d) => {
          const a = d.data() as Record<string, unknown>;
          const apptDate = toDate(a.date) || toDate(a.startTime);
          const dateStr = (typeof a.date === "string" && (a.date as string).includes("-"))
            ? (a.date as string)
            : apptDate
              ? `${apptDate.getFullYear()}-${String(apptDate.getMonth() + 1).padStart(2, "0")}-${String(apptDate.getDate()).padStart(2, "0")}`
              : "";
          const startTimeStr = (typeof a.startTime === "string" && (a.startTime as string).includes(":"))
            ? (a.startTime as string)
            : apptDate ? `${String(apptDate.getHours()).padStart(2, "0")}:${String(apptDate.getMinutes()).padStart(2, "0")}` : "";
          const endTimeStr = (typeof a.endTime === "string" && (a.endTime as string).includes(":"))
            ? (a.endTime as string)
            : "";
          return {
            date: dateStr,
            startTime: startTimeStr,
            endTime: endTimeStr,
            horseId: (a.horseId as string) || "",
            riderId: (a.riderId as string) || "",
            trainerId: (a.trainerId as string) || "",
            arenaId: (a.arenaId as string) || "",
            status: (a.status as string) || "PENDING",
          };
        })
        .filter((a) => a.status !== "CANCELLED");
    } catch (e) {
      console.error("Taze randevu verisi cekilemedi:", e);
      toast({ title: "Hata", description: "Musaitlik kontrol edilemedi. Tekrar deneyin.", variant: "destructive" });
      return;
    }

    // Onayli saat kapatma taleplerini de cakisma kontrolune dahil et
    freshAppointments = [
      ...freshAppointments,
      ...reservationAppointments.map((r) => ({
        date: r.date,
        startTime: r.startTime,
        endTime: r.endTime,
        horseId: r.horseId,
        riderId: r.riderId || "",
        trainerId: "",
        arenaId: r.arenaId,
        status: "CONFIRMED",
      })),
    ];

    // ----- Same-day overlap helper -----
    const overlapsOn = (a: { date: string; startTime: string; endTime: string }) =>
      a.date === data.date && a.startTime < data.endTime && data.startTime < a.endTime;

    // ----- 0. Otomatik at atama (uye at secemiyorsa) -----
    // Aktif, cakismasiz, seviye uyumlu (INCOMPATIBLE olmayan), sahipsiz kulup ati
    let assignedHorseId = data.horseId;
    if (!assignedHorseId && aptSettings.memberCanChooseHorse === false) {
      const candidate = bookingHorses.find((h) => {
        if (!h.isActive || h.ownerId) return false;
        if (
          riderLevel &&
          h.level &&
          checkLevelCompatibility(riderLevel, h.level as RiderLevel, aptSettings.levelCompatibility) === "INCOMPATIBLE"
        ) {
          return false;
        }
        const busy = freshAppointments.some((a) => a.horseId === h.id && overlapsOn(a));
        return !busy;
      });
      if (!candidate) {
        toast({
          title: "Hata",
          description: "Uygun at bulunamadi, lutfen kulup ile iletisime gecin.",
          variant: "destructive",
        });
        return;
      }
      assignedHorseId = candidate.id;
    }

    // ----- 1. HORSE conflict check -----
    const horseConflict = assignedHorseId
      ? freshAppointments.find((a) => a.horseId === assignedHorseId && overlapsOn(a))
      : undefined;
    if (horseConflict) {
      toast({
        title: "At musait degil",
        description: `Secilen at bu saat aralikta baska bir randevuda (${horseConflict.startTime}-${horseConflict.endTime}). Lutfen baska bir saat veya at secin.`,
        variant: "destructive",
      });
      return;
    }

    // ----- 2. RIDER conflict check (don't double-book yourself) -----
    const riderConflict = freshAppointments.find((a) => a.riderId === (user?.uid ?? "") && overlapsOn(a));
    if (riderConflict) {
      toast({
        title: "Zaten randevunuz var",
        description: `Bu saat araliginda zaten bir randevunuz var (${riderConflict.startTime}-${riderConflict.endTime}).`,
        variant: "destructive",
      });
      return;
    }

    // ----- 3. ARENA capacity check -----
    const arena = bookingArenas.find((a) => a.id === data.arenaId);
    const arenaCapacity = arena?.capacity || 1;
    const arenaOverlapCount = freshAppointments.filter(
      (a) => a.arenaId === data.arenaId && overlapsOn(a)
    ).length;
    if (arenaOverlapCount >= arenaCapacity) {
      toast({
        title: "Manej dolu",
        description: `Bu manejin kapasitesi (${arenaCapacity}) bu saat araliginda doldu. Lutfen baska manej veya saat secin.`,
        variant: "destructive",
      });
      return;
    }

    // ----- 4. TRAINER conflict check -----
    let assignedTrainerId = data.trainerId;
    const isTrainerBusy = (id: string) =>
      freshAppointments.some((a) => a.trainerId === id && overlapsOn(a));

    if (assignedTrainerId && isTrainerBusy(assignedTrainerId)) {
      toast({
        title: "Randevu olusturulamadi",
        description: "Sectiginiz antrenor artik bu saatte musait degil. Lutfen tekrar deneyin.",
        variant: "destructive",
      });
      return;
    }

    if (!assignedTrainerId) {
      const available = bookingTrainers.find((t) => !isTrainerBusy(t.id));
      if (!available) {
        toast({
          title: "Randevu olusturulamadi",
          description: "Bu saatte musait antrenor bulunmamaktadir. Lutfen farkli bir saat secin.",
          variant: "destructive",
        });
        return;
      }
      assignedTrainerId = available.id;
    }

    try {
      // Check if this horse belongs to someone else (needs owner approval)
      const selectedHorse = bookingHorses.find((h) => h.id === assignedHorseId);
      const needsOwnerApproval = !!(
        selectedHorse?.ownerId &&
        selectedHorse.ownerId !== user?.uid
      );
      const appointmentStatus = needsOwnerApproval ? "PENDING_OWNER_APPROVAL" : "PENDING";

      await addAppointment({
        riderId: user?.uid ?? "",
        horseId: assignedHorseId,
        arenaId: data.arenaId,
        trainerId: assignedTrainerId,
        date: data.date,
        startTime: data.startTime,
        endTime: data.endTime,
        durationMinutes: data.durationMinutes,
        type: data.isOwnerRide ? "OWNER_RIDE" : (data.appointmentType || "LESSON"),
        ...(data.isOwnerRide ? { subType: data.appointmentType || "LESSON" } : {}),
        ...(data.lessonCategory
          ? {
              lessonCategory: data.lessonCategory,
              ...(aptSettings.lessonCategoryPricing?.[data.lessonCategory] != null
                ? { price: aptSettings.lessonCategoryPricing[data.lessonCategory] }
                : {}),
            }
          : {}),
        notes: data.notes || "",
        status: appointmentStatus,
        ...(needsOwnerApproval ? { ownerApprovalStatus: "PENDING" } : {}),
      });
      const trainerName = bookingTrainers.find((t) => t.id === assignedTrainerId)?.displayName;
      toast({
        title: needsOwnerApproval ? "Randevu olusturuldu - Sahip onayi bekleniyor" : "Randevu oluşturuldu",
        description: needsOwnerApproval
          ? "Bu at baska bir sahibe aittir. Once at sahibinin onayi gerekecektir."
          : trainerName
            ? `Randevunuz oluşturuldu. Antrenör: ${trainerName}. Onay bekleniyor.`
            : "Randevunuz oluşturuldu. Onay bekleniyor.",
      });
    } catch (error) {
      console.error("Randevu oluşturulamadı:", error);
      toast({
        title: "Hata",
        description: "Randevu oluşturulurken bir hata oluştu.",
        variant: "destructive",
      });
    }
    setBookingOpen(false);
  };

  const handleSlotReservationSubmit = async (data: {
    arenaId: string;
    arenaName: string;
    horseId: string;
    horseName: string;
    date: string;
    startTime: string;
    endTime: string;
    companionCount: number;
    repeatWeeks: 1 | 4;
  }) => {
    if (!user?.uid) return;

    // "YYYY-MM-DD" tarihine gun ekle
    const addDays = (dateStr: string, days: number) => {
      const [y, m, d] = dateStr.split("-").map(Number);
      const dt = new Date(y, m - 1, d + days);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    };

    const baseDoc = {
      ownerId: user.uid,
      ownerName: ownerDisplayName,
      horseId: data.horseId,
      horseName: data.horseName,
      arenaId: data.arenaId,
      arenaName: data.arenaName,
      startTime: data.startTime,
      endTime: data.endTime,
      companionCount: data.companionCount,
      status: "PENDING",
    };

    try {
      if (data.repeatWeeks === 4) {
        // 4 haftalik tekrar: ayni gun/saat icin +0/+7/+14/+21 gun, ortak grup id
        const recurrenceGroupId = crypto.randomUUID();
        for (const offset of [0, 7, 14, 21]) {
          await addSlotReservation({
            ...baseDoc,
            date: addDays(data.date, offset),
            recurrenceGroupId,
          });
        }
        toast({
          title: "Kapatma talebi olusturuldu",
          description: "4 haftalik tekrarlayan rezervasyon talebi olusturuldu.",
        });
      } else {
        await addSlotReservation({
          ...baseDoc,
          date: data.date,
        });
        toast({
          title: "Kapatma talebi olusturuldu",
          description: `${data.arenaName} icin ${data.date} ${data.startTime}-${data.endTime} kapatma talebi gonderildi. Admin onayi bekleniyor.`,
        });
      }
    } catch (error) {
      console.error("Kapatma talebi olusturulamadi:", error);
      toast({
        title: "Hata",
        description: "Kapatma talebi olusturulurken bir hata olustu.",
        variant: "destructive",
      });
    }
  };

  // "Takvime Ekle": gelecek (iptal edilmemis) randevulari .ics olarak indir
  const handleExportCalendar = () => {
    const events: IcsEvent[] = [];
    for (const apt of upcomingAppointments) {
      const apptDate = toDate(apt.date) || toDate(apt.startTime);
      const startStr = (typeof apt.startTime === "string" && (apt.startTime as string).includes(":"))
        ? (apt.startTime as string)
        : apptDate ? formatTime(apptDate) : "";
      if (!apptDate || !startStr) continue;
      const [sh, sm] = startStr.split(":").map(Number);
      const start = new Date(apptDate.getFullYear(), apptDate.getMonth(), apptDate.getDate(), sh, sm);
      const endStr = (typeof apt.endTime === "string" && (apt.endTime as string).includes(":"))
        ? (apt.endTime as string)
        : "";
      let end: Date;
      if (endStr) {
        const [eh, em] = endStr.split(":").map(Number);
        end = new Date(apptDate.getFullYear(), apptDate.getMonth(), apptDate.getDate(), eh, em);
      } else {
        end = new Date(start.getTime() + ((apt.durationMinutes as number) || 60) * 60000);
      }
      const typeLabel = getAppointmentDisplayLabel(
        (apt.type as string) as AppointmentType,
        (apt.subType as string | undefined) as AppointmentType | undefined
      );
      const horseName = horseLookup[(apt.horseId as string) || ""] || "";
      const trainerName = userLookup[(apt.trainerId as string) || ""] || "";
      events.push({
        uid: apt.id as string,
        title: horseName ? `${typeLabel} - ${horseName}` : typeLabel,
        description: trainerName ? `Antrenor: ${trainerName}` : undefined,
        location: arenaLookup[(apt.arenaId as string) || ""] || undefined,
        start,
        end,
      });
    }

    if (events.length === 0) {
      toast({
        title: "Randevu bulunamadi",
        description: "Takvime eklenecek yaklasan randevunuz bulunmamaktadir.",
      });
      return;
    }

    const ics = generateIcs(events, "Randevularim");
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "randevularim.ics";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast({
      title: "Takvim dosyasi indirildi",
      description: `${events.length} randevu takvim dosyasina aktarildi.`,
    });
  };

  // "At Tercihlerim" dialogunu ac
  const handleOpenHorsePrefs = () => {
    setPreferredHorseIds(((userData?.preferredHorseIds as string[] | undefined) ?? []).slice());
    setHorsePrefOpen(true);
  };

  const toggleHorsePref = (horseId: string) => {
    setPreferredHorseIds((prev) =>
      prev.includes(horseId) ? prev.filter((id) => id !== horseId) : [...prev, horseId]
    );
  };

  const handleSaveHorsePrefs = async () => {
    const uid = (userData?.id as string) || user?.uid;
    if (!uid) return;
    setSavingHorsePrefs(true);
    try {
      await updateDoc(doc(db, "users", uid), {
        preferredHorseIds,
        updatedAt: new Date(),
      });
      toast({
        title: "Tercihler kaydedildi",
        description: "At tercihleriniz guncellendi. Tercih ettiginiz at musait oldugunda bildirim alirsiniz.",
      });
      setHorsePrefOpen(false);
    } catch (error) {
      console.error("At tercihleri kaydedilemedi:", error);
      toast({
        title: "Hata",
        description: "Tercihler kaydedilirken bir hata olustu.",
        variant: "destructive",
      });
    }
    setSavingHorsePrefs(false);
  };

  // Aktif atlar - tercih listesi icin
  const activeHorsesForPrefs = allHorses.filter((h) => (h.isActive as boolean) !== false);

  // WhatsApp destek linki
  const whatsappLink =
    aptSettings.whatsappEnabled && aptSettings.whatsappNumber
      ? `https://wa.me/${aptSettings.whatsappNumber.replace(/\D/g, "")}`
      : null;

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton
          variant="card"
          count={4}
          className="lg:grid-cols-4 sm:grid-cols-2"
        />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-8"
    >
      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarCheck className="h-6 w-6" />
            Üye Paneli
          </h1>
          <p className="text-muted-foreground mt-1">
            Derslerinizi ve üyelik bilgilerinizi görüntüleyin
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {whatsappLink && (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                variant="outline"
                onClick={() => window.open(whatsappLink, "_blank", "noopener,noreferrer")}
                className="gap-2"
              >
                <MessageCircle className="h-4 w-4 text-green-600" />
                WhatsApp Destek
              </Button>
            </motion.div>
          )}
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              variant="outline"
              onClick={handleOpenHorsePrefs}
              className="gap-2"
            >
              <Heart className="h-4 w-4" />
              At Tercihlerim
            </Button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              variant="outline"
              onClick={handleExportCalendar}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Takvime Ekle
            </Button>
          </motion.div>
          {myHorseIds.size > 0 && (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                variant="outline"
                onClick={() => setSlotReservationOpen(true)}
                className="gap-2"
              >
                <Lock className="h-4 w-4" />
                Saat Kapat
              </Button>
            </motion.div>
          )}
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              onClick={() => setBookingOpen(true)}
              className="gap-2"
            >
              <CalendarPlus className="h-4 w-4" />
              Yeni Randevu Al
            </Button>
          </motion.div>
        </div>
      </div>

      {/* BEGINNER uyeler icin on aciklama karti */}
      {riderLevel === "BEGINNER" && aptSettings.beginnerIntroText && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800"
        >
          <div className="flex items-center gap-2 mb-1">
            <Info className="h-4 w-4 shrink-0 text-blue-600" />
            <span className="font-bold">Hos Geldiniz</span>
          </div>
          <p className="ml-6">{aptSettings.beginnerIntroText}</p>
        </motion.div>
      )}

      {/* Summary Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
      >
        {summaryCards.map((card) => (
          <motion.div
            key={card.title}
            variants={cardVariants}
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <Card
              className={`border ${card.borderColor} hover:shadow-md transition-shadow`}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {card.title}
                    </p>
                    <p
                      className={`font-bold mt-1 ${card.isText ? "text-xl" : "text-3xl"}`}
                    >
                      {card.value}
                    </p>
                  </div>
                  <div className={`rounded-lg p-3 ${card.bgColor}`}>
                    <card.icon
                      className={`h-6 w-6 ${card.iconColor}`}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Owner Approval Section */}
      {ownerApprovalAppointments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <OwnerApprovalSection
            appointments={ownerApprovalAppointments}
            onApprove={handleOwnerApprove}
            onReject={handleOwnerReject}
          />
        </motion.div>
      )}

      {/* Upcoming Appointments */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5" />
              Yaklaşan Randevularım
            </CardTitle>
          </CardHeader>
          <CardContent>
            {appointmentRows.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Yaklaşan randevunuz bulunmamaktadır.
              </p>
            ) : (
              <div className="space-y-3">
                {appointmentRows.map((apt, index) => (
                  <motion.div
                    key={apt.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.05 }}
                    whileHover={{ scale: 1.01 }}
                    className="rounded-lg border p-4 transition-shadow hover:shadow-sm"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        {/* Date block */}
                        <div className="flex flex-col items-center justify-center rounded-lg bg-primary/10 px-3 py-2 min-w-[60px]">
                          <span className="text-xs text-muted-foreground">
                            {apt.day}
                          </span>
                          <span className="text-sm font-bold text-primary">
                            {apt.date.slice(0, 5)}
                          </span>
                        </div>

                        {/* Details */}
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-sm font-medium">
                              {apt.time}
                            </span>
                            <Badge
                              variant="outline"
                              className={`text-[10px] sm:text-xs min-h-[24px] flex items-center ${TYPE_COLORS[apt.type] ?? ""}`}
                            >
                              {getAppointmentDisplayLabel((apt.type as string) as AppointmentType, (apt.subType as string | undefined) as AppointmentType | undefined)}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {apt.arena}
                            </span>
                            <span className="flex items-center gap-1">
                              <Hexagon className="h-3 w-3" />
                              {apt.horse}
                            </span>
                            <span className="flex items-center gap-1">
                              <GraduationCap className="h-3 w-3" />
                              {apt.trainer}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Status + Cancel */}
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <StatusBadge status={apt.status} />
                        {(apt.status === "PENDING" ||
                          apt.status === "CONFIRMED" ||
                          apt.status === "PENDING_OWNER_APPROVAL") && (
                          <motion.div whileTap={apt.canCancel ? { scale: 0.9 } : undefined} className="flex-1 sm:flex-none">
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={!apt.canCancel}
                              className="gap-1 text-destructive hover:text-destructive hover:bg-destructive/10 w-full sm:w-auto"
                              onClick={() => apt.canCancel && handleCancelClick(apt.id)}
                              title={!apt.canCancel ? apt.cancelBlockReason : undefined}
                            >
                              <XCircle className="h-4 w-4" />
                              İptal Et
                            </Button>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Cancelled Appointments Toggle */}
      {cancelledAppointments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <label className="flex items-center gap-2 cursor-pointer text-sm text-muted-foreground mb-2">
            <input
              type="checkbox"
              checked={showCancelled}
              onChange={(e) => setShowCancelled(e.target.checked)}
              className="rounded border-gray-300"
            />
            Iptal edilenleri goster ({cancelledAppointments.length})
          </label>
          {showCancelled && (
            <Card className="border-red-200">
              <CardContent className="pt-4">
                <div className="space-y-3">
                  {cancelledAppointments.map((apt, index) => (
                    <motion.div
                      key={apt.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className="rounded-lg border border-red-200 bg-red-50 p-4"
                    >
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium line-through text-muted-foreground">
                              {apt.date} {apt.time}
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-red-100 text-red-800 border-red-200"
                            >
                              Iptal Edildi
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Hexagon className="h-3 w-3" />
                              {apt.horse}
                            </span>
                            <span className="flex items-center gap-1">
                              <GraduationCap className="h-3 w-3" />
                              {apt.trainer}
                            </span>
                          </div>
                          <div className="text-xs text-red-600 mt-1">
                            {apt.cancelledBy === "system"
                              ? "Sistem tarafindan"
                              : apt.cancelledBy === apt.riderId
                              ? "Sizin tarafinizdan"
                              : "Yonetici tarafindan"}
                            {" iptal edildi"}
                          </div>
                          {apt.cancelReason && (
                            <p className="text-xs text-muted-foreground italic mt-0.5">
                              Neden: {apt.cancelReason}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      )}

      {/* Slot Reservation Requests (horse owners only) */}
      {myHorseIds.size > 0 && mySlotReservations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.47 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Lock className="h-5 w-5" />
                Kapatma Taleplerim
                <Badge variant="outline" className="ml-2 text-xs">
                  {mySlotReservations.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mySlotReservations.map((res, index) => (
                  <motion.div
                    key={res.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.05 }}
                    className="rounded-lg border p-4 transition-shadow hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            {res.date} {res.startTime} - {res.endTime}
                          </span>
                          <StatusBadge status={res.status} />
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {res.arenaName}
                          </span>
                          <span className="flex items-center gap-1">
                            <Hexagon className="h-3 w-3" />
                            {res.horseName}
                          </span>
                          <span>
                            {res.companionCount === 0
                              ? "Tamamen ozel"
                              : `+${res.companionCount} kisi`}
                          </span>
                        </div>
                        {res.rejectionReason && (
                          <p className="text-xs text-red-600 mt-0.5">
                            Red nedeni: {res.rejectionReason}
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Chain 4: Upcoming Health Alerts */}
      {upcomingHealthAlerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="border-orange-200">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Heart className="h-5 w-5 text-orange-500" />
                Yaklaşan Sağlık Uyarıları
                <Badge variant="outline" className="ml-2 text-xs bg-orange-100 text-orange-800 border-orange-200">
                  {upcomingHealthAlerts.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {upcomingHealthAlerts.map((alert, index) => (
                  <motion.div
                    key={alert.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.55 + index * 0.05 }}
                    className={`rounded-lg border p-4 transition-shadow hover:shadow-sm ${
                      alert.isUrgent
                        ? "border-red-200 bg-red-50"
                        : "border-orange-200 bg-orange-50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full ${
                            alert.isUrgent
                              ? "bg-red-100 text-red-600"
                              : "bg-orange-100 text-orange-600"
                          }`}
                        >
                          <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">
                              {alert.horseName}
                            </p>
                            {alert.type && (
                              <Badge
                                variant="outline"
                                className="text-[10px]"
                              >
                                {alert.type}
                              </Badge>
                            )}
                          </div>
                          {alert.description && (
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {alert.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-medium">{alert.dueDate}</p>
                        <p
                          className={`text-xs ${
                            alert.isUrgent
                              ? "text-red-600 font-medium"
                              : "text-muted-foreground"
                          }`}
                        >
                          {alert.daysUntilDue === 0
                            ? "Bugün"
                            : alert.daysUntilDue === 1
                              ? "Yarın"
                              : `${alert.daysUntilDue} gün kaldı`}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Lesson History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5" />
              Ders Geçmişim
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lessonHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Henüz ders geçmişi bulunmamaktadır.
              </p>
            ) : (
              <div className="space-y-4">
                {lessonHistory.map((lesson, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.7 + index * 0.05 }}
                    className="flex flex-col md:flex-row md:items-start md:justify-between border-b pb-3 last:border-0 last:pb-0 gap-2 md:gap-0"
                  >
                    {/* Row 1 on mobile: Date badge + horse + time */}
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-semibold text-xs shrink-0">
                        {lesson.date.slice(0, 5)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {lesson.horse} - {lesson.time}
                        </p>
                        {/* Row 2 on mobile: Trainer + stars */}
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mt-0.5">
                          <span className="text-xs text-muted-foreground">
                            Antrenör: {lesson.trainer}
                          </span>
                          {lesson.rating > 0 && (
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3.5 w-3.5 ${
                                    i < Math.round(lesson.rating / 2)
                                      ? "text-yellow-400 fill-yellow-400"
                                      : "text-muted"
                                  }`}
                                />
                              ))}
                            </div>
                          )}
                        </div>
                        {/* Row 3: Notes */}
                        {lesson.note && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {lesson.note}
                          </p>
                        )}
                      </div>
                    </div>
                    {/* Row 4 on mobile: Feedback stars / button */}
                    <div className="flex items-center gap-2 shrink-0 pl-[52px] md:pl-0 mt-1 md:mt-0">
                      {lesson.hasFeedback ? (
                        <div className="flex items-center gap-0.5" title="Geri bildirim gonderildi">
                          {Array.from({ length: 5 }).map((_, i) => {
                            const fb = allTrainerFeedbacks.find(
                              (f) => (f.appointmentId as string) === lesson.appointmentId && (f.riderId as string) === user?.uid
                            );
                            const fbRating = fb ? Number(fb.rating) || 0 : 0;
                            return (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < fbRating
                                    ? "text-green-500 fill-green-500"
                                    : "text-muted"
                                }`}
                              />
                            );
                          })}
                        </div>
                      ) : lesson.appointmentId ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-xs h-7 px-2 w-full md:w-auto"
                          onClick={() => handleFeedbackClick(lesson)}
                        >
                          Geri Bildirim Ver
                        </Button>
                      ) : null}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={(v) => { if (!v) { setCancelDialogOpen(false); setCancelTarget(null); setCancelReason(""); } }}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Randevu Iptal</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Bu randevuyu iptal etmek istediginizden emin misiniz? Bu islem geri alinamaz.
          </p>
          {aptSettings.cancellationPenaltyEnabled &&
            appointmentRows.find((r) => r.id === cancelTarget)?.latePenalty && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                <p>
                  Iptal suresi gectigi icin{" "}
                  <strong>{formatCurrency(aptSettings.cancellationPenaltyAmount, { decimals: 0 })}</strong>{" "}
                  ceza uygulanacaktir.
                </p>
              </div>
            )}
          <div className="space-y-2">
            <Label htmlFor="memberCancelReason">Iptal Nedeni (Opsiyonel)</Label>
            <Textarea
              id="memberCancelReason"
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Iptal nedenini yazabilirsiniz..."
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button
              variant="outline"
              onClick={() => { setCancelDialogOpen(false); setCancelTarget(null); setCancelReason(""); }}
            >
              Vazgec
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelConfirm}
            >
              Iptal Et
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Booking Dialog */}
      <MemberBookingDialog
        open={bookingOpen}
        onOpenChange={setBookingOpen}
        onSubmit={handleBookingSubmit}
        horses={bookingHorses}
        arenas={bookingArenas}
        trainers={bookingTrainers}
        existingAppointments={bookingAppointmentsWithReservations}
        riderLevel={riderLevel}
        riderId={user?.uid}
        ownedHorseIds={myHorseIds}
        ownerPriorityWindow={aptSettings.ownerPriorityWindow}
        timeSlots={dynamicTimeSlots}
        durationOptions={dynamicDurations}
        defaultDuration={aptSettings.defaultDuration}
        memberSelectableTypes={aptSettings.memberSelectableTypes}
        levelCompatibilityMatrix={aptSettings.levelCompatibility}
        bookingLeadTimeHours={aptSettings.bookingLeadTimeHours}
        timeSlotEnd={aptSettings.timeSlotEnd}
        dailyLimitEnforcement={aptSettings.dailyLimitEnforcement}
        lessonCategoryPricing={aptSettings.lessonCategoryPricing}
        memberCanChooseHorse={aptSettings.memberCanChooseHorse}
        beginnerIntroText={aptSettings.beginnerIntroText}
        levelSelectableTypes={aptSettings.levelSelectableTypes}
        coexistenceRules={{
          blockStallionMareMix: aptSettings.blockStallionMareMix,
          levelMixPolicy: aptSettings.levelMixPolicy,
        }}
        groupRideQuota={aptSettings.groupRideQuota}
        riderLevelsById={riderLevelsById}
      />

      {/* Trainer Feedback Dialog */}
      {feedbackTarget && (
        <TrainerFeedbackDialog
          open={feedbackDialogOpen}
          onOpenChange={setFeedbackDialogOpen}
          appointmentInfo={feedbackTarget}
          onSubmit={handleFeedbackSubmit}
        />
      )}

      {/* Slot Reservation Dialog (horse owners only) */}
      {myHorseIds.size > 0 && (
        <SlotReservationDialog
          open={slotReservationOpen}
          onOpenChange={setSlotReservationOpen}
          onSubmit={handleSlotReservationSubmit}
          arenas={slotReservationArenas}
          horses={slotReservationHorses}
          ownerName={ownerDisplayName}
          timeSlots={dynamicTimeSlots}
        />
      )}

      {/* At Tercihlerim Dialog */}
      <Dialog open={horsePrefOpen} onOpenChange={setHorsePrefOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-red-500" />
              At Tercihlerim
            </DialogTitle>
            <DialogDescription>
              Tercih ettiginiz at musait oldugunda bildirim alirsiniz.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
            {activeHorsesForPrefs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                Aktif at bulunmamaktadir.
              </p>
            ) : (
              activeHorsesForPrefs.map((h) => {
                const horseId = h.id as string;
                const checked = preferredHorseIds.includes(horseId);
                return (
                  <label
                    key={horseId}
                    className="flex items-center gap-3 rounded-lg border p-3 cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleHorsePref(horseId)}
                      className="rounded border-gray-300"
                    />
                    <Hexagon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <span className="text-sm font-medium">{(h.name as string) || "-"}</span>
                      {(h.breed as string) && (
                        <p className="text-xs text-muted-foreground">{h.breed as string}</p>
                      )}
                    </div>
                  </label>
                );
              })
            )}
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button variant="outline" onClick={() => setHorsePrefOpen(false)}>
              Vazgec
            </Button>
            <Button onClick={handleSaveHorsePrefs} disabled={savingHorsePrefs} className="gap-1.5">
              <Heart className="h-4 w-4" />
              Kaydet
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
