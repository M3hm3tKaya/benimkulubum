"use client";

import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Calendar,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { CalendarView } from "@/components/calendar/calendar-view";
import { AppointmentWizard } from "@/components/appointments/appointment-wizard";
import { AppointmentDetailPopover } from "@/components/appointments/appointment-detail-popover";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { generateTimeSlots, ADMIN_SELECTABLE_TYPES } from "@benimkulubum/shared";
import type {
  Appointment,
  AppointmentType,
  Arena,
  Horse,
  User,
} from "@benimkulubum/shared";
import { useAuth } from "@/lib/auth-context";
import {
  useAppointments,
  useArenas,
  useHorses,
  useClubUsers,
  useClubMutation,
} from "@/lib/hooks/use-club-data";
import { useAppointmentSettings } from "@/lib/hooks/use-appointment-settings";
import { useUserMap, useHorseMap, useArenaMap } from "@/lib/hooks/use-entity-maps";
import { collection, getDocs } from "firebase/firestore";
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
// Helpers
// ---------------------------------------------------------------------------

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate();
  }
  return null;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isInCurrentWeek(date: Date): boolean {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return date >= monday && date <= sunday;
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function TrainerCalendarPage() {
  const { user, userData } = useAuth();
  const { toast } = useToast();
  const { data: rawAppointments, loading: appointmentsLoading } = useAppointments();
  const { data: rawArenas } = useArenas();
  const { data: rawHorses } = useHorses();
  const { data: rawUsers } = useClubUsers();
  const { addItem: addAppointment } = useClubMutation("appointments");
  const { settings: aptSettings } = useAppointmentSettings();
  const userMap = useUserMap();
  const horseMap = useHorseMap();
  const arenaMap = useArenaMap();

  const dataLoading = appointmentsLoading;

  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [wizardOpen, setWizardOpen] = useState(false);

  const dynamicTimeSlots = useMemo(
    () => generateTimeSlots(aptSettings.timeSlotStart, aptSettings.timeSlotEnd, aptSettings.timeSlotIntervalMinutes),
    [aptSettings.timeSlotStart, aptSettings.timeSlotEnd, aptSettings.timeSlotIntervalMinutes]
  );

  const dynamicDurations = useMemo(
    () => aptSettings.adminDurationOptions.map((d) => ({ value: String(d), label: `${d} dk` })),
    [aptSettings.adminDurationOptions]
  );

  const arenas = useMemo(() => rawArenas.map((a) => ({
    id: a.id as string,
    clubId: (a.clubId as string) ?? "",
    name: (a.name as string) ?? "",
    type: (a.type as any) ?? "INDOOR",
    surface: (a.surface as string) ?? "",
    dimensions: (a.dimensions as string) ?? "",
    capacity: (a.capacity as number) ?? 0,
    isActive: (a.isActive as boolean) ?? true,
    hasLighting: (a.hasLighting as boolean) ?? false,
    hasMirrors: (a.hasMirrors as boolean) ?? false,
    createdAt: new Date(),
  })) as Arena[], [rawArenas]);

  const horses: Horse[] = useMemo(() => rawHorses.map((h) => ({
    id: h.id as string,
    clubId: (h.clubId as string) ?? "",
    name: (h.name as string) ?? "",
    breed: (h.breed as string) ?? "",
    age: (h.age as number) ?? 0,
    gender: (h.gender as any) ?? "GELDING",
    color: (h.color as string) ?? "",
    level: (h.level as any) ?? "BEGINNER",
    isActive: (h.isActive as boolean) ?? true,
    ownership: (h.ownership as any) ?? "CLUB",
    ownerId: (h.ownerId as string) || undefined,
    maxDailyWorkMinutes: (h.maxDailyWorkMinutes as number) ?? 120,
    maxDailyLessons: (h.maxDailyLessons as number) ?? 3,
    createdAt: new Date(),
  })), [rawHorses]);

  const riders = useMemo(() => rawUsers.filter((u) => (u.role as string) === "MEMBER").map((u) => ({
    id: u.id as string,
    uid: (u.uid as string) ?? "",
    email: (u.email as string) ?? "",
    displayName: (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim(),
    firstName: (u.firstName as string) ?? "",
    lastName: (u.lastName as string) ?? "",
    role: "MEMBER",
    clubId: (u.clubId as string) ?? "",
    isActive: true,
    createdAt: new Date(),
  })) as User[], [rawUsers]);

  // Antrenor kendine randevu acar: trainers listesi SADECE giris yapan antrenor
  const selfTrainerId = (userData?.id as string) || user?.uid || "";

  const trainers = useMemo(() => {
    if (!selfTrainerId) return [] as User[];
    return [{
      id: selfTrainerId,
      uid: (userData?.uid as string) || user?.uid || "",
      email: userData?.email ?? "",
      displayName: userData?.displayName || `${userData?.firstName ?? ""} ${userData?.lastName ?? ""}`.trim() || "Antrenor",
      firstName: userData?.firstName ?? "",
      lastName: userData?.lastName ?? "",
      role: "TRAINER",
      clubId: userData?.clubId ?? "",
      isActive: true,
      createdAt: new Date(),
    }] as User[];
  }, [selfTrainerId, userData, user?.uid]);

  // trainerId: hem Firebase UID hem de Firestore doc ID ile eslestir
  const trainerIdSet = useMemo(() => {
    const ids = new Set<string>();
    if (user?.uid) ids.add(user.uid);
    if (userData?.id) ids.add(userData.id as string);
    return ids;
  }, [user?.uid, userData?.id]);

  // Map Firestore data to Appointment type and filter by trainer
  const trainerAppointments: Appointment[] = useMemo(() => {
    if (trainerIdSet.size === 0) return [];

    return rawAppointments
      .filter((apt) => trainerIdSet.has(apt.trainerId as string))
      .map((apt) => {
        const aptDate = toDate(apt.date) || toDate(apt.startTime) || new Date();
        const startTime = typeof apt.startTime === "string" ? apt.startTime : (() => { const d = toDate(apt.startTime); return d ? `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}` : ""; })();
        const endTime = typeof apt.endTime === "string" ? apt.endTime : (() => { const d = toDate(apt.endTime); return d ? `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}` : ""; })();

        let durationMinutes = (apt.durationMinutes as number) || 60;
        if (!apt.durationMinutes && startTime && endTime) {
          const [sh, sm] = startTime.split(":").map(Number);
          const [eh, em] = endTime.split(":").map(Number);
          durationMinutes = (eh * 60 + em) - (sh * 60 + sm);
        }

        return {
          id: apt.id as string,
          clubId: (apt.clubId as string) || "",
          type: (apt.type as string) || "LESSON",
          status: (apt.status as string) || "PENDING",
          date: aptDate,
          startTime: startTime.slice(0, 5),
          endTime: endTime.slice(0, 5),
          durationMinutes,
          arenaId: (apt.arenaId as string) || "",
          arenaName: arenaMap[apt.arenaId as string] || "",
          horseId: (apt.horseId as string) || "",
          horseName: horseMap[apt.horseId as string] || "",
          riderId: (apt.riderId as string) || "",
          riderName: userMap[apt.riderId as string] || "",
          trainerId: (apt.trainerId as string) || "",
          trainerName: userMap[apt.trainerId as string] || "",
          lessonNumber: (apt.lessonNumber as number) || undefined,
          totalLessons: (apt.totalLessons as number) || undefined,
          notes: (apt.notes as string) || undefined,
          createdAt: toDate(apt.createdAt) || new Date(),
        } as Appointment;
      });
  }, [rawAppointments, trainerIdSet, horseMap, userMap, arenaMap]);

  const today = new Date();

  // Stats
  const todayLessons = useMemo(
    () =>
      trainerAppointments.filter(
        (a) =>
          isSameDay(new Date(a.date), today) && a.status !== "CANCELLED"
      ).length,
    [trainerAppointments]
  );

  const weekLessons = useMemo(
    () =>
      trainerAppointments.filter(
        (a) =>
          isInCurrentWeek(new Date(a.date)) && a.status !== "CANCELLED"
      ).length,
    [trainerAppointments]
  );

  const completedLessons = useMemo(
    () =>
      trainerAppointments.filter((a) => a.status === "COMPLETED").length,
    [trainerAppointments]
  );

  const handleAppointmentClick = (apt: Appointment) => {
    setSelectedAppointment(apt);
    setPopoverOpen(true);
  };

  // Wizard'in cakisma on-kontrolleri icin kulubun TUM randevulari (sadece antrenorunkiler degil)
  const allAppointments: Appointment[] = useMemo(
    () =>
      rawAppointments.map((a) => ({
        id: a.id as string,
        clubId: (a.clubId as string) ?? "",
        riderId: (a.riderId as string) ?? "",
        trainerId: (a.trainerId as string) ?? "",
        horseId: (a.horseId as string) ?? "",
        arenaId: (a.arenaId as string) ?? "",
        type: (a.type as AppointmentType) ?? "LESSON",
        subType: (a.subType as AppointmentType | undefined) ?? undefined,
        status: (a.status as Appointment["status"]) ?? "PENDING",
        date: toDate(a.date) || new Date(),
        startTime: typeof a.startTime === "string" ? (a.startTime as string).slice(0, 5) : "",
        endTime: typeof a.endTime === "string" ? (a.endTime as string).slice(0, 5) : "",
        durationMinutes: (a.durationMinutes as number) ?? 45,
        notes: (a.notes as string) ?? "",
        createdAt: toDate(a.createdAt) || new Date(),
      })) as Appointment[],
    [rawAppointments]
  );

  const handleWizardSubmit = useCallback(
    async (data: any) => {
      const rider = riders.find((r) => r.id === data.riderId);
      const horse = horses.find((h) => h.id === data.horseId);

      const endTime = (() => {
        const [h, m] = data.startTime.split(":").map(Number);
        const total = h * 60 + m + parseInt(data.duration);
        return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
      })();

      // Sahip binisi tespiti: binici kendi atina biniyor
      const isOwnerRide = !!horse?.ownerId && !!rider && (horse.ownerId === rider.id || horse.ownerId === rider.uid);

      const dateStrIn = (() => {
        if (data.date instanceof Date) {
          const y = data.date.getFullYear();
          const m = String(data.date.getMonth() + 1).padStart(2, "0");
          const day = String(data.date.getDate()).padStart(2, "0");
          return `${y}-${m}-${day}`;
        }
        return String(data.date || "");
      })();

      // ----- Taze veri ile son kontrol zinciri -----
      const clubId = (userData?.clubId as string) || "";
      let freshAppts: Array<{ id: string; date: string; startTime: string; endTime: string; horseId: string; riderId: string; trainerId: string; arenaId: string; status: string }> = [];
      if (clubId) {
        try {
          const snap = await getDocs(collection(db, "clubs", clubId, "appointments"));
          freshAppts = snap.docs
            .map((d) => {
              const a = d.data() as Record<string, unknown>;
              const rawDate = a.date;
              const apptDate = toDate(rawDate);
              const dateStr = (typeof rawDate === "string" && rawDate.includes("-"))
                ? rawDate
                : apptDate
                  ? `${apptDate.getFullYear()}-${String(apptDate.getMonth() + 1).padStart(2, "0")}-${String(apptDate.getDate()).padStart(2, "0")}`
                  : "";
              return {
                id: d.id,
                date: dateStr,
                startTime: typeof a.startTime === "string" ? (a.startTime as string) : "",
                endTime: typeof a.endTime === "string" ? (a.endTime as string) : "",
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
        }
      }

      const overlapsOn = (a: { date: string; startTime: string; endTime: string }) =>
        a.date === dateStrIn && a.startTime < endTime && data.startTime < a.endTime;

      // 1. At cakismasi
      const horseConflict = freshAppts.find((a) => a.horseId === data.horseId && overlapsOn(a));
      if (horseConflict) {
        toast({ title: "At musait degil", description: `Secilen at bu saatte dolu (${horseConflict.startTime}-${horseConflict.endTime}).`, variant: "destructive" });
        return;
      }

      // 2. Binici cakismasi
      const riderConflict = freshAppts.find((a) => a.riderId === data.riderId && overlapsOn(a));
      if (riderConflict) {
        toast({ title: "Binicinin zaten randevusu var", description: `Bu binicinin bu saatte zaten randevusu var (${riderConflict.startTime}-${riderConflict.endTime}).`, variant: "destructive" });
        return;
      }

      // 3. Manej kapasitesi
      const arenaObj = arenas.find((a) => a.id === data.arenaId);
      const arenaCapacity = arenaObj?.capacity || 1;
      const arenaOverlapCount = freshAppts.filter((a) => a.arenaId === data.arenaId && overlapsOn(a)).length;
      if (arenaOverlapCount >= arenaCapacity) {
        toast({ title: "Manej dolu", description: `Bu manej bu saat araliginda kapasitesini (${arenaCapacity}) doldurmus.`, variant: "destructive" });
        return;
      }

      // 4. Antrenorun kendi cakismasi (randevu her zaman kendisine acilir)
      const trainerConflict = freshAppts.find((a) => trainerIdSet.has(a.trainerId) && overlapsOn(a));
      if (trainerConflict) {
        toast({ title: "Bu saatte randevunuz var", description: `Bu saat araliginda zaten bir randevunuz bulunuyor (${trainerConflict.startTime}-${trainerConflict.endTime}).`, variant: "destructive" });
        return;
      }

      // At baskasinin sahip ati ise sahip onayi gerekir
      const needsOwnerApproval = !!(
        horse?.ownerId &&
        rider &&
        horse.ownerId !== rider.id &&
        horse.ownerId !== rider.uid
      );

      const payload: Record<string, unknown> = {
        type: isOwnerRide ? ("OWNER_RIDE" as AppointmentType) : (data.appointmentType as AppointmentType),
        ...(isOwnerRide ? { subType: data.appointmentType as AppointmentType } : {}),
        date: data.date,
        startTime: data.startTime,
        endTime,
        durationMinutes: parseInt(data.duration),
        arenaId: data.arenaId,
        horseId: data.horseId,
        riderId: data.riderId,
        trainerId: selfTrainerId,
        notes: data.notes || "",
        ...(data.lessonCategory ? { lessonCategory: data.lessonCategory } : {}),
        ...(data.trainerInstruction ? { trainerInstruction: data.trainerInstruction } : {}),
      };

      // Fiyat: form verisinde varsa onu, yoksa ders kategorisi fiyatlandirmasindan tur
      const price = data.price != null
        ? data.price
        : data.lessonCategory
          ? aptSettings.lessonCategoryPricing?.[data.lessonCategory as keyof typeof aptSettings.lessonCategoryPricing]
          : undefined;
      if (price != null) payload.price = price;

      try {
        await addAppointment({
          ...payload,
          status: needsOwnerApproval ? "PENDING_OWNER_APPROVAL" : "PENDING",
          ...(needsOwnerApproval ? { ownerApprovalStatus: "PENDING" } : {}),
        });
        toast({
          title: needsOwnerApproval ? "Randevu olusturuldu - Sahip onayi bekleniyor" : "Randevu olusturuldu",
          description: needsOwnerApproval
            ? `${rider?.displayName} icin randevu olusturuldu. At sahibinin onayi bekleniyor.`
            : `${rider?.displayName} icin yeni randevu olusturuldu.`,
        });
      } catch (err) {
        console.error("Randevu olusturulurken hata:", err);
        toast({
          title: "Hata",
          description: "Randevu olusturulurken bir hata olustu.",
          variant: "destructive",
        });
      }
    },
    [riders, horses, arenas, userData, selfTrainerId, trainerIdSet, addAppointment, toast, aptSettings.lessonCategoryPricing]
  );

  const summaryCards = [
    {
      title: "Bugünün Dersleri",
      value: todayLessons,
      icon: BookOpen,
      bgColor: "bg-blue-500/10",
      iconColor: "text-blue-500",
      borderColor: "border-blue-500/20",
    },
    {
      title: "Bu Haftanın Dersleri",
      value: weekLessons,
      icon: CalendarCheck,
      bgColor: "bg-green-500/10",
      iconColor: "text-green-500",
      borderColor: "border-green-500/20",
    },
    {
      title: "Tamamlanan",
      value: completedLessons,
      icon: CheckCircle2,
      bgColor: "bg-purple-500/10",
      iconColor: "text-purple-500",
      borderColor: "border-purple-500/20",
    },
  ];

  if (dataLoading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton
          variant="card"
          count={3}
          className="lg:grid-cols-3 sm:grid-cols-3"
        />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Title */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="h-6 w-6" />
            Takvim
          </h1>
          <p className="text-muted-foreground mt-1">
            Ders programınızı ve randevularınızı görüntüleyin
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button className="gap-1.5" onClick={() => setWizardOpen(true)}>
            <Plus className="h-4 w-4" />
            Yeni Randevu
          </Button>
        </motion.div>
      </div>

      {/* Summary Stats */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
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
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {card.title}
                    </p>
                    <p className="text-3xl font-bold mt-1">{card.value}</p>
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

      {/* Calendar View */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <CalendarView
          appointments={trainerAppointments}
          onAppointmentClick={handleAppointmentClick}
        />
      </motion.div>

      {/* Appointment Detail Popover (read-only, no edit/cancel/confirm actions) */}
      <AppointmentDetailPopover
        appointment={selectedAppointment}
        open={popoverOpen}
        onClose={() => {
          setPopoverOpen(false);
          setSelectedAppointment(null);
        }}
      />

      {/* Appointment Wizard (antrenor kendine randevu acar) */}
      <AppointmentWizard
        open={wizardOpen}
        onOpenChange={setWizardOpen}
        onSubmit={handleWizardSubmit}
        arenas={arenas}
        horses={horses}
        riders={riders}
        trainers={trainers}
        existingAppointments={allAppointments}
        ownerPriorityWindow={aptSettings.ownerPriorityWindow}
        timeSlots={dynamicTimeSlots}
        durationOptions={dynamicDurations}
        defaultDuration={aptSettings.defaultDuration}
        memberSelectableTypes={ADMIN_SELECTABLE_TYPES}
        levelCompatibilityMatrix={aptSettings.levelCompatibility}
        bookingLeadTimeHours={aptSettings.bookingLeadTimeHours}
        timeSlotEnd={aptSettings.timeSlotEnd}
        dailyLimitEnforcement={aptSettings.dailyLimitEnforcement}
        lessonCategoryPricing={aptSettings.lessonCategoryPricing}
        defaultWizardMode={aptSettings.defaultWizardMode}
        coexistenceRules={{
          blockStallionMareMix: aptSettings.blockStallionMareMix,
          levelMixPolicy: aptSettings.levelMixPolicy,
        }}
        groupRideQuota={aptSettings.groupRideQuota}
        levelSelectableTypes={aptSettings.levelSelectableTypes}
      />
    </motion.div>
  );
}
