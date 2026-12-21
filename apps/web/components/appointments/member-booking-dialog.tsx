"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  Hexagon,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  GraduationCap,
  Check,
  Info,
  AlertTriangle,
  Settings,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import type {
  RiderLevel,
  LevelCompatibility,
  AppointmentType,
  WizardStartMode,
  LessonCategory,
  ArenaLevelMixPolicy,
  HorseGender,
  CoexistenceResult,
} from "@benimkulubum/shared";
import {
  RIDER_LEVEL_LABELS,
  ARENA_TYPE_LABELS,
  APPOINTMENT_TYPE_LABELS,
  MEMBER_SELECTABLE_TYPES,
  WIZARD_START_MODE_LABELS,
  LESSON_CATEGORY_LABELS,
  LESSON_CATEGORIES,
  getAppointmentDisplayLabel,
  checkLevelCompatibility,
  checkArenaCoexistence,
  formatCurrency,
  generateTimeSlots,
} from "@benimkulubum/shared";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

// Step IDs used across all wizard modes
type StepId = "mode" | "datetime" | "horse" | "trainer" | "confirm";

const STEP_CONFIGS: Record<WizardStartMode, StepId[]> = {
  DATE_FIRST: ["mode", "datetime", "horse", "trainer", "confirm"],
  HORSE_FIRST: ["mode", "horse", "datetime", "trainer", "confirm"],
  TRAINER_FIRST: ["mode", "trainer", "datetime", "horse", "confirm"],
};

const STEP_LABELS: Record<StepId, { label: string; icon: LucideIcon }> = {
  mode: { label: "Baslangic", icon: Settings },
  datetime: { label: "Tarih/Saat", icon: CalendarDays },
  horse: { label: "At Secimi", icon: Hexagon },
  trainer: { label: "Antrenor", icon: GraduationCap },
  confirm: { label: "Onay", icon: CheckCircle },
};

const MODE_CARDS: { mode: WizardStartMode; icon: LucideIcon; description: string }[] = [
  { mode: "DATE_FIRST", icon: CalendarDays, description: "Once tarih secin, sonra at ve antrenor" },
  { mode: "HORSE_FIRST", icon: Hexagon, description: "Once at secin, sonra tarih ve antrenor" },
  { mode: "TRAINER_FIRST", icon: GraduationCap, description: "Once antrenor secin, sonra tarih ve at" },
];

const TURKISH_MONTHS = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

const TURKISH_DAYS_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];

const DEFAULT_TIME_SLOTS = generateTimeSlots();

const LEVEL_COLORS: Record<string, string> = {
  BEGINNER: "bg-green-100 text-green-800 border-green-200",
  INTERMEDIATE: "bg-blue-100 text-blue-800 border-blue-200",
  ADVANCED: "bg-purple-100 text-purple-800 border-purple-200",
};

const COMPAT_COLORS: Record<string, string> = {
  COMPATIBLE: "bg-green-50 text-green-700 border-green-200",
  CONDITIONAL: "bg-yellow-50 text-yellow-700 border-yellow-200",
  INCOMPATIBLE: "bg-red-50 text-red-700 border-red-200",
};

const COMPAT_LABELS: Record<string, string> = {
  COMPATIBLE: "Uyumlu",
  CONDITIONAL: "Koşullu",
  INCOMPATIBLE: "Uyumsuz",
};

// ---------------------------------------------------------------------------
// Props & Form State
// ---------------------------------------------------------------------------

export interface BookingHorse {
  id: string;
  name: string;
  breed: string;
  level: string;
  isActive: boolean;
  maxDailyLessons?: number;
  maxDailyWorkMinutes?: number;
  ownerId?: string;
  gender?: string;
}

export interface BookingArena {
  id: string;
  name: string;
  type: string;
  isActive: boolean;
  capacity?: number;
}

export interface BookingTrainer {
  id: string;
  displayName: string;
}

export interface ExistingAppointment {
  date: string;       // "2026-02-28"
  startTime: string;  // "14:00"
  endTime: string;    // "15:00"
  arenaId: string;
  horseId: string;
  riderId?: string;
  trainerId?: string;
  durationMinutes?: number;
  type?: string;
}

const DEFAULT_DURATIONS = [
  { value: "30", label: "30 dk" },
  { value: "45", label: "45 dk" },
  { value: "60", label: "60 dk" },
  { value: "90", label: "90 dk" },
  { value: "120", label: "120 dk" },
];

interface BookingFormData {
  date: Date | null;
  duration: string; // "60"
  timeSlot: string; // "09:00|arena-1"
  horseId: string;
  trainerId: string;
  appointmentType: AppointmentType | "";
  lessonCategory: LessonCategory | "";
  notes: string;
}

