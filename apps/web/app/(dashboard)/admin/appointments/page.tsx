"use client";

import { useState, useMemo, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { motion } from "framer-motion";
import { CalendarCheck, Plus, Filter, Loader2, Lock, Check, X, ChevronDown, ChevronUp, Clock, MapPin, Users } from "lucide-react";
import { useAppointments, useArenas, useHorses, useClubUsers, useClubMutation, useSlotReservations } from "@/lib/hooks/use-club-data";
import { useAppointmentSettings } from "@/lib/hooks/use-appointment-settings";
import { generateTimeSlots, SLOT_RESERVATION_STATUS_LABELS, ADMIN_SELECTABLE_TYPES } from "@benimkulubum/shared";
import type { SlotReservationStatus } from "@benimkulubum/shared";
import { useUserMap, useHorseMap, useArenaMap } from "@/lib/hooks/use-entity-maps";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { CalendarView } from "@/components/calendar/calendar-view";
import { AppointmentWizard } from "@/components/appointments/appointment-wizard";
import { AppointmentDetailPopover } from "@/components/appointments/appointment-detail-popover";
import { cn } from "@/lib/utils";
import { toSafeDate } from "@/lib/date-utils";
import { collection, getDocs } from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";
import type {
  Appointment,
  Arena,
  Horse,
  User,
  AppointmentType,
  AppointmentStatus,
  LessonCategory,
} from "@benimkulubum/shared";

function toTimeStr(val: unknown): string {
  if (typeof val === "string") return val;
  const d = toSafeDate(val);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function AdminAppointmentsPage() {
  const { user, userData } = useAuth();
  const { toast } = useToast();
  const { data: rawAppointments, loading: aptsLoading } = useAppointments();
  const { data: rawArenas } = useArenas();
  const { data: rawHorses } = useHorses();
  const { data: rawUsers } = useClubUsers();
  const { addItem: addAppointment, updateItem: updateAppointment } = useClubMutation("appointments");
  const { addItem: addTask } = useClubMutation("tasks");
  const { data: rawSlotReservations } = useSlotReservations();
  const { updateItem: updateSlotReservation } = useClubMutation("slotReservations");
  const { settings: aptSettings } = useAppointmentSettings();
  const userMap = useUserMap();
  const horseMap = useHorseMap();
  const arenaMap = useArenaMap();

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
    gender: (h.gender as any) ?? "gelding",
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
    riderLevel: (u.riderLevel as any) || undefined,
    phone: (u.phone as string) || undefined,
    isActive: true,
    createdAt: new Date(),
  })) as User[], [rawUsers]);

  const trainers = useMemo(() => rawUsers.filter((u) => (u.role as string) === "TRAINER").map((u) => ({
    id: u.id as string,
    uid: (u.uid as string) ?? "",
    email: (u.email as string) ?? "",
    displayName: (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim(),
    firstName: (u.firstName as string) ?? "",
    lastName: (u.lastName as string) ?? "",
    role: "TRAINER",
    clubId: (u.clubId as string) ?? "",
    isActive: true,
    createdAt: new Date(),
  })) as User[], [rawUsers]);

  const appointments = useMemo(() => rawAppointments.map((a) => ({
    id: a.id as string,
    clubId: (a.clubId as string) ?? "",
    riderId: (a.riderId as string) ?? "",
    trainerId: (a.trainerId as string) ?? "",
    horseId: (a.horseId as string) ?? "",
    arenaId: (a.arenaId as string) ?? "",
    type: (a.type as AppointmentType) ?? "LESSON",
    subType: (a.subType as AppointmentType | undefined) ?? undefined,
    status: (a.status as AppointmentStatus) ?? "SCHEDULED",
    date: a.date ? ((a.date as any).toDate?.() ?? new Date(a.date as string)) : new Date(),
    startTime: toTimeStr(a.startTime),
    endTime: toTimeStr(a.endTime),
    durationMinutes: (a.durationMinutes as number) ?? 45,
    notes: (a.notes as string) ?? "",
    lessonCategory: (a.lessonCategory as LessonCategory | undefined) || undefined,
    price: typeof a.price === "number" ? (a.price as number) : undefined,
    trainerInstruction: (a.trainerInstruction as string) || undefined,
    arenaName: arenaMap[(a.arenaId as string) ?? ""] ?? "",
    horseName: horseMap[(a.horseId as string) ?? ""] ?? "",
    riderName: userMap[(a.riderId as string) ?? ""] ?? "",
    trainerName: userMap[(a.trainerId as string) ?? ""] ?? "",
    createdAt: a.createdAt ? ((a.createdAt as any).toDate?.() ?? new Date(a.createdAt as string)) : new Date(),
    cancelReason: (a.cancelReason as string) || undefined,
    cancelledBy: (a.cancelledBy as string) || undefined,
    cancelledAt: a.cancelledAt ? ((a.cancelledAt as any).toDate?.() ?? new Date(a.cancelledAt as string)) : undefined,
  })) as Appointment[], [rawAppointments, userMap, horseMap, arenaMap]);

  const [wizardOpen, setWizardOpen] = useState(false);
  const [selectedArenaId, setSelectedArenaId] = useState<string>("all");
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [slotReservationsOpen, setSlotReservationsOpen] = useState(true);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Slot reservations data
  const slotReservations = useMemo(() =>
    rawSlotReservations.map((r) => ({
      id: r.id as string,
      ownerId: (r.ownerId as string) || "",
      ownerName: (r.ownerName as string) || "-",
      horseId: (r.horseId as string) || "",
      horseName: (r.horseName as string) || "-",
      arenaId: (r.arenaId as string) || "",
      arenaName: (r.arenaName as string) || "-",
      date: (r.date as string) || "-",
      startTime: (r.startTime as string) || "-",
      endTime: (r.endTime as string) || "-",
      companionCount: (r.companionCount as number) ?? 0,
      status: (r.status as string) || "PENDING",
      rejectionReason: (r.rejectionReason as string) || undefined,
    })),
    [rawSlotReservations]
  );

  const pendingReservations = useMemo(
    () => slotReservations.filter((r) => r.status === "PENDING"),
    [slotReservations]
  );

  const nonPendingReservations = useMemo(
    () => slotReservations.filter((r) => r.status !== "PENDING"),
    [slotReservations]
  );

  // APPROVED slot reservations as synthetic appointments so the wizard's
  // availability logic treats those slots as occupied
  const reservationAppointments = useMemo(() =>
    slotReservations
      .filter((r) => r.status === "APPROVED" && /^\d{4}-\d{2}-\d{2}$/.test(r.date))
      .map((r) => {
        const [sh, sm] = (r.startTime || "00:00").split(":").map(Number);
        const [eh, em] = (r.endTime || "00:00").split(":").map(Number);
        const durationMinutes = Math.max(0, eh * 60 + em - (sh * 60 + sm));
        return {
          id: `resv_${r.id}`,
          clubId: "",
          arenaId: r.arenaId,
          horseId: r.horseId,
          riderId: r.ownerId,
          trainerId: "",
          date: new Date(`${r.date}T00:00:00`),
          startTime: r.startTime,
          endTime: r.endTime,
          durationMinutes,
          type: "OWNER_RIDE" as AppointmentType,
          status: "CONFIRMED" as AppointmentStatus,
          notes: "",
          createdAt: new Date(),
        } as Appointment;
      }),
    [slotReservations]
  );

  const wizardAppointments = useMemo(
    () => [...appointments, ...reservationAppointments],
    [appointments, reservationAppointments]
  );

  // Phone number of the selected appointment's rider (for WhatsApp notify)
  const selectedRiderPhone = useMemo(() => {
    if (!selectedAppointment?.riderId) return undefined;
    const u = rawUsers.find((x) => (x.id as string) === selectedAppointment.riderId);
    return (u?.phone as string) || undefined;
  }, [rawUsers, selectedAppointment]);

  const handleApproveReservation = useCallback(
    async (id: string) => {
      try {
        await updateSlotReservation(id, {
          status: "APPROVED",
          approvedBy: user?.uid || "admin",
          approvedAt: new Date(),
        });
        toast({
          title: "Kapatma talebi onaylandi",
          description: "Saat kapatma talebi basariyla onaylandi.",
        });
      } catch (err) {
        console.error("Kapatma talebi onaylanirken hata:", err);
        toast({
          title: "Hata",
          description: "Kapatma talebi onaylanirken bir hata olustu.",
          variant: "destructive",
        });
      }
    },
    [updateSlotReservation, user, toast]
  );

  const handleRejectReservation = useCallback(
    async () => {
      if (!rejectTarget) return;
      try {
        const trimmedReason = rejectionReason.trim();
        await updateSlotReservation(rejectTarget, {
          status: "REJECTED",
          ...(trimmedReason ? { rejectionReason: trimmedReason } : {}),
        });
        toast({
          title: "Kapatma talebi reddedildi",
          description: "Saat kapatma talebi reddedildi.",
        });
      } catch (err) {
        console.error("Kapatma talebi reddedilirken hata:", err);
        toast({
          title: "Hata",
          description: "Kapatma talebi reddedilirken bir hata olustu.",
          variant: "destructive",
        });
      }
      setRejectDialogOpen(false);
      setRejectTarget(null);
      setRejectionReason("");
    },
    [rejectTarget, rejectionReason, updateSlotReservation, toast]
  );

  const handleAppointmentClick = useCallback((apt: Appointment) => {
    setSelectedAppointment(apt);
    setDetailOpen(true);
  }, []);

  const handleCloseDetail = useCallback(() => {
    setDetailOpen(false);
    setSelectedAppointment(null);
  }, []);

  const handleConfirm = useCallback(
    async (apt: Appointment) => {
      try {
        await updateAppointment(apt.id, { status: "CONFIRMED" as AppointmentStatus });

        // Auto-create 3 groom tasks for this appointment
        try {
          const aptDate = apt.date instanceof Date
            ? apt.date
            : (apt.date && typeof apt.date === "object" && "toDate" in apt.date)
              ? (apt.date as { toDate: () => Date }).toDate()
              : new Date(apt.date as string);
          const startTimeStr = typeof apt.startTime === "string" ? apt.startTime : "09:00";
          const endTimeStr = typeof apt.endTime === "string" ? apt.endTime : "10:00";
          const buildTime = (timeStr: string, offsetMin: number): Date => {
            const base = new Date(aptDate);
            const [h, m] = timeStr.split(":").map(Number);
            base.setHours(h, m, 0, 0);
            base.setMinutes(base.getMinutes() + offsetMin);
            return base;
          };
          const horseName = horseMap[apt.horseId] || "At";
          const riderName = userMap[apt.riderId] || "Binici";

          const taskBase = {
            appointmentId: apt.id,
            horseId: apt.horseId,
            horseName,
            riderName,
            arenaId: apt.arenaId,
            status: "PENDING",
            assigneeId: "",
          };

          await addTask({
            ...taskBase,
            type: "GROOMING",
            title: `Timarlik - ${horseName}`,
            scheduledAt: buildTime(startTimeStr, -45),
            checklist: [
              { item: "Tirasi kontrol et", done: false },
              { item: "Toynaklari temizle", done: false },
              { item: "Yele ve kuyrugu tara", done: false },
              { item: "Vucut firsala", done: false },
            ],
          });
          await addTask({
            ...taskBase,
            type: "TACK_UP",
            title: `Takim - ${horseName}`,
            scheduledAt: buildTime(startTimeStr, -20),
            checklist: [
              { item: "Eyeri yerlesstir", done: false },
              { item: "Basligi tak", done: false },
              { item: "Ozengi boyunu ayarla", done: false },
              { item: "Kolan sikiligin kontrol et", done: false },
            ],
          });
          await addTask({
            ...taskBase,
            type: "COOL_DOWN",
            title: `Sogutma - ${horseName}`,
            scheduledAt: buildTime(endTimeStr, 0),
            checklist: [
              { item: "Eyeri cikar", done: false },
              { item: "Teri sil", done: false },
              { item: "Su ver", done: false },
              { item: "Bacaklari kontrol et", done: false },
              { item: "Boksina gotur", done: false },
            ],
          });
        } catch (taskErr) {
          console.error("Seyis gorevleri olusturulamadi:", taskErr);
        }

        setDetailOpen(false);
        toast({
          title: "Randevu onaylandi",
          description: `${userMap[apt.riderId] || "—"} - ${horseMap[apt.horseId] || "—"} randevusu onaylandi, seyis gorevleri olusturuldu.`,
        });
      } catch (err) {
        console.error("Randevu onaylanirken hata:", err);
        toast({
          title: "Hata",
          description: "Randevu onaylanirken bir hata olustu.",
          variant: "destructive",
        });
      }
    },
    [toast, updateAppointment, addTask, userMap, horseMap]
  );

  const handleCancel = useCallback(
    (apt: Appointment) => {
      setCancelTarget(apt);
      setCancelReason("");
      setCancelDialogOpen(true);
      setDetailOpen(false);
    },
    []
  );

  const handleCancelConfirm = useCallback(
    async () => {
      if (!cancelTarget) return;
      try {
        const trimmedReason = cancelReason.trim();
        await updateAppointment(cancelTarget.id, {
          status: "CANCELLED" as AppointmentStatus,
          ...(trimmedReason ? { cancelReason: trimmedReason } : {}),
          cancelledBy: user?.uid || "admin",
          cancelledAt: new Date(),
        });
        toast({
          title: "Randevu iptal edildi",
          description: `${userMap[cancelTarget.riderId] || "—"} - ${horseMap[cancelTarget.horseId] || "—"} randevusu iptal edildi.`,
        });
      } catch (err) {
        console.error("Randevu iptal edilirken hata:", err);
        toast({
          title: "Hata",
          description: "Randevu iptal edilirken bir hata olustu.",
          variant: "destructive",
        });
      }
      setCancelDialogOpen(false);
      setCancelTarget(null);
      setCancelReason("");
    },
    [cancelTarget, cancelReason, toast, updateAppointment, userMap, horseMap, user]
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

      // Detect owner ride: rider is using their own horse
      const isOwnerRide = !!horse?.ownerId && !!rider && (horse.ownerId === rider.id || horse.ownerId === rider.uid);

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
        trainerId: data.trainerId || "",
        notes: data.notes || "",
        // Only write when filled - avoids clearing fields on edit
        ...(data.lessonCategory
          ? {
              lessonCategory: data.lessonCategory,
              ...(aptSettings.lessonCategoryPricing?.[data.lessonCategory as LessonCategory] != null
                ? { price: aptSettings.lessonCategoryPricing[data.lessonCategory as LessonCategory] }
                : {}),
            }
          : {}),
        ...(typeof data.trainerInstruction === "string" && data.trainerInstruction.trim()
          ? { trainerInstruction: data.trainerInstruction.trim() }
          : {}),
      };

      // ----- Fetch fresh data and check conflicts (only for new appointments) -----
      const clubId = (userData?.clubId as string) || "";
      const excludeId = editingAppointment?.id;
      const dateStrIn = (() => {
        if (data.date instanceof Date) {
          const y = data.date.getFullYear();
          const m = String(data.date.getMonth() + 1).padStart(2, "0");
          const day = String(data.date.getDate()).padStart(2, "0");
          return `${y}-${m}-${day}`;
        }
        return String(data.date || "");
      })();

      let freshAppts: Array<{ id: string; date: string; startTime: string; endTime: string; horseId: string; riderId: string; trainerId: string; arenaId: string; status: string }> = [];
      if (clubId) {
        try {
          const snap = await getDocs(collection(db, "clubs", clubId, "appointments"));
          freshAppts = snap.docs
            .map((d) => {
              const a = d.data() as Record<string, unknown>;
              let apptDate: Date | null = null;
              const rawDate = a.date;
              if (rawDate instanceof Date) apptDate = rawDate;
              else if (rawDate && typeof rawDate === "object" && "toDate" in rawDate) {
                apptDate = (rawDate as { toDate: () => Date }).toDate();
              } else if (typeof rawDate === "string" || typeof rawDate === "number") {
                apptDate = new Date(rawDate);
              }
              const dateStr = (typeof rawDate === "string" && (rawDate as string).includes("-"))
                ? (rawDate as string)
                : apptDate
                  ? `${apptDate.getFullYear()}-${String(apptDate.getMonth() + 1).padStart(2, "0")}-${String(apptDate.getDate()).padStart(2, "0")}`
                  : "";
              return {
                id: d.id,
                date: dateStr,
                startTime: (typeof a.startTime === "string") ? (a.startTime as string) : "",
                endTime: (typeof a.endTime === "string") ? (a.endTime as string) : "",
                horseId: (a.horseId as string) || "",
                riderId: (a.riderId as string) || "",
                trainerId: (a.trainerId as string) || "",
                arenaId: (a.arenaId as string) || "",
                status: (a.status as string) || "PENDING",
              };
            })
            .filter((a) => a.status !== "CANCELLED")
            .filter((a) => a.id !== excludeId); // exclude self when editing
        } catch (e) {
          console.error("Taze randevu verisi cekilemedi:", e);
        }
      }

      // Include APPROVED slot reservations so a new appointment cannot be
      // written over a reserved slot
      const approvedReservationSlots = slotReservations
        .filter((r) => r.status === "APPROVED" && /^\d{4}-\d{2}-\d{2}$/.test(r.date))
        .map((r) => ({
          id: `resv_${r.id}`,
          date: r.date,
          startTime: r.startTime,
          endTime: r.endTime,
          horseId: r.horseId,
          riderId: r.ownerId,
          trainerId: "",
          arenaId: r.arenaId,
          status: "CONFIRMED",
        }));
      freshAppts = freshAppts.concat(approvedReservationSlots);

      const overlapsOn = (a: { date: string; startTime: string; endTime: string }) =>
        a.date === dateStrIn && a.startTime < endTime && data.startTime < a.endTime;

      // 1. Horse conflict
      const horseConflict = freshAppts.find((a) => a.horseId === data.horseId && overlapsOn(a));
      if (horseConflict) {
        toast({ title: "At musait degil", description: `Secilen at bu saatte dolu (${horseConflict.startTime}-${horseConflict.endTime}).`, variant: "destructive" });
        return;
      }

      // 2. Rider conflict
      const riderConflict = freshAppts.find((a) => a.riderId === data.riderId && overlapsOn(a));
      if (riderConflict) {
        toast({ title: "Binicinin zaten randevusu var", description: `Bu binicinin bu saatte zaten randevusu var (${riderConflict.startTime}-${riderConflict.endTime}).`, variant: "destructive" });
        return;
      }

      // 3. Arena capacity
      const arenaObj = arenas.find((a) => a.id === data.arenaId);
      const arenaCapacity = arenaObj?.capacity || 1;
      const arenaOverlapCount = freshAppts.filter((a) => a.arenaId === data.arenaId && overlapsOn(a)).length;
      if (arenaOverlapCount >= arenaCapacity) {
        toast({ title: "Manej dolu", description: `Bu manej bu saat araliginda kapasitesini (${arenaCapacity}) doldurmus.`, variant: "destructive" });
        return;
      }

      // 4. Trainer conflict (if trainer selected)
      if (data.trainerId) {
        const trainerConflict = freshAppts.find((a) => a.trainerId === data.trainerId && overlapsOn(a));
        if (trainerConflict) {
          toast({ title: "Antrenor musait degil", description: `Sectiginiz antrenor bu saatte dolu (${trainerConflict.startTime}-${trainerConflict.endTime}).`, variant: "destructive" });
          return;
        }
      }

      if (editingAppointment) {
        try {
          await updateAppointment(editingAppointment.id, payload);
          toast({
            title: "Randevu guncellendi",
            description: `${rider?.displayName} randevusu basariyla guncellendi.`,
          });
        } catch (err) {
          console.error("Randevu guncellenirken hata:", err);
          toast({
            title: "Hata",
            description: "Randevu guncellenirken bir hata olustu.",
            variant: "destructive",
          });
        } finally {
          setEditingAppointment(null);
        }
      } else {
        // Check if horse has an owner that is not the rider (needs owner approval)
        const needsOwnerApproval = !!(
          horse?.ownerId &&
          rider &&
          horse.ownerId !== rider.id &&
          horse.ownerId !== rider.uid
        );
        const appointmentStatus = needsOwnerApproval ? "PENDING_OWNER_APPROVAL" : "PENDING";
        try {
          await addAppointment({
            ...payload,
            status: appointmentStatus,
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
      }
    },
    [toast, riders, horses, arenas, addAppointment, updateAppointment, editingAppointment, userData, aptSettings, slotReservations]
  );

  if (aptsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <motion.h1
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 text-2xl font-bold"
        >
          <CalendarCheck className="h-6 w-6" />
          Randevu Yonetimi
        </motion.h1>

        <div className="flex items-center gap-3">
          {/* Arena Filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={selectedArenaId} onValueChange={setSelectedArenaId}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Manej Filtrele" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tum Manejler</SelectItem>
                {arenas.map((arena) => (
                  <SelectItem key={arena.id} value={arena.id}>
                    {arena.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* New Appointment Button */}
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button className="gap-1.5" onClick={() => setWizardOpen(true)}>
              <Plus className="h-4 w-4" />
              Yeni Randevu
            </Button>
          </motion.div>
        </div>
      </div>

      {/* Calendar */}
      <CalendarView
        appointments={appointments}
        onAppointmentClick={handleAppointmentClick}
        arenas={arenas}
        selectedArenaId={selectedArenaId}
      />

      {/* Slot Reservation Requests */}
      {slotReservations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader
              className="cursor-pointer"
              onClick={() => setSlotReservationsOpen(!slotReservationsOpen)}
            >
              <CardTitle className="flex items-center justify-between text-lg">
                <div className="flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  Kapatma Talepleri
                  {pendingReservations.length > 0 && (
                    <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200 ml-2">
                      {pendingReservations.length} bekleyen
                    </Badge>
                  )}
                </div>
                {slotReservationsOpen ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </CardTitle>
            </CardHeader>
            {slotReservationsOpen && (
              <CardContent>
                {slotReservations.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Kapatma talebi bulunmamaktadir.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {/* Pending reservations first */}
                    {pendingReservations.map((res) => (
                      <div
                        key={res.id}
                        className="rounded-lg border border-yellow-200 bg-yellow-50 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold">
                                {res.ownerName}
                              </span>
                              <StatusBadge status={res.status} />
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {res.date} {res.startTime} - {res.endTime}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {res.arenaName}
                              </span>
                              <span>At: {res.horseName}</span>
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {res.companionCount === 0
                                  ? "Tamamen ozel"
                                  : `+${res.companionCount} kisi`}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1 text-green-700 border-green-300 hover:bg-green-50"
                              onClick={() => handleApproveReservation(res.id)}
                            >
                              <Check className="h-4 w-4" />
                              Onayla
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1 text-red-700 border-red-300 hover:bg-red-50"
                              onClick={() => {
                                setRejectTarget(res.id);
                                setRejectionReason("");
                                setRejectDialogOpen(true);
                              }}
                            >
                              <X className="h-4 w-4" />
                              Reddet
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Non-pending reservations */}
                    {nonPendingReservations.map((res) => (
                      <div
                        key={res.id}
                        className="rounded-lg border p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">
                                {res.ownerName}
                              </span>
                              <StatusBadge status={res.status} />
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {res.date} {res.startTime} - {res.endTime}
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {res.arenaName}
                              </span>
                              <span>At: {res.horseName}</span>
                              <span className="flex items-center gap-1">
                                <Users className="h-3 w-3" />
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
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            )}
          </Card>
        </motion.div>
      )}

      {/* Reject Slot Reservation Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={(v) => { if (!v) { setRejectDialogOpen(false); setRejectTarget(null); setRejectionReason(""); } }}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Kapatma Talebini Reddet</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Bu kapatma talebini reddetmek istediginizden emin misiniz?
          </p>
          <div className="space-y-2">
            <Label htmlFor="rejectionReason">Red Nedeni (Opsiyonel)</Label>
            <Textarea
              id="rejectionReason"
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Red nedenini yazabilirsiniz..."
            />
          </div>
          <div className="flex justify-end gap-2 mt-2">
            <Button
              variant="outline"
              onClick={() => { setRejectDialogOpen(false); setRejectTarget(null); setRejectionReason(""); }}
            >
              Vazgec
            </Button>
            <Button
              variant="destructive"
              onClick={handleRejectReservation}
            >
              Reddet
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Appointment Detail Popover */}
      <AppointmentDetailPopover
        appointment={selectedAppointment}
        open={detailOpen}
        onClose={handleCloseDetail}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
        onEdit={(apt) => {
          handleCloseDetail();
          setEditingAppointment(apt);
          setWizardOpen(true);
        }}
        riderPhone={selectedRiderPhone}
        whatsappEnabled={aptSettings.whatsappEnabled}
        whatsappNumber={aptSettings.whatsappNumber}
      />

      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={(v) => { if (!v) { setCancelDialogOpen(false); setCancelTarget(null); setCancelReason(""); } }}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Randevu Iptal</DialogTitle>
          </DialogHeader>
          {cancelTarget && (
            <p className="text-sm text-muted-foreground">
              {userMap[cancelTarget.riderId] || "—"} - {horseMap[cancelTarget.horseId] || "—"} randevusunu iptal etmek istediginizden emin misiniz?
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor="cancelReason">Iptal Nedeni (Opsiyonel)</Label>
            <Textarea
              id="cancelReason"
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

      {/* Appointment Wizard */}
      <AppointmentWizard
        open={wizardOpen}
        onOpenChange={(open) => {
          setWizardOpen(open);
          if (!open) setEditingAppointment(null);
        }}
        onSubmit={handleWizardSubmit}
        arenas={arenas}
        horses={horses}
        riders={riders}
        trainers={trainers}
        existingAppointments={wizardAppointments}
        excludeAppointmentId={editingAppointment?.id}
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
        initialData={
          editingAppointment
            ? {
                arenaId: editingAppointment.arenaId,
                date: editingAppointment.date instanceof Date
                  ? editingAppointment.date
                  : new Date(editingAppointment.date as any),
                startTime: toTimeStr(editingAppointment.startTime),
                duration: String(editingAppointment.durationMinutes || 60),
                horseId: editingAppointment.horseId,
                riderId: editingAppointment.riderId,
                trainerId: editingAppointment.trainerId ?? "",
                appointmentType: editingAppointment.type === "OWNER_RIDE" && editingAppointment.subType
                  ? editingAppointment.subType
                  : editingAppointment.type,
                lessonCategory: editingAppointment.lessonCategory ?? "",
                notes: editingAppointment.notes ?? "",
                trainerInstruction: editingAppointment.trainerInstruction ?? "",
              }
            : undefined
        }
      />
    </motion.div>
  );
}