interface MemberBookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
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
  }) => void;
  horses: BookingHorse[];
  arenas: BookingArena[];
  trainers: BookingTrainer[];
  existingAppointments: ExistingAppointment[];
  riderLevel?: RiderLevel;
  riderId?: string;
  ownedHorseIds?: Set<string>;
  ownerPriorityWindow?: { start: string; end: string };
  timeSlots?: string[];
  durationOptions?: { value: string; label: string }[];
  defaultDuration?: number;
  memberSelectableTypes?: AppointmentType[];
  levelCompatibilityMatrix?: Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>;
  bookingLeadTimeHours?: number;
  cancellationDeadlineHours?: number;
  timeSlotEnd?: string;
  dailyLimitEnforcement?: "SOFT" | "HARD";
  lessonCategoryPricing?: Record<LessonCategory, number>;
  memberCanChooseHorse?: boolean;
  beginnerIntroText?: string;
  levelSelectableTypes?: Record<RiderLevel, AppointmentType[]>;
  coexistenceRules?: { blockStallionMareMix: boolean; levelMixPolicy: ArenaLevelMixPolicy };
  groupRideQuota?: number;
  /** riderId -> binici seviyesi (manej birliktelik kurallari icin) */
  riderLevelsById?: Record<string, RiderLevel>;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addMinutes(time: string, mins: number): string {
  const [h, m] = time.split(":").map(Number);
  const total = h * 60 + m + mins;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function timesOverlap(
  s1: string, e1: string,
  s2: string, e2: string,
): boolean {
  return s1 < e2 && s2 < e1;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MemberBookingDialog({
  open,
  onOpenChange,
  onSubmit,
  horses,
  arenas,
  trainers,
  existingAppointments,
  riderLevel,
  riderId,
  ownedHorseIds,
  ownerPriorityWindow,
  timeSlots: timeSlotsFromProps,
  durationOptions: durationOptionsFromProps,
  defaultDuration: defaultDurationFromProps,
  memberSelectableTypes: memberSelectableTypesFromProps,
  levelCompatibilityMatrix,
  bookingLeadTimeHours,
  timeSlotEnd,
  dailyLimitEnforcement,
  lessonCategoryPricing,
  memberCanChooseHorse,
  beginnerIntroText,
  levelSelectableTypes,
  coexistenceRules,
  groupRideQuota,
  riderLevelsById,
}: MemberBookingDialogProps) {
  const effectiveTimeSlots = useMemo(() => timeSlotsFromProps ?? DEFAULT_TIME_SLOTS, [timeSlotsFromProps]);
  const effectiveDurations = useMemo(() => durationOptionsFromProps ?? DEFAULT_DURATIONS, [durationOptionsFromProps]);
  const effectiveSelectableTypes = useMemo(() => memberSelectableTypesFromProps ?? MEMBER_SELECTABLE_TYPES, [memberSelectableTypesFromProps]);

  // HARD tur filtresi: uye sadece seviyesine izin verilen turleri gorur.
  // Kesisim bos kalirsa LESSON'a duser.
  const memberVisibleTypes = useMemo<AppointmentType[]>(() => {
    if (!riderLevel || !levelSelectableTypes) return effectiveSelectableTypes;
    const allowed = levelSelectableTypes[riderLevel];
    if (!allowed || allowed.length === 0) return effectiveSelectableTypes;
    const intersection = effectiveSelectableTypes.filter((t) => allowed.includes(t));
    return intersection.length > 0 ? intersection : ["LESSON"];
  }, [effectiveSelectableTypes, riderLevel, levelSelectableTypes]);

  const defaultType = useMemo<AppointmentType>(
    () => (memberVisibleTypes.includes("LESSON") ? "LESSON" : memberVisibleTypes[0] ?? "LESSON"),
    [memberVisibleTypes]
  );

  const isOwner = !!ownedHorseIds && ownedHorseIds.size > 0;
  const [step, setStep] = useState(0);
  const [slideDir, setSlideDir] = useState(1);
  const [wizardMode, setWizardMode] = useState<WizardStartMode>("DATE_FIRST");
  const [formData, setFormData] = useState<BookingFormData>({
    date: null,
    duration: "60",
    timeSlot: "",
    horseId: "",
    trainerId: "",
    appointmentType: "LESSON",
    lessonCategory: "",
    notes: "",
  });

  const currentSteps = useMemo<StepId[]>(() => {
    const steps = STEP_CONFIGS[wizardMode];
    // At secme kapaliysa "horse" adimi cikarilir - at kulup tarafindan atanir
    return memberCanChooseHorse === false ? steps.filter((s) => s !== "horse") : steps;
  }, [wizardMode, memberCanChooseHorse]);
  const currentStepId = currentSteps[step] as StepId;

  const activeArenas = useMemo(
    () => arenas.filter((a) => a.isActive),
    [arenas]
  );

  const activeHorses = useMemo(
    () => horses.filter((h) => h.isActive),
    [horses]
  );

  // Reset on open/close
  const handleOpenChange = useCallback(
    (v: boolean) => {
      if (!v) {
        setStep(0);
        setWizardMode("DATE_FIRST");
        setFormData({ date: null, duration: "60", timeSlot: "", horseId: "", trainerId: "", appointmentType: defaultType, lessonCategory: "", notes: "" });
      }
      onOpenChange(v);
    },
    [onOpenChange, defaultType]
  );

  // Step validation based on current step ID
  const canGoNext = useMemo(() => {
    switch (currentStepId) {
      case "mode":
        return true; // auto-advances on card click
      case "datetime":
        return formData.date !== null && formData.timeSlot !== "";
      case "horse":
        return formData.horseId !== "";
      case "trainer": {
        if (formData.appointmentType === "") return false;
        // LESSON icin ders kategorisi secimi zorunlu
        if (formData.appointmentType === "LESSON" && formData.lessonCategory === "") return false;
        // TRAIL_RIDE: ADVANCED disindaki biniciler icin antrenor secimi zorunlu (HARD)
        if (formData.appointmentType === "TRAIL_RIDE" && riderLevel !== "ADVANCED" && formData.trainerId === "") return false;
        return true;
      }
      case "confirm":
        return true;
      default:
        return false;
    }
  }, [currentStepId, formData, riderLevel]);

  const totalSteps = currentSteps.length;

  const goNext = () => {
    if (!canGoNext || step >= totalSteps - 1) return;
    setSlideDir(1);
    setStep((s) => s + 1);
  };

  const goBack = () => {
    if (step <= 0) return;
    setSlideDir(-1);
    setStep((s) => s - 1);
  };

  const handleModeSelect = (mode: WizardStartMode) => {
    setWizardMode(mode);
    setFormData({ date: null, duration: "60", timeSlot: "", horseId: "", trainerId: "", appointmentType: defaultType, lessonCategory: "", notes: "" });
    setSlideDir(1);
    setStep(1);
  };

  const selectedHorseIsOwned = !!ownedHorseIds && ownedHorseIds.has(formData.horseId);

  const selectedTime = formData.timeSlot.split("|")[0] || "";
  const selectedArenaId = formData.timeSlot.split("|")[1] || "";

  // Manej birliktelik kurallari (HARD): secilen saat + manejdeki mevcut
  // katilimcilarla aday at/binicinin birlikte olup olamayacagi
  const coexistenceCheck = useMemo(() => {
    if (!coexistenceRules || !formData.date || !selectedTime || !selectedArenaId) return null;
    const dur = parseInt(formData.duration) || 60;
    const endTime = addMinutes(selectedTime, dur);
    const dateKey = formatDateKey(formData.date);
    const occupants = existingAppointments
      .filter(
        (a) =>
          a.date === dateKey &&
          a.arenaId === selectedArenaId &&
          timesOverlap(selectedTime, endTime, a.startTime, a.endTime)
      )
      .map((a) => {
        const h = horses.find((x) => x.id === a.horseId);
        return {
          horseGender: (h?.gender as HorseGender | undefined) || undefined,
          horseName: h?.name,
          riderLevel: a.riderId ? riderLevelsById?.[a.riderId] : undefined,
        };
      });
    const candidateHorse = horses.find((h) => h.id === formData.horseId);
    return checkArenaCoexistence(
      {
        horseGender: (candidateHorse?.gender as HorseGender | undefined) || undefined,
        horseName: candidateHorse?.name,
        riderLevel,
      },
      occupants,
      coexistenceRules
    );
  }, [coexistenceRules, formData.date, formData.duration, formData.horseId, selectedTime, selectedArenaId, existingAppointments, horses, riderLevel, riderLevelsById]);

  // GROUP_RIDE kotasi (HARD): secilen saatte ayni manejdeki cakisan GROUP_RIDE sayisi
  const groupQuotaCheck = useMemo(() => {
    if (formData.appointmentType !== "GROUP_RIDE" || !groupRideQuota || !formData.date || !selectedTime || !selectedArenaId) return null;
    const dur = parseInt(formData.duration) || 60;
    const endTime = addMinutes(selectedTime, dur);
    const dateKey = formatDateKey(formData.date);
    const count = existingAppointments.filter(
      (a) =>
        a.date === dateKey &&
        a.arenaId === selectedArenaId &&
        a.type === "GROUP_RIDE" &&
        timesOverlap(selectedTime, endTime, a.startTime, a.endTime)
    ).length;
    return { count, quota: groupRideQuota, full: count >= groupRideQuota };
  }, [formData.appointmentType, formData.date, formData.duration, groupRideQuota, selectedTime, selectedArenaId, existingAppointments]);

  const submitBlocked =
    coexistenceCheck?.severity === "BLOCK" || (groupQuotaCheck?.full ?? false);

  const handleSubmit = () => {
    if (submitBlocked) return;
    const [time, arenaId] = formData.timeSlot.split("|");
    const dur = parseInt(formData.duration) || 60;
    const endTime = addMinutes(time, dur);

    onSubmit({
      date: formData.date ? formatDateKey(formData.date) : "",
      startTime: time ?? "",
      endTime,
      arenaId: arenaId ?? "",
      horseId: formData.horseId,
      trainerId: formData.trainerId,
      appointmentType: formData.appointmentType || "LESSON",
      ...(formData.appointmentType === "LESSON" && formData.lessonCategory
        ? { lessonCategory: formData.lessonCategory }
        : {}),
      notes: formData.notes,
      durationMinutes: dur,
      isOwnerRide: selectedHorseIsOwned,
    });
    handleOpenChange(false);
  };

  // Slide animation
  const slideVariants = {
    enter: (d: number) => ({ x: d > 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -80 : 80, opacity: 0 }),
  };

  // TODO: integrate with booking flow - check arenaScheduleOverrides for selected arena+date
  // If override.isClosed: show red warning and mark arena as unavailable
  // If override.customHours: adjust available time slots per arena

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg max-h-[90vh] flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>Yeni Randevu Al</DialogTitle>
          <DialogDescription className="text-sm">
            Uygun tarih, saat ve at seçerek randevunuzu oluşturun
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator - simple text on mobile, full circles on desktop */}
        <span className="md:hidden text-sm text-center font-medium text-muted-foreground py-2">
          Adim {step + 1}/{totalSteps}: {STEP_LABELS[currentStepId].label}
        </span>
        <div className="hidden md:flex items-center justify-center gap-0 py-4">
          {currentSteps.map((stepId, i) => {
            const stepMeta = STEP_LABELS[stepId];
            const StepIcon = stepMeta.icon;
            const isActive = i === step;
            const isCompleted = i < step;
            return (
              <div key={stepId} className="flex items-center">
                <motion.div
                  animate={{
                    scale: isActive ? 1.1 : 1,
                    backgroundColor: isActive || isCompleted
                      ? "hsl(var(--primary))"
                      : "hsl(var(--muted))",
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    isActive || isCompleted
                      ? "text-primary-foreground"
                      : "text-muted-foreground"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <StepIcon className="h-4 w-4" />
                  )}
                </motion.div>
                {i < currentSteps.length - 1 && (
                  <div
                    className={cn(
                      "mx-2 h-[2px] w-10",
                      i < step ? "bg-primary" : "bg-muted"
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="hidden md:block text-center text-sm font-medium text-muted-foreground mb-2">
          Adim {step + 1}: {STEP_LABELS[currentStepId].label}
        </div>

        <Separator />

        {/* Step Content - scrollable area */}
        <div className="min-h-[200px] sm:min-h-[340px] flex-1 overflow-y-auto py-4">
          <AnimatePresence mode="wait" custom={slideDir}>
            <motion.div
              key={step}
              custom={slideDir}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: "easeInOut" }}
            >
              {currentStepId === "mode" && (
                <StepModeSelector
                  onSelect={handleModeSelect}
                  beginnerIntroText={riderLevel === "BEGINNER" ? beginnerIntroText : undefined}
                  hideHorseFirst={memberCanChooseHorse === false}
                />
              )}
              {currentStepId === "datetime" && (
                <StepDateTimeSlot
                  date={formData.date}
                  duration={formData.duration}
                  selectedSlot={formData.timeSlot}
                  arenas={activeArenas}
                  existingAppointments={existingAppointments}
                  riderId={riderId}
                  isOwner={isOwner}
                  ownerPriorityWindow={ownerPriorityWindow}
                  onDateChange={(d) =>
                    setFormData((f) => ({ ...f, date: d, timeSlot: "" }))
                  }
                  onDurationChange={(d) =>
                    setFormData((f) => ({ ...f, duration: d, timeSlot: "" }))
                  }
                  onSlotChange={(s) =>
                    setFormData((f) => ({ ...f, timeSlot: s }))
                  }
                  timeSlots={effectiveTimeSlots}
                  durationOptions={effectiveDurations}
                  bookingLeadTimeHours={bookingLeadTimeHours}
                  timeSlotEnd={timeSlotEnd}
                  appointmentType={formData.appointmentType}
                  groupRideQuota={groupRideQuota}
                />
              )}
              {currentStepId === "horse" && (
                <StepHorseSelect
                  selected={formData.horseId}
                  horses={activeHorses}
                  riderLevel={riderLevel}
                  selectedDate={formData.date}
                  selectedTime={formData.timeSlot.split("|")[0] || ""}
                  selectedArenaId={formData.timeSlot.split("|")[1] || ""}
                  duration={formData.duration}
                  existingAppointments={existingAppointments}
                  ownedHorseIds={ownedHorseIds}
                  ownerPriorityWindow={ownerPriorityWindow}
                  onSelect={(id) =>
                    setFormData((f) => ({ ...f, horseId: id }))
                  }
                  levelCompatibilityMatrix={levelCompatibilityMatrix}
                  dailyLimitEnforcement={dailyLimitEnforcement}
                  coexistenceRules={coexistenceRules}
                  riderLevelsById={riderLevelsById}
                />
              )}
              {currentStepId === "trainer" && (
                <StepTrainerAndType
                  trainers={trainers}
                  selectedTrainerId={formData.trainerId}
                  onTrainerSelect={(id) =>
                    setFormData((f) => ({ ...f, trainerId: id }))
                  }
                  appointmentType={formData.appointmentType}
                  onTypeSelect={(t) =>
                    setFormData((f) => ({
                      ...f,
                      appointmentType: t,
                      lessonCategory: t === "LESSON" ? f.lessonCategory : "",
                    }))
                  }
                  lessonCategory={formData.lessonCategory}
                  onCategorySelect={(c) =>
                    setFormData((f) => ({ ...f, lessonCategory: c }))
                  }
                  lessonCategoryPricing={lessonCategoryPricing}
                  riderLevel={riderLevel}
                  notes={formData.notes}
                  onNotesChange={(n) =>
                    setFormData((f) => ({ ...f, notes: n }))
                  }
                  selectedDate={formData.date}
                  selectedTime={formData.timeSlot.split("|")[0] || ""}
                  duration={formData.duration}
                  existingAppointments={existingAppointments}
                  isOwnerRide={selectedHorseIsOwned}
                  memberSelectableTypes={memberVisibleTypes}
                />
              )}
              {currentStepId === "confirm" && (
                <StepConfirmation
                  formData={formData}
                  arenas={activeArenas}
                  horses={activeHorses}
                  trainers={trainers}
                  duration={formData.duration}
                  isOwnerRide={selectedHorseIsOwned}
                  riderId={riderId}
                  lessonCategoryPricing={lessonCategoryPricing}
                  memberCanChooseHorse={memberCanChooseHorse}
                  coexistenceCheck={coexistenceCheck}
                  groupQuotaCheck={groupQuotaCheck}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <Separator />

        {/* Footer - always visible, sticky at bottom */}
        <div className="flex items-center justify-between pt-2 shrink-0 sticky bottom-0 bg-background pb-1">
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button
              variant="outline"
              onClick={goBack}
              disabled={step === 0}
              className="gap-1.5"
            >
              <ChevronLeft className="h-4 w-4" />
              Geri
            </Button>
          </motion.div>

          {step < totalSteps - 1 ? (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                onClick={goNext}
                disabled={!canGoNext}
                className="gap-1.5"
              >
                İleri
                <ChevronRight className="h-4 w-4" />
              </Button>
            </motion.div>
          ) : (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button onClick={handleSubmit} disabled={submitBlocked} className="gap-1.5">
                <CheckCircle className="h-4 w-4" />
                Randevu Al
              </Button>
            </motion.div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ===========================================================================
// Step 0 - Mode Selector
// ===========================================================================

function StepModeSelector({
  onSelect,
  beginnerIntroText,
  hideHorseFirst,
}: {
  onSelect: (mode: WizardStartMode) => void;
  beginnerIntroText?: string;
  hideHorseFirst?: boolean;
}) {
  const visibleCards = hideHorseFirst
    ? MODE_CARDS.filter((c) => c.mode !== "HORSE_FIRST")
    : MODE_CARDS;

  return (
    <div className="space-y-4">
      {beginnerIntroText && (
        <motion.div
          initial={{ opacity: 0, y: -5 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800"
        >
          <div className="flex items-center gap-2 mb-1">
            <Info className="h-4 w-4 shrink-0 text-blue-600" />
            <span className="font-bold">Hos Geldiniz</span>
          </div>
          <p className="ml-6">{beginnerIntroText}</p>
        </motion.div>
      )}

      <p className="text-sm text-muted-foreground">
        Randevu olusturmaya nasil baslamak istiyorsunuz?
      </p>

      <div className="space-y-3">
        {visibleCards.map((card) => {
          const CardIcon = card.icon;
          return (
            <motion.div
              key={card.mode}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelect(card.mode)}
              className="flex items-center gap-4 rounded-lg border-2 border-transparent bg-muted/40 p-4 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <CardIcon className="h-6 w-6 text-primary" />
              </div>
              <div>
                <div className="font-medium">{WIZARD_START_MODE_LABELS[card.mode]}</div>
                <p className="text-xs text-muted-foreground">{card.description}</p>
              </div>
              <ChevronRight className="h-5 w-5 ml-auto text-muted-foreground" />
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ===========================================================================
// Step 1 - Date & Time Slot Selection
// ===========================================================================

function StepDateTimeSlot({
  date,
  duration,
  selectedSlot,
  arenas,
  existingAppointments,
  riderId,
  isOwner,
  ownerPriorityWindow,
  onDateChange,
  onDurationChange,
  onSlotChange,
  timeSlots: effectiveTimeSlots,
  durationOptions: effectiveDurations,
  bookingLeadTimeHours,
  timeSlotEnd,
  appointmentType,
  groupRideQuota,
}: {
  date: Date | null;
  duration: string;
  selectedSlot: string;
  arenas: BookingArena[];
  existingAppointments: ExistingAppointment[];
  riderId?: string;
  isOwner?: boolean;
  ownerPriorityWindow?: { start: string; end: string };
  onDateChange: (d: Date) => void;
  onDurationChange: (d: string) => void;
  onSlotChange: (s: string) => void;
  timeSlots: string[];
  durationOptions: { value: string; label: string }[];
  bookingLeadTimeHours?: number;
  timeSlotEnd?: string;
  appointmentType?: AppointmentType | "";
  groupRideQuota?: number;
}) {
  const [viewMonth, setViewMonth] = useState(() => {
    const d = date ?? new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const year = viewMonth.getFullYear();
  const month = viewMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIdx = (() => {
    const d = new Date(year, month, 1).getDay();
    return d === 0 ? 6 : d - 1;
  })();

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDayIdx; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Build available time slots for the selected date
  const availableSlots = useMemo(() => {
    if (!date || arenas.length === 0) return [];

    const dur = parseInt(duration) || 60;
    const dateKey = formatDateKey(date);
    const dayAppointments = existingAppointments.filter(
      (a) => a.date === dateKey
    );

    const slots: { time: string; arena: string; arenaId: string; available: boolean; riderBusy: boolean; ownerOnly: boolean; tooSoon: boolean; exceedsEnd: boolean; groupQuotaFull: boolean; groupCount: number; count: number; capacity: number }[] = [];

    // Check if rider already has an appointment at this time
    const isRiderBusy = (time: string, endTime: string) => {
      if (!riderId) return false;
      return dayAppointments.some(
        (a) => a.riderId === riderId && timesOverlap(time, endTime, a.startTime, a.endTime)
      );
    };

    // Check if a time slot overlaps with the owner priority window
    const overlapsOwnerWindow = (slotStart: string, slotEnd: string) => {
      if (!ownerPriorityWindow) return false;
      return slotStart < ownerPriorityWindow.end && slotEnd > ownerPriorityWindow.start;
    };

    // Lead time check
    const now = new Date();
    const leadTimeMs = (bookingLeadTimeHours ?? 0) * 3600000;

    // Closing time in minutes
    const closingMinutes = timeSlotEnd ? (() => { const [h, m] = timeSlotEnd.split(":").map(Number); return h * 60 + m; })() : null;

    for (const arena of arenas) {
      const cap = arena.capacity || 1;
      for (const time of effectiveTimeSlots) {
        const endTime = addMinutes(time, dur);
        const overlapping = dayAppointments.filter(
          (a) =>
            a.arenaId === arena.id &&
            timesOverlap(time, endTime, a.startTime, a.endTime)
        ).length;
        const riderBusy = isRiderBusy(time, endTime);
        const ownerOnly = overlapsOwnerWindow(time, endTime);
        const blockedByOwnerWindow = ownerOnly && !isOwner;

        // Lead time: slot start datetime must be at least leadTimeMs in the future
        let tooSoon = false;
        if (leadTimeMs > 0) {
          const [sh, sm] = time.split(":").map(Number);
          const slotDateTime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), sh, sm);
          tooSoon = (slotDateTime.getTime() - now.getTime()) < leadTimeMs;
        }

        // End time exceeds working hours
        let exceedsEnd = false;
        if (closingMinutes !== null) {
          const [eh, em] = endTime.split(":").map(Number);
          const endMinutes = eh * 60 + em;
          exceedsEnd = endMinutes > closingMinutes;
        }

        // GROUP_RIDE kotasi (HARD): ayni manejde cakisan GROUP_RIDE sayisi
        let groupQuotaFull = false;
        let groupCount = 0;
        if (appointmentType === "GROUP_RIDE" && groupRideQuota && groupRideQuota > 0) {
          groupCount = dayAppointments.filter(
            (a) =>
              a.arenaId === arena.id &&
              a.type === "GROUP_RIDE" &&
              timesOverlap(time, endTime, a.startTime, a.endTime)
          ).length;
          groupQuotaFull = groupCount >= groupRideQuota;
        }

        slots.push({
          time,
          arena: arena.name,
          arenaId: arena.id,
          available: overlapping < cap && !riderBusy && !blockedByOwnerWindow && !tooSoon && !exceedsEnd && !groupQuotaFull,
          riderBusy,
          ownerOnly,
          tooSoon,
          exceedsEnd,
          groupQuotaFull,
          groupCount,
          count: overlapping,
          capacity: cap,
        });
      }
    }

    return slots;
  }, [date, duration, arenas, existingAppointments, riderId, isOwner, ownerPriorityWindow, bookingLeadTimeHours, timeSlotEnd, appointmentType, groupRideQuota]);

  // Group by time for display — available slots + lead time / end time blocked slots
  const groupedByTime = useMemo(() => {
    // Show available slots + blocked-by-lead-time/end-time/group-quota (so user sees why they can't book)
    const filtered = availableSlots.filter((s) => s.available || s.tooSoon || s.exceedsEnd || s.groupQuotaFull);
    const map = new Map<string, typeof filtered>();
    for (const slot of filtered) {
      const existing = map.get(slot.time) || [];
      existing.push(slot);
      map.set(slot.time, existing);
    }
    // Deduplicate: if there are available slots for a time, don't show blocked ones for that time
    const entries = Array.from(map.entries()).map(([time, slots]) => {
      const hasAvailable = slots.some((s) => s.available);
      // Show only available for this time, or if none available show one blocked representative
      if (hasAvailable) return [time, slots.filter((s) => s.available)] as const;
      return [time, slots] as const;
    });
    return entries.sort(([a], [b]) => a.localeCompare(b));
  }, [availableSlots]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Randevu tarihini ve uygun saat dilimini seçin
      </p>

      {/* Mini Calendar */}
      <div className="rounded-lg border p-3">
        <div className="flex items-center justify-between mb-2">
          <motion.div whileTap={{ scale: 0.9 }}>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setViewMonth(new Date(year, month - 1, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </motion.div>
          <span className="text-sm font-medium">
            {TURKISH_MONTHS[month]} {year}
          </span>
          <motion.div whileTap={{ scale: 0.9 }}>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => setViewMonth(new Date(year, month + 1, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </motion.div>
        </div>

        <div className="grid grid-cols-7 gap-0.5">
          {TURKISH_DAYS_SHORT.map((d) => (
            <div
              key={d}
              className="py-1 text-center text-[10px] font-medium text-muted-foreground"
            >
              {d}
            </div>
          ))}
          {cells.map((day, idx) => {
            if (day === null) return <div key={idx} />;
            const cellDate = new Date(year, month, day);
            const isPast = cellDate < today;
            const isSelected =
              date &&
              date.getFullYear() === year &&
              date.getMonth() === month &&
              date.getDate() === day;
            const isTodayCell =
              cellDate.getFullYear() === today.getFullYear() &&
              cellDate.getMonth() === today.getMonth() &&
              cellDate.getDate() === today.getDate();

            return (
              <motion.button
                key={idx}
                whileHover={!isPast ? { scale: 1.15 } : undefined}
                whileTap={!isPast ? { scale: 0.9 } : undefined}
                disabled={isPast}
                onClick={() => onDateChange(cellDate)}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors mx-auto",
                  isPast && "text-muted-foreground/40 cursor-not-allowed",
                  isSelected && "bg-primary text-primary-foreground",
                  !isSelected &&
                    isTodayCell &&
                    "border border-primary text-primary",
                  !isSelected && !isPast && !isTodayCell && "hover:bg-accent"
                )}
              >
                {day}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Duration Selection */}
      {date && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <p className="text-sm font-medium">Süre</p>
          <div className="grid grid-cols-5 gap-2">
            {effectiveDurations.map((d) => (
              <motion.div key={d.value} whileTap={{ scale: 0.95 }}>
                <Button
                  variant={duration === d.value ? "default" : "outline"}
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => onDurationChange(d.value)}
                >
                  {d.label}
                </Button>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Time Slots */}
      {date && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <p className="text-sm font-medium">
            {date.getDate()} {TURKISH_MONTHS[date.getMonth()]} - Uygun Saatler
          </p>
          <div className="grid grid-cols-2 gap-2 max-h-[160px] overflow-y-auto pr-1">
            {groupedByTime.map(([time, slots]) =>
              slots.map((slot) => {
                const slotKey = `${slot.time}|${slot.arenaId}`;
                const isSelected = selectedSlot === slotKey;
                const isBlocked = !slot.available;
                return (
                  <motion.div
                    key={slotKey}
                    whileHover={!isBlocked ? { scale: 1.02 } : undefined}
                    whileTap={!isBlocked ? { scale: 0.98 } : undefined}
                  >
                    <Button
                      variant={isSelected ? "default" : "outline"}
                      size="sm"
                      disabled={isBlocked}
                      className={cn(
                        "w-full justify-start gap-2 h-auto py-2",
                        slot.ownerOnly && isOwner && !isSelected && !isBlocked && "border-green-300 bg-green-50/50",
                        isBlocked && "opacity-50 cursor-not-allowed"
                      )}
                      onClick={() => !isBlocked && onSlotChange(slotKey)}
                      title={
                        slot.groupQuotaFull
                          ? `Grup kotasi dolu (${slot.groupCount}/${groupRideQuota})`
                          : slot.tooSoon
                            ? `Minimum ${bookingLeadTimeHours} saat onceden rezervasyon gereklidir`
                            : slot.exceedsEnd
                              ? "Secilen sure ile randevu bitis saati calisma saatlerini asiyor"
                              : undefined
                      }
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0" />
                      <div className="text-left">
                        <div className="text-xs font-bold">{slot.time}</div>
                        <div className="text-[10px] opacity-80">
                          {slot.arena}
                          {slot.ownerOnly && isOwner && !isBlocked && (
                            <span className="ml-1 text-green-700 font-medium"> · Sahip Binisi</span>
                          )}
                          {slot.tooSoon && (
                            <span className="ml-1 text-red-600 font-medium"> · Cok yakin</span>
                          )}
                          {slot.exceedsEnd && (
                            <span className="ml-1 text-red-600 font-medium"> · Saat asilir</span>
                          )}
                          {slot.groupQuotaFull && (
                            <span className="ml-1 text-red-600 font-medium"> · Grup kotasi dolu ({slot.groupCount}/{groupRideQuota})</span>
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 ml-auto shrink-0" />
                      )}
                      {isBlocked && (
                        <AlertTriangle className="h-3.5 w-3.5 ml-auto shrink-0 text-red-500" />
                      )}
                    </Button>
                  </motion.div>
                );
              })
            )}
          </div>
          {groupedByTime.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Bu tarihte uygun saat dilimi bulunamadı
            </p>
          )}
          {!isOwner && ownerPriorityWindow && (
            <div className="rounded-lg border-2 border-amber-300 bg-amber-50 p-2 sm:p-3 text-[11px] sm:text-xs text-amber-900">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-amber-600" />
                <span className="font-bold">Sahip Binisi Saati</span>
              </div>
              <p className="ml-6">
                {ownerPriorityWindow.start} - {ownerPriorityWindow.end} arasi sahip binislerine ayrilmistir. Bu saatler sizin icin kullanilamaz.
              </p>
            </div>
          )}
          {isOwner && ownerPriorityWindow && (
            <div className="rounded-lg border-2 border-green-300 bg-green-50 p-2 sm:p-3 text-[11px] sm:text-xs text-green-900">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0 text-green-600" />
                <span className="font-bold">Sahip Binisi Saati</span>
              </div>
              <p className="ml-6">
                {ownerPriorityWindow.start} - {ownerPriorityWindow.end} arasi sizin icin oncelikli saatlerdir.
              </p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

// ===========================================================================
// Step 2 - Horse Selection
// ===========================================================================

function StepHorseSelect({
  selected,
  horses,
  riderLevel,
  selectedDate,
  selectedTime,
  selectedArenaId,
  duration,
  existingAppointments,
  ownedHorseIds,
  ownerPriorityWindow,
  onSelect,
  levelCompatibilityMatrix,
  dailyLimitEnforcement,
  coexistenceRules,
  riderLevelsById,
}: {
  selected: string;
  horses: BookingHorse[];
  riderLevel?: RiderLevel;
  selectedDate: Date | null;
  selectedTime: string;
  selectedArenaId?: string;
  duration: string;
  existingAppointments: ExistingAppointment[];
  ownedHorseIds?: Set<string>;
  ownerPriorityWindow?: { start: string; end: string };
  onSelect: (id: string) => void;
  levelCompatibilityMatrix?: Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>;
  dailyLimitEnforcement?: "SOFT" | "HARD";
  coexistenceRules?: { blockStallionMareMix: boolean; levelMixPolicy: ArenaLevelMixPolicy };
  riderLevelsById?: Record<string, RiderLevel>;
}) {
  // Check if selected time slot overlaps with owner priority window
  const isInOwnerWindow = useMemo(() => {
    if (!ownerPriorityWindow || !selectedTime) return false;
    const dur = parseInt(duration) || 60;
    const slotEnd = addMinutes(selectedTime, dur);
    return selectedTime < ownerPriorityWindow.end && slotEnd > ownerPriorityWindow.start;
  }, [ownerPriorityWindow, selectedTime, duration]);

  // Filter out horses that are already booked for this time slot + daily limits
  const horsesWithAvailability = useMemo(() => {
    if (!selectedDate || !selectedTime) return horses.map((h) => {
      const lc = riderLevel && h.level
        ? checkLevelCompatibility(riderLevel, h.level as RiderLevel, levelCompatibilityMatrix)
        : null;
      return { ...h, booked: false, dailyWarning: "", ownerRestricted: false, dailyLimitBlocked: false, arenaRuleBlocked: false, levelCompat: lc };
    }).filter((h) => h.levelCompat !== "INCOMPATIBLE");

    const dur = parseInt(duration) || 60;
    const dateKey = formatDateKey(selectedDate);
    const endTime = addMinutes(selectedTime, dur);

    // Manej birliktelik kurallari icin: secilen saatte ayni manejdeki mevcut katilimcilar
    const arenaOccupants = coexistenceRules && selectedArenaId
      ? existingAppointments
          .filter(
            (a) =>
              a.date === dateKey &&
              a.arenaId === selectedArenaId &&
              timesOverlap(selectedTime, endTime, a.startTime, a.endTime)
          )
          .map((a) => {
            const occHorse = horses.find((x) => x.id === a.horseId);
            return {
              horseGender: (occHorse?.gender as HorseGender | undefined) || undefined,
              horseName: occHorse?.name,
              riderLevel: a.riderId ? riderLevelsById?.[a.riderId] : undefined,
            };
          })
      : [];

    return horses.map((h) => {
      // 1. Time conflict
      const booked = existingAppointments.some(
        (a) =>
          a.date === dateKey &&
          a.horseId === h.id &&
          timesOverlap(selectedTime, endTime, a.startTime, a.endTime)
      );
      // 2. Daily limits
      const dayApts = existingAppointments.filter(
        (a) => a.date === dateKey && a.horseId === h.id
      );
      const dailyLessonCount = dayApts.length;
      const dailyMinutes = dayApts.reduce((sum, a) => sum + (a.durationMinutes || 60), 0) + dur;
      let dailyWarning = "";
      if (h.maxDailyLessons && dailyLessonCount >= h.maxDailyLessons) {
        dailyWarning = `Günlük ders limiti doldu (${dailyLessonCount}/${h.maxDailyLessons})`;
      } else if (h.maxDailyWorkMinutes && dailyMinutes > h.maxDailyWorkMinutes) {
        dailyWarning = `Günlük çalışma süresi aşılacak (${dailyMinutes}/${h.maxDailyWorkMinutes} dk)`;
      }
      // 3. Owner priority window restriction: block horses owned by OTHER owners
      const isOwned = !!ownedHorseIds && ownedHorseIds.has(h.id);
      const isOtherOwnerHorse = !!h.ownerId && !isOwned;
      const ownerRestricted = isInOwnerWindow && isOtherOwnerHorse;
      // 4b. Level compatibility (compute here for filtering/sorting)
      const levelCompat: LevelCompatibility | null = riderLevel && h.level
        ? checkLevelCompatibility(riderLevel, h.level as RiderLevel, levelCompatibilityMatrix)
        : null;
      // 4. Daily limit hard enforcement
      const dailyLimitBlocked = dailyLimitEnforcement === "HARD" && dailyWarning !== "";
      // 5. Manej birliktelik kurallari (HARD): aygir+kisrak / seviye karisimi
      let arenaRuleBlocked = false;
      if (coexistenceRules && arenaOccupants.length > 0) {
        const coex = checkArenaCoexistence(
          {
            horseGender: (h.gender as HorseGender | undefined) || undefined,
            horseName: h.name,
            riderLevel,
          },
          arenaOccupants,
          coexistenceRules
        );
        arenaRuleBlocked = coex.severity === "BLOCK";
      }
      return { ...h, booked, dailyWarning, ownerRestricted, dailyLimitBlocked, arenaRuleBlocked, levelCompat };
    })
    .filter((h) => h.levelCompat !== "INCOMPATIBLE")
    .sort((a, b) => {
      // Rider's own horses first, then by compatibility (COMPATIBLE > CONDITIONAL)
      const aOwned = ownedHorseIds?.has(a.id) ? 0 : 1;
      const bOwned = ownedHorseIds?.has(b.id) ? 0 : 1;
      if (aOwned !== bOwned) return aOwned - bOwned;
      const compatOrder: Record<string, number> = { COMPATIBLE: 0, CONDITIONAL: 1 };
      const aCompat = a.levelCompat ? (compatOrder[a.levelCompat] ?? 2) : 2;
      const bCompat = b.levelCompat ? (compatOrder[b.levelCompat] ?? 2) : 2;
      return aCompat - bCompat;
    });
  }, [horses, selectedDate, selectedTime, selectedArenaId, duration, existingAppointments, ownedHorseIds, isInOwnerWindow, dailyLimitEnforcement, riderLevel, levelCompatibilityMatrix, coexistenceRules, riderLevelsById]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Seviyenize uygun bir at seçin
      </p>

      <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
        {horsesWithAvailability.map((horse) => {
          const compatibility = horse.levelCompat;
          const isDisabled = horse.booked || horse.ownerRestricted || horse.dailyLimitBlocked || horse.arenaRuleBlocked;
          const isRiderOwnHorse = ownedHorseIds?.has(horse.id);

          return (
            <motion.div
              key={horse.id}
              whileHover={!isDisabled ? { scale: 1.01 } : undefined}
              whileTap={!isDisabled ? { scale: 0.99 } : undefined}
              onClick={() => !isDisabled && onSelect(horse.id)}
              className={cn(
                "flex items-center justify-between rounded-lg border-2 p-3 transition-colors",
                isDisabled
                  ? "opacity-50 cursor-not-allowed border-transparent bg-muted/20"
                  : "cursor-pointer",
                !isDisabled && selected === horse.id
                  ? "border-primary bg-primary/5"
                  : !isDisabled
                    ? "border-transparent bg-muted/40 hover:border-muted-foreground/20"
                    : ""
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
                  <Hexagon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{horse.name}</span>
                    {horse.level && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px]",
                          LEVEL_COLORS[horse.level] ?? ""
                        )}
                      >
                        {RIDER_LEVEL_LABELS[horse.level as RiderLevel] || horse.level}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{horse.breed}</p>
                  {horse.dailyWarning && !horse.booked && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-1 text-[11px] text-amber-600 mt-0.5"
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {horse.dailyWarning}
                    </motion.p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {isRiderOwnHorse && (
                  <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">
                    Kendi Atiniz
                  </Badge>
                )}
                {horse.ownerRestricted && (
                  <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">
                    Baska Sahip
                  </Badge>
                )}
                {horse.booked && !horse.ownerRestricted && (
                  <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200">
                    Dolu
                  </Badge>
                )}
                {horse.arenaRuleBlocked && !horse.booked && !horse.ownerRestricted && (
                  <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200">
                    Manej Kurali
                  </Badge>
                )}
                {!horse.booked && !horse.ownerRestricted && horse.dailyWarning && (
                  <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                    Limit
                  </Badge>
                )}
                {compatibility && compatibility !== "INCOMPATIBLE" && !horse.booked && !horse.dailyWarning && (
                  <>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        COMPAT_COLORS[compatibility] ?? ""
                      )}
                    >
                      {COMPAT_LABELS[compatibility]}
                    </Badge>
                    {compatibility === "CONDITIONAL" && (
                      <Info className="h-3.5 w-3.5 text-yellow-600" />
                    )}
                  </>
                )}
                {selected === horse.id && !isDisabled && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500 }}
                  >
                    <Check className="h-4 w-4 text-primary" />
                  </motion.div>
                )}
              </div>
            </motion.div>
          );
        })}

        {horsesWithAvailability.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-4">
            Uygun at bulunamadı
          </p>
        )}
      </div>

      {isInOwnerWindow && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-800">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <p>
            Bu saat dilimi sahip binisine ayrilmistir. Baska sahiplerin atlari bu saatte secilemez.
          </p>
        </div>
      )}

      {riderLevel && !isInOwnerWindow && (
        <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs text-blue-800">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <p>
            Seviyeniz: <strong>{RIDER_LEVEL_LABELS[riderLevel]}</strong>. Uyumsuz atlar gosterilmez, kosullu atlar antrenor gozetimi gerektirir.
          </p>
        </div>
      )}
    </div>
  );
}

// ===========================================================================
// Step 3 - Trainer, Type & Notes
// ===========================================================================

function StepTrainerAndType({
  trainers,
  selectedTrainerId,
  onTrainerSelect,
  appointmentType,
  onTypeSelect,
  lessonCategory,
  onCategorySelect,
  lessonCategoryPricing,
  riderLevel,
  notes,
  onNotesChange,
  selectedDate,
  selectedTime,
  duration,
  existingAppointments,
  isOwnerRide,
  memberSelectableTypes: selectableTypes,
}: {
  trainers: BookingTrainer[];
  selectedTrainerId: string;
  onTrainerSelect: (id: string) => void;
  appointmentType: AppointmentType | "";
  onTypeSelect: (t: AppointmentType) => void;
  lessonCategory: LessonCategory | "";
  onCategorySelect: (c: LessonCategory) => void;
  lessonCategoryPricing?: Record<LessonCategory, number>;
  riderLevel?: RiderLevel;
  notes: string;
  onNotesChange: (n: string) => void;
  selectedDate: Date | null;
  selectedTime: string;
  duration: string;
  existingAppointments: ExistingAppointment[];
  isOwnerRide?: boolean;
  memberSelectableTypes: AppointmentType[];
}) {
  const trailRideTrainerRequired =
    appointmentType === "TRAIL_RIDE" && riderLevel !== "ADVANCED";
  const trainersWithAvailability = useMemo(() => {
    if (!selectedDate || !selectedTime) return trainers.map((t) => ({ ...t, busy: false }));
    const dur = parseInt(duration) || 60;
    const dateKey = formatDateKey(selectedDate);
    const endTime = addMinutes(selectedTime, dur);
    return trainers.map((t) => {
      const busy = existingAppointments.some(
        (a) =>
          a.trainerId === t.id &&
          a.date === dateKey &&
          timesOverlap(selectedTime, endTime, a.startTime, a.endTime)
      );
      return { ...t, busy };
    });
  }, [trainers, selectedDate, selectedTime, duration, existingAppointments]);

  return (
    <div className="space-y-5">
      {/* Appointment Type */}
      <div className="space-y-2">
        <Label>Randevu Türü</Label>
        {isOwnerRide && (
          <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-800 mb-2">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <p>Kendi atınızı seçtiniz — bu randevu <strong>Sahip Binişi</strong> olarak kaydedilecek.</p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {selectableTypes.map((type) => (
            <motion.div key={type} whileTap={{ scale: 0.95 }}>
              <Button
                variant={appointmentType === type ? "default" : "outline"}
                size="sm"
                className="w-full text-xs"
                onClick={() => onTypeSelect(type)}
              >
                {APPOINTMENT_TYPE_LABELS[type]}
              </Button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Lesson Category (only for LESSON) */}
      {appointmentType === "LESSON" && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-2"
        >
          <Label>Ders Kategorisi</Label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {LESSON_CATEGORIES.map((cat) => {
              const price = lessonCategoryPricing?.[cat];
              const isSelected = lessonCategory === cat;
              return (
                <motion.div key={cat} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    className="w-full text-xs flex flex-col h-auto py-2 gap-0.5"
                    onClick={() => onCategorySelect(cat)}
                  >
                    <span className="font-medium">{LESSON_CATEGORY_LABELS[cat]}</span>
                    {typeof price === "number" && (
                      <span className={cn("text-[10px]", isSelected ? "opacity-90" : "text-muted-foreground")}>
                        {formatCurrency(price, { decimals: 0 })}
                      </span>
                    )}
                  </Button>
                </motion.div>
              );
            })}
          </div>
          {lessonCategory === "" && (
            <p className="flex items-center gap-1 text-[11px] text-amber-600">
              <AlertTriangle className="h-3 w-3" />
              Devam etmek icin ders kategorisi secimi zorunludur
            </p>
          )}
        </motion.div>
      )}

      {/* Trainer */}
      <div className="space-y-2">
        <Label className="flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5" />
          Antrenör Tercihi
        </Label>
        {trailRideTrainerRequired && (
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800 mb-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <p>Arazi binisi icin antrenor secimi zorunludur.</p>
          </div>
        )}
        <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
          {/* No preference option */}
          <motion.div
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => onTrainerSelect("")}
            className={cn(
              "flex items-center justify-between rounded-lg border-2 p-2.5 transition-colors cursor-pointer",
              selectedTrainerId === ""
                ? "border-primary bg-primary/5"
                : "border-transparent bg-muted/40 hover:border-muted-foreground/20"
            )}
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-bold">
                ?
              </div>
              <span className="text-sm font-medium">Tercih yok (otomatik atanır)</span>
            </div>
            {selectedTrainerId === "" && (
              <Check className="h-4 w-4 text-primary" />
            )}
          </motion.div>

          {trainersWithAvailability.map((t) => (
            <motion.div
              key={t.id}
              whileHover={!t.busy ? { scale: 1.01 } : undefined}
              whileTap={!t.busy ? { scale: 0.99 } : undefined}
              onClick={() => !t.busy && onTrainerSelect(t.id)}
              className={cn(
                "flex items-center justify-between rounded-lg border-2 p-2.5 transition-colors",
                t.busy
                  ? "opacity-50 cursor-not-allowed border-transparent bg-muted/20"
                  : "cursor-pointer",
                !t.busy && selectedTrainerId === t.id
                  ? "border-primary bg-primary/5"
                  : !t.busy
                    ? "border-transparent bg-muted/40 hover:border-muted-foreground/20"
                    : ""
              )}
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-xs font-bold">
                  {t.displayName
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div>
                  <span className="text-sm font-medium">{t.displayName}</span>
                  {t.busy && (
                    <p className="flex items-center gap-1 text-[11px] text-orange-600">
                      <Clock className="h-3 w-3" />
                      Bu saatte meşgul
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {t.busy && (
                  <Badge variant="outline" className="text-[10px] bg-orange-50 text-orange-700 border-orange-200">
                    Meşgul
                  </Badge>
                )}
                {selectedTrainerId === t.id && !t.busy && (
                  <Check className="h-4 w-4 text-primary" />
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-2">
        <Label>Notlar (Opsiyonel)</Label>
        <Textarea
          placeholder="Randevu ile ilgili eklemek istediğiniz notlar..."
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          rows={2}
        />
      </div>
    </div>
  );
}

// ===========================================================================
// Step 4 - Confirmation
// ===========================================================================

function StepConfirmation({
  formData,
  arenas,
  horses,
  trainers,
  duration,
  isOwnerRide,
  riderId,
  lessonCategoryPricing,
  memberCanChooseHorse,
  coexistenceCheck,
  groupQuotaCheck,
}: {
  formData: BookingFormData;
  arenas: BookingArena[];
  horses: BookingHorse[];
  trainers: BookingTrainer[];
  duration: string;
  isOwnerRide?: boolean;
  riderId?: string;
  lessonCategoryPricing?: Record<LessonCategory, number>;
  memberCanChooseHorse?: boolean;
  coexistenceCheck?: CoexistenceResult | null;
  groupQuotaCheck?: { count: number; quota: number; full: boolean } | null;
}) {
  const [time, arenaId] = formData.timeSlot
    ? formData.timeSlot.split("|")
    : ["", ""];
  const dur = parseInt(duration) || 60;
  const arena = arenas.find((a) => a.id === arenaId);
  const horse = horses.find((h) => h.id === formData.horseId);
  const trainer = trainers.find((t) => t.id === formData.trainerId);
  const endTime = time ? addMinutes(time, dur) : "";

  const dateStr = formData.date
    ? `${formData.date.getDate()} ${TURKISH_MONTHS[formData.date.getMonth()]} ${formData.date.getFullYear()}`
    : "-";

  const isLessonWithCategory =
    formData.appointmentType === "LESSON" && formData.lessonCategory !== "";
  const lessonPrice = isLessonWithCategory && formData.lessonCategory
    ? lessonCategoryPricing?.[formData.lessonCategory]
    : undefined;

  const rows = [
    {
      label: "Tür",
      value: formData.appointmentType
        ? isOwnerRide
          ? getAppointmentDisplayLabel("OWNER_RIDE", formData.appointmentType as AppointmentType)
          : APPOINTMENT_TYPE_LABELS[formData.appointmentType as AppointmentType]
        : "-",
      icon: CheckCircle,
    },
    ...(isLessonWithCategory && formData.lessonCategory
      ? [
          {
            label: "Kategori",
            value:
              typeof lessonPrice === "number"
                ? `${LESSON_CATEGORY_LABELS[formData.lessonCategory]} - ${formatCurrency(lessonPrice, { decimals: 0 })}`
                : LESSON_CATEGORY_LABELS[formData.lessonCategory],
            icon: Info,
          },
        ]
      : []),
    { label: "Tarih", value: dateStr, icon: CalendarDays },
    {
      label: "Saat",
      value: time ? `${time} - ${endTime} (${dur} dk)` : "-",
      icon: Clock,
    },
    { label: "Manej", value: arena?.name ?? "-", icon: MapPin },
    {
      label: "At",
      value:
        memberCanChooseHorse === false
          ? "Kulup tarafindan atanacak"
          : horse?.name ?? "-",
      icon: Hexagon,
    },
    {
      label: "Antrenör",
      value: trainer?.displayName ?? "Otomatik atanacak",
      icon: GraduationCap,
    },
  ];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Randevu bilgilerinizi kontrol edin
      </p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg border bg-muted/30 p-4 space-y-3"
      >
        {rows.map(({ label, value, icon: Icon }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="flex items-center gap-3 text-sm"
          >
            <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="w-16 text-muted-foreground">{label}:</span>
            <span className="font-medium">{value}</span>
          </motion.div>
        ))}
      </motion.div>

      {/* At kulup tarafindan atanacak bilgisi */}
      {memberCanChooseHorse === false && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800"
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <p>At kulup tarafindan atanacaktir.</p>
        </motion.div>
      )}

      {/* Manej birliktelik kurali engeli (HARD) */}
      {coexistenceCheck?.severity === "BLOCK" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border-2 border-red-300 bg-red-50 p-3 text-xs text-red-800"
        >
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            <span className="font-bold">Manej Kurali Engeli</span>
          </div>
          <ul className="ml-6 list-disc space-y-0.5">
            {coexistenceCheck.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          <p className="ml-6 mt-1 font-medium">
            Bu randevu olusturulamaz. Lutfen farkli bir saat veya at secin.
          </p>
        </motion.div>
      )}

      {/* Manej birliktelik uyarisi (WARN) */}
      {coexistenceCheck?.severity === "WARN" && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
        >
          <div className="flex items-center gap-2 mb-1">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span className="font-bold">Manej Kurali Uyarisi</span>
          </div>
          <ul className="ml-6 list-disc space-y-0.5">
            {coexistenceCheck.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </motion.div>
      )}

      {/* Grup binisi kotasi dolu (HARD) */}
      {groupQuotaCheck?.full && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-start gap-2 rounded-lg border-2 border-red-300 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
          <p>
            <span className="font-bold">Grup binisi kotasi dolu</span> ({groupQuotaCheck.count}/{groupQuotaCheck.quota}).
            Bu saatte yeni grup binisi randevusu olusturulamaz. Lutfen farkli bir saat secin.
          </p>
        </motion.div>
      )}

      {/* Owner approval info */}
      {horse?.ownerId && riderId && horse.ownerId !== riderId ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Bu at baska bir sahibe aittir. Randevu olusturulursa once at sahibinin onayi gerekecektir.
          </p>
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800"
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <p>
            Randevunuz olusturulduktan sonra yonetici onayina gonderilecektir.
          </p>
        </motion.div>
      )}
    </div>
  );
}
