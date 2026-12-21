"use client";

import { useState, useMemo, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  CalendarDays,
  Hexagon,
  User,
  GraduationCap,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Clock,
  Check,
  Info,
  Settings,
  Calendar,
  Tag,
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { toSafeDate } from "@/lib/date-utils";
import type {
  Arena,
  Horse,
  User as UserType,
  Appointment,
  AppointmentType,
  RiderLevel,
  LevelCompatibility,
  WizardStartMode,
  LessonCategory,
  ArenaLevelMixPolicy,
  CoexistenceResult,
} from "@benimkulubum/shared";
import {
  APPOINTMENT_TYPE_LABELS,
  MEMBER_SELECTABLE_TYPES,
  RIDER_LEVEL_LABELS,
  ARENA_TYPE_LABELS,
  LESSON_CATEGORIES,
  LESSON_CATEGORY_LABELS,
  checkLevelCompatibility,
  checkArenaCoexistence,
  getAppointmentDisplayLabel,
  generateTimeSlots,
  formatCurrency,
} from "@benimkulubum/shared";
import {
  checkRiderConflict,
} from "./conflict-checker";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STEP_LABELS: Record<string, { label: string; icon: LucideIcon }> = {
  rider: { label: "Binici", icon: User },
  mode: { label: "Mod", icon: Settings },
  arena: { label: "Manej", icon: MapPin },
  datetime: { label: "Tarih/Saat", icon: CalendarDays },
  horse: { label: "At", icon: Hexagon },
  trainer: { label: "Antrenor/Tur", icon: GraduationCap },
  confirm: { label: "Onay", icon: CheckCircle },
};

const STEP_CONFIGS: Record<WizardStartMode, string[]> = {
  DATE_FIRST: ["rider", "mode", "arena", "datetime", "horse", "trainer", "confirm"],
  HORSE_FIRST: ["rider", "mode", "horse", "arena", "datetime", "trainer", "confirm"],
  TRAINER_FIRST: ["rider", "mode", "trainer", "arena", "datetime", "horse", "confirm"],
};

const TURKISH_MONTHS = [
  "Ocak",
  "Subat",
  "Mart",
  "Nisan",
  "Mayis",
  "Haziran",
  "Temmuz",
  "Agustos",
  "Eylul",
  "Ekim",
  "Kasim",
  "Aralik",
];

const TURKISH_DAYS_SHORT = ["Pzt", "Sal", "Car", "Per", "Cum", "Cmt", "Paz"];

const DEFAULT_DURATIONS = [
  { value: "30", label: "30 dk" },
  { value: "45", label: "45 dk" },
  { value: "60", label: "60 dk" },
];

const DEFAULT_TIME_SLOTS = generateTimeSlots();

const LEVEL_COLORS: Record<RiderLevel, string> = {
  BEGINNER: "bg-green-100 text-green-800 border-green-200",
  INTERMEDIATE: "bg-blue-100 text-blue-800 border-blue-200",
  ADVANCED: "bg-purple-100 text-purple-800 border-purple-200",
};

// ---------------------------------------------------------------------------
// Availability Helpers
// ---------------------------------------------------------------------------

function safeTimeStr(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "seconds" in t) {
    const d = new Date((t as any).seconds * 1000);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  return "00:00";
}

function timesOverlap(s1: string, e1: string, s2: string, e2: string): boolean {
  return s1 < e2 && s2 < e1;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Filter appointments for conflict checking: exclude self (editing) and cancelled */
function getActiveAppointments(
  appointments: Appointment[],
  excludeId?: string
): Appointment[] {
  return appointments.filter(
    (a) => a.id !== excludeId && a.status !== "CANCELLED"
  );
}

// ---------------------------------------------------------------------------
// Props & Form State
// ---------------------------------------------------------------------------

interface WizardFormData {
  arenaId: string;
  date: Date | null;
  startTime: string;
  duration: string;
  horseId: string;
  riderId: string;
  trainerId: string;
  appointmentType: AppointmentType | "";
  lessonCategory: string;
  notes: string;
  trainerInstruction: string;
}

interface AppointmentWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: WizardFormData) => void;
  arenas: Arena[];
  horses: Horse[];
  riders: UserType[];
  trainers: UserType[];
  initialData?: Partial<WizardFormData>;
  existingAppointments?: Appointment[];
  excludeAppointmentId?: string;
  ownerPriorityWindow?: { start: string; end: string };
  timeSlots?: string[];
  durationOptions?: { value: string; label: string }[];
  defaultDuration?: number;
  memberSelectableTypes?: AppointmentType[];
  levelCompatibilityMatrix?: Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>;
  bookingLeadTimeHours?: number;
  timeSlotEnd?: string;
  dailyLimitEnforcement?: "SOFT" | "HARD";
  lessonCategoryPricing?: Record<LessonCategory, number>;
  defaultWizardMode?: WizardStartMode;
  coexistenceRules?: { blockStallionMareMix: boolean; levelMixPolicy: ArenaLevelMixPolicy };
  groupRideQuota?: number;
  levelSelectableTypes?: Record<RiderLevel, AppointmentType[]>;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function AppointmentWizard({
  open,
  onOpenChange,
  onSubmit,
  arenas,
  horses,
  riders,
  trainers,
  initialData,
  existingAppointments = [],
  excludeAppointmentId,
  ownerPriorityWindow,
  timeSlots,
  durationOptions,
  defaultDuration,
  memberSelectableTypes,
  levelCompatibilityMatrix,
  bookingLeadTimeHours,
  timeSlotEnd: timeSlotEndProp,
  dailyLimitEnforcement,
  lessonCategoryPricing,
  defaultWizardMode,
  coexistenceRules,
  groupRideQuota,
  levelSelectableTypes,
}: AppointmentWizardProps) {
  const effectiveTimeSlots = useMemo(() => timeSlots ?? DEFAULT_TIME_SLOTS, [timeSlots]);
  const effectiveDurations = useMemo(() => durationOptions ?? DEFAULT_DURATIONS, [durationOptions]);
  const effectiveSelectableTypes = useMemo(() => memberSelectableTypes ?? MEMBER_SELECTABLE_TYPES, [memberSelectableTypes]);
  const isEditing = !!initialData;
  const activeApts = useMemo(
    () => getActiveAppointments(existingAppointments, excludeAppointmentId),
    [existingAppointments, excludeAppointmentId]
  );
  const [step, setStep] = useState(0);
  const [slideDir, setSlideDir] = useState(1);
  const [wizardMode, setWizardMode] = useState<WizardStartMode>(defaultWizardMode ?? "DATE_FIRST");
  const [formData, setFormData] = useState<WizardFormData>({
    arenaId: "",
    date: null,
    startTime: "",
    duration: "60",
    horseId: "",
    riderId: "",
    trainerId: "",
    appointmentType: "",
    lessonCategory: "",
    notes: "",
    trainerInstruction: "",
  });
  const [levelFilter, setLevelFilter] = useState<RiderLevel | "ALL">("ALL");

  // Dynamic step config based on wizardMode
  const currentSteps = STEP_CONFIGS[wizardMode];
  const currentStepId = currentSteps[step] ?? "rider";
  const totalSteps = currentSteps.length;

  // Reset on open/close — pre-fill with initialData when editing
  const handleOpenChange = useCallback(
    (v: boolean) => {
      if (!v) {
        setStep(0);
        setWizardMode(defaultWizardMode ?? "DATE_FIRST");
        setFormData({
          arenaId: "",
          date: null,
          startTime: "",
          duration: "60",
          horseId: "",
          riderId: "",
          trainerId: "",
          appointmentType: "",
          lessonCategory: "",
          notes: "",
          trainerInstruction: "",
        });
        setLevelFilter("ALL");
      } else if (initialData) {
        setStep(0);
        setWizardMode(defaultWizardMode ?? "DATE_FIRST");
        setFormData({
          arenaId: initialData.arenaId ?? "",
          date: initialData.date ?? null,
          startTime: initialData.startTime ?? "",
          duration: initialData.duration ?? "60",
          horseId: initialData.horseId ?? "",
          riderId: initialData.riderId ?? "",
          trainerId: initialData.trainerId ?? "",
          appointmentType: initialData.appointmentType ?? "",
          lessonCategory: initialData.lessonCategory ?? "",
          notes: initialData.notes ?? "",
          trainerInstruction: initialData.trainerInstruction ?? "",
        });
      }
      onOpenChange(v);
    },
    [onOpenChange, initialData, defaultWizardMode]
  );

  // Sync formData when dialog opens with initialData (edit mode)
  useEffect(() => {
    if (open && initialData) {
      setFormData({
        arenaId: initialData.arenaId ?? "",
        date: initialData.date ?? null,
        startTime: initialData.startTime ?? "",
        duration: initialData.duration ?? "60",
        horseId: initialData.horseId ?? "",
        riderId: initialData.riderId ?? "",
        trainerId: initialData.trainerId ?? "",
        appointmentType: initialData.appointmentType ?? "",
        lessonCategory: initialData.lessonCategory ?? "",
        notes: initialData.notes ?? "",
        trainerInstruction: initialData.trainerInstruction ?? "",
      });
    }
  }, [open, initialData]);

  // Apply default wizard start mode whenever the dialog opens
  useEffect(() => {
    if (open) {
      setWizardMode(defaultWizardMode ?? "DATE_FIRST");
    }
  }, [open, defaultWizardMode]);

  // Step validation
  const canGoNext = useMemo(() => {
    switch (currentStepId) {
      case "rider":
        return formData.riderId !== "";
      case "mode":
        return true; // auto-advances on selection
      case "arena":
        return formData.arenaId !== "";
      case "datetime":
        return formData.date !== null && formData.startTime !== "";
      case "horse":
        return formData.horseId !== "";
      case "trainer":
        return formData.appointmentType !== "";
      case "confirm":
        return true;
      default:
        return false;
    }
  }, [currentStepId, formData]);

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

  // Handle mode selection: set mode, reset fields that depend on order, auto-advance
  const handleModeSelect = (mode: WizardStartMode) => {
    setWizardMode(mode);
    // Reset fields after rider (keep riderId)
    setFormData((d) => ({
      ...d,
      arenaId: "",
      date: null,
      startTime: "",
      horseId: "",
      trainerId: "",
      appointmentType: "",
      lessonCategory: "",
      notes: "",
      trainerInstruction: "",
    }));
    setLevelFilter("ALL");
    // Auto-advance to next step
    setSlideDir(1);
    setStep((s) => s + 1);
  };

  const handleSubmit = () => {
    onSubmit(formData);
    handleOpenChange(false);
  };

  // Slide animation
  const slideVariants = {
    enter: (d: number) => ({ x: d > 0 ? 80 : -80, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -80 : 80, opacity: 0 }),
  };

  // Selected entities for summary
  const selectedArena = arenas.find((a) => a.id === formData.arenaId);
  const selectedHorse = horses.find((h) => h.id === formData.horseId);
  const selectedRider = riders.find((r) => r.id === formData.riderId);
  const selectedTrainer = trainers.find((t) => t.id === formData.trainerId);

  // Detect owner ride: rider using their own horse
  const isOwnerRide = useMemo(() => {
    if (!selectedHorse || !selectedRider) return false;
    return !!selectedHorse.ownerId && (selectedHorse.ownerId === selectedRider.id || selectedHorse.ownerId === selectedRider.uid);
  }, [selectedHorse, selectedRider]);

  // Check if rider is a horse owner (owns any horse)
  const selectedRiderOwnedHorseIds = useMemo(() => {
    if (!selectedRider) return new Set<string>();
    const ids = new Set<string>();
    horses.forEach((h) => {
      if (h.ownerId && (h.ownerId === selectedRider.id || h.ownerId === selectedRider.uid)) {
        ids.add(h.id);
      }
    });
    return ids;
  }, [selectedRider, horses]);

  const isRiderOwner = selectedRiderOwnedHorseIds.size > 0;

  // Check if selected time slot overlaps with owner priority window
  const isTimeInOwnerWindow = useMemo(() => {
    if (!ownerPriorityWindow || !formData.startTime) return false;
    const dur = parseInt(formData.duration) || 60;
    const endTime = calculateEndTime(formData.startTime, dur);
    return formData.startTime < ownerPriorityWindow.end && endTime > ownerPriorityWindow.start;
  }, [ownerPriorityWindow, formData.startTime, formData.duration]);

  // Rider conflict check: does this rider already have an appointment at this time?
  const riderConflict = useMemo(() => {
    if (!formData.riderId || !formData.date || !formData.startTime) return null;
    const dur = parseInt(formData.duration) || 60;
    const startDt = new Date(formData.date.getFullYear(), formData.date.getMonth(), formData.date.getDate(),
      ...formData.startTime.split(":").map(Number) as [number, number]);
    const endDt = new Date(startDt.getTime() + dur * 60000);
    const result = checkRiderConflict(formData.riderId, startDt, endDt, activeApts);
    return result.hasConflict ? result : null;
  }, [formData.riderId, formData.date, formData.startTime, formData.duration, activeApts]);

  // Level compatibility check for selected horse + rider
  const levelCompat = useMemo(() => {
    if (!selectedRider || !selectedHorse || !levelCompatibilityMatrix) return null;
    const riderLevel = selectedRider.riderLevel ?? "BEGINNER";
    return checkLevelCompatibility(riderLevel as RiderLevel, selectedHorse.level as RiderLevel, levelCompatibilityMatrix);
  }, [selectedRider, selectedHorse, levelCompatibilityMatrix]);

  const selectedRiderLevel = selectedRider?.riderLevel as RiderLevel | undefined;

  // GROUP_RIDE quota check (soft for admin): overlapping GROUP_RIDE count in same arena+slot
  const groupRideQuotaExceeded = useMemo(() => {
    if (!groupRideQuota || !formData.arenaId || !formData.date || !formData.startTime) return false;
    const dur = parseInt(formData.duration) || 60;
    const endTime = calculateEndTime(formData.startTime, dur);
    const count = activeApts.filter(
      (a) =>
        a.arenaId === formData.arenaId &&
        (a.type === "GROUP_RIDE" || a.subType === "GROUP_RIDE") &&
        isSameDay(toSafeDate(a.date), formData.date!) &&
        timesOverlap(formData.startTime, endTime, safeTimeStr(a.startTime), safeTimeStr(a.endTime))
    ).length;
    return count >= groupRideQuota;
  }, [groupRideQuota, formData.arenaId, formData.date, formData.startTime, formData.duration, activeApts]);

  // Arena coexistence check (soft for admin): stallion/mare mix + level mix policy
  const coexistenceResult = useMemo<CoexistenceResult | null>(() => {
    if (!coexistenceRules || !formData.arenaId || !formData.date || !formData.startTime) return null;
    const dur = parseInt(formData.duration) || 60;
    const endTime = calculateEndTime(formData.startTime, dur);
    const overlapping = activeApts.filter(
      (a) =>
        a.arenaId === formData.arenaId &&
        isSameDay(toSafeDate(a.date), formData.date!) &&
        timesOverlap(formData.startTime, endTime, safeTimeStr(a.startTime), safeTimeStr(a.endTime))
    );
    if (overlapping.length === 0) return null;
    const occupants = overlapping.map((a) => {
      const h = horses.find((x) => x.id === a.horseId);
      const r = riders.find((x) => x.id === a.riderId);
      return {
        horseGender: h?.gender,
        horseName: h?.name,
        riderLevel: r?.riderLevel as RiderLevel | undefined,
      };
    });
    const result = checkArenaCoexistence(
      {
        horseGender: selectedHorse?.gender,
        horseName: selectedHorse?.name,
        riderLevel: selectedRider?.riderLevel as RiderLevel | undefined,
      },
      occupants,
      coexistenceRules
    );
    return result.severity === "OK" ? null : result;
  }, [coexistenceRules, formData.arenaId, formData.date, formData.startTime, formData.duration, activeApts, horses, riders, selectedHorse, selectedRider]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Randevuyu Duzenle" : "Yeni Randevu Olustur"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Randevu bilgilerini guncelleyin" : "Adim adim randevu bilgilerini girin"}
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="flex items-center justify-center gap-0 py-4 overflow-x-auto">
          {currentSteps.map((stepId, i) => {
            const stepMeta = STEP_LABELS[stepId];
            if (!stepMeta) return null;
            const StepIcon = stepMeta.icon;
            const isActive = i === step;
            const isCompleted = i < step;
            return (
              <div key={stepId} className="flex items-center">
                <motion.div
                  animate={{
                    scale: isActive ? 1.1 : 1,
                    backgroundColor: isActive
                      ? "hsl(var(--primary))"
                      : isCompleted
                      ? "hsl(var(--primary))"
                      : "hsl(var(--muted))",
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-colors",
                    (isActive || isCompleted)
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
                {i < totalSteps - 1 && (
                  <div
                    className={cn(
                      "mx-1 h-[2px] w-6",
                      i < step ? "bg-primary" : "bg-muted"
                    )}
                  />
                )}
              </div>
            );
          })}
        </div>

        <div className="text-center text-sm font-medium text-muted-foreground mb-2">
          Adim {step + 1}: {STEP_LABELS[currentStepId]?.label ?? ""}
        </div>

        <Separator />

        {/* Step Content */}
        <div className="min-h-[340px] py-4">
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
              {currentStepId === "rider" && (
                <StepRider
                  riders={riders}
                  selected={formData.riderId}
                  onSelect={(id) => {
                    if (id !== formData.riderId) {
                      setFormData((d) => ({ ...d, riderId: id, horseId: "" }));
                    }
                  }}
                  isLocked={isEditing}
                  horses={horses}
                />
              )}
              {currentStepId === "mode" && (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Randevu olusturma akisini secin
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {(
                      [
                        {
                          mode: "DATE_FIRST" as WizardStartMode,
                          icon: Calendar,
                          title: "Tarih ile Basla",
                          desc: "Once tarih ve saat secin, sonra musait at ve antrenor gorun",
                        },
                        {
                          mode: "HORSE_FIRST" as WizardStartMode,
                          icon: Hexagon,
                          title: "At ile Basla",
                          desc: "Once at secin, sonra musait tarihler ve antrenorleri gorun",
                        },
                        {
                          mode: "TRAINER_FIRST" as WizardStartMode,
                          icon: GraduationCap,
                          title: "Antrenor ile Basla",
                          desc: "Once antrenor secin, sonra musait tarihler ve atlari gorun",
                        },
                      ] as const
                    ).map((opt) => {
                      const OptIcon = opt.icon;
                      return (
                        <motion.div
                          key={opt.mode}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleModeSelect(opt.mode)}
                          className={cn(
                            "cursor-pointer rounded-lg border-2 p-4 transition-colors flex flex-col items-center text-center gap-2",
                            wizardMode === opt.mode
                              ? "border-primary bg-primary/5"
                              : "border-transparent bg-muted/40 hover:border-muted-foreground/20"
                          )}
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                            <OptIcon className="h-5 w-5 text-primary" />
                          </div>
                          <h4 className="font-medium text-sm">{opt.title}</h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {opt.desc}
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              )}
              {currentStepId === "arena" && (
                <StepArena
                  arenas={arenas}
                  selected={formData.arenaId}
                  onSelect={(id) => setFormData((d) => ({ ...d, arenaId: id }))}
                  initialValue={isEditing ? initialData?.arenaId : undefined}
                />
              )}
              {currentStepId === "datetime" && (
                <StepDateTime
                  date={formData.date}
                  startTime={formData.startTime}
                  duration={formData.duration}
                  arenaId={formData.arenaId}
                  arenaCapacity={selectedArena?.capacity ?? 1}
                  existingAppointments={activeApts}
                  onDateChange={(d) => setFormData((f) => ({ ...f, date: d }))}
                  onStartTimeChange={(t) =>
                    setFormData((f) => ({ ...f, startTime: t }))
                  }
                  onDurationChange={(d) =>
                    setFormData((f) => ({ ...f, duration: d }))
                  }
                  ownerPriorityWindow={ownerPriorityWindow}
                  isRiderOwner={isRiderOwner}
                  initialStartTime={isEditing ? initialData?.startTime : undefined}
                  timeSlots={effectiveTimeSlots}
                  durationOptions={effectiveDurations}
                  bookingLeadTimeHours={bookingLeadTimeHours}
                  timeSlotEnd={timeSlotEndProp}
                />
              )}
              {currentStepId === "horse" && (
                <StepHorse
                  horses={horses}
                  selected={formData.horseId}
                  onSelect={(id) => setFormData((d) => ({ ...d, horseId: id }))}
                  levelFilter={levelFilter}
                  onLevelFilterChange={setLevelFilter}
                  selectedDate={formData.date}
                  selectedTime={formData.startTime}
                  duration={formData.duration}
                  existingAppointments={activeApts}
                  isTimeInOwnerWindow={isTimeInOwnerWindow}
                  selectedRiderOwnedHorseIds={selectedRiderOwnedHorseIds}
                  initialValue={isEditing ? initialData?.horseId : undefined}
                  riderLevel={selectedRider?.riderLevel as RiderLevel | undefined}
                  levelCompatibilityMatrix={levelCompatibilityMatrix}
                  dailyLimitEnforcement={dailyLimitEnforcement}
                />
              )}
              {currentStepId === "trainer" && (
                <StepTrainerType
                  trainers={trainers}
                  selectedTrainerId={formData.trainerId}
                  onTrainerSelect={(id) =>
                    setFormData((d) => ({ ...d, trainerId: id }))
                  }
                  appointmentType={formData.appointmentType}
                  onTypeSelect={(t) =>
                    setFormData((d) => ({
                      ...d,
                      appointmentType: t,
                      lessonCategory: t === "LESSON" ? d.lessonCategory : "",
                    }))
                  }
                  notes={formData.notes}
                  onNotesChange={(n) =>
                    setFormData((d) => ({ ...d, notes: n }))
                  }
                  selectedDate={formData.date}
                  selectedTime={formData.startTime}
                  duration={formData.duration}
                  existingAppointments={activeApts}
                  isOwnerRide={isOwnerRide}
                  memberSelectableTypes={effectiveSelectableTypes}
                  riderLevel={selectedRiderLevel}
                  levelSelectableTypes={levelSelectableTypes}
                  lessonCategory={formData.lessonCategory}
                  onLessonCategorySelect={(c) =>
                    setFormData((d) => ({ ...d, lessonCategory: c }))
                  }
                  lessonCategoryPricing={lessonCategoryPricing}
                  trainerInstruction={formData.trainerInstruction}
                  onTrainerInstructionChange={(v) =>
                    setFormData((d) => ({ ...d, trainerInstruction: v }))
                  }
                  groupRideQuota={groupRideQuota}
                  groupRideQuotaExceeded={groupRideQuotaExceeded}
                />
              )}
              {currentStepId === "confirm" && (
                <StepConfirmation
                  formData={formData}
                  arena={selectedArena}
                  horse={selectedHorse}
                  rider={selectedRider}
                  trainer={selectedTrainer}
                  isOwnerRide={isOwnerRide}
                  riderConflict={riderConflict}
                  levelCompat={levelCompat}
                  lessonCategoryPricing={lessonCategoryPricing}
                  groupRideQuota={groupRideQuota}
                  groupRideQuotaExceeded={groupRideQuotaExceeded}
                  coexistence={coexistenceResult}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <Separator />

        {/* Footer */}
        <div className="flex items-center justify-between pt-2">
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

          {currentStepId === "mode" ? (
            <p className="text-xs text-muted-foreground">Devam etmek icin bir akis secin</p>
          ) : step < totalSteps - 1 ? (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                onClick={goNext}
                disabled={!canGoNext}
                className="gap-1.5"
              >
                Ileri
                <ChevronRight className="h-4 w-4" />
              </Button>
            </motion.div>
          ) : (
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button onClick={handleSubmit} className="gap-1.5">
                <CheckCircle className="h-4 w-4" />
                {isEditing ? "Guncelle" : "Randevu Olustur"}
              </Button>
            </motion.div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ===========================================================================
// Step 2 - Arena Selection
// ===========================================================================

function StepArena({
  arenas,
  selected,
  onSelect,
  initialValue,
}: {
  arenas: Arena[];
  selected: string;
  onSelect: (id: string) => void;
  initialValue?: string;
}) {
  const activeArenas = arenas.filter((a) => a.isActive);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Randevu icin bir manej secin
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {activeArenas.map((arena) => (
          <motion.div
            key={arena.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onSelect(arena.id)}
            className={cn(
              "cursor-pointer rounded-lg border-2 p-4 transition-colors",
              selected === arena.id
                ? "border-primary bg-primary/5"
                : "border-transparent bg-muted/40 hover:border-muted-foreground/20"
            )}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-medium">{arena.name}</h4>
                  {initialValue === arena.id && (
                    <Badge variant="outline" className="text-[10px] bg-blue-50 text-blue-700 border-blue-200">
                      Mevcut
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {ARENA_TYPE_LABELS[arena.type]}
                </p>
              </div>
              {selected === arena.id && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500 }}
                >
                  <Check className="h-5 w-5 text-primary" />
                </motion.div>
              )}
            </div>
            <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
              <span>Kapasite: {arena.capacity}</span>
              {arena.dimensions && <span>{arena.dimensions}</span>}
            </div>
            <div className="mt-1.5 flex flex-wrap gap-1">
              {arena.hasLighting && (
                <Badge variant="outline" className="text-[10px]">
                  Aydinlatma
                </Badge>
              )}
              {arena.hasMirrors && (
                <Badge variant="outline" className="text-[10px]">
                  Ayna
                </Badge>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

// ===========================================================================
// Step 3 - Date & Time
// ===========================================================================

function StepDateTime({
  date,
  startTime,
  duration,
  arenaId,
  arenaCapacity,
  existingAppointments,
  onDateChange,
  onStartTimeChange,
  onDurationChange,
  ownerPriorityWindow,
  isRiderOwner,
  initialStartTime,
  timeSlots,
  durationOptions,
  bookingLeadTimeHours,
  timeSlotEnd,
}: {
  date: Date | null;
  startTime: string;
  duration: string;
  arenaId: string;
  arenaCapacity: number;
  existingAppointments: Appointment[];
  onDateChange: (d: Date) => void;
  onStartTimeChange: (t: string) => void;
  onDurationChange: (d: string) => void;
  ownerPriorityWindow?: { start: string; end: string };
  isRiderOwner?: boolean;
  initialStartTime?: string;
  timeSlots: string[];
  durationOptions: { value: string; label: string }[];
  bookingLeadTimeHours?: number;
  timeSlotEnd?: string;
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

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Tarih ve saat bilgilerini secin
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* Mini calendar */}
        <div className="rounded-lg border p-3">
          <div className="flex items-center justify-between mb-2">
            <motion.div whileTap={{ scale: 0.9 }}>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() =>
                  setViewMonth(new Date(year, month - 1, 1))
                }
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
                onClick={() =>
                  setViewMonth(new Date(year, month + 1, 1))
                }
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

        {/* Time & Duration */}
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Sure</Label>
            <div className="grid grid-cols-3 gap-2">
              {durationOptions.map((d) => (
                <motion.div key={d.value} whileTap={{ scale: 0.95 }}>
                  <Button
                    variant={duration === d.value ? "default" : "outline"}
                    size="sm"
                    className="w-full"
                    onClick={() => onDurationChange(d.value)}
                  >
                    {d.label}
                  </Button>
                </motion.div>
              ))}
            </div>
          </div>

          {/* TODO: integrate with booking flow - check arenaScheduleOverrides for selected arena+date:
              - If override.isClosed: show red warning "Bu manej secili tarihte kapalidir" and disable time slots
              - If override.customHours: adjust available time slots to use customHours.start/end instead of default */}
          {date && (
            <TimeSlotGrid
              date={date}
              startTime={startTime}
              duration={duration}
              arenaId={arenaId}
              arenaCapacity={arenaCapacity}
              existingAppointments={existingAppointments}
              onSelect={onStartTimeChange}
              ownerPriorityWindow={ownerPriorityWindow}
              isRiderOwner={isRiderOwner}
              timeSlots={timeSlots}
              bookingLeadTimeHours={bookingLeadTimeHours}
              timeSlotEnd={timeSlotEnd}
            />
          )}

          {date && startTime && initialStartTime && initialStartTime !== startTime && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-xs text-amber-800 flex items-center gap-1.5"
            >
              <Info className="h-3.5 w-3.5 shrink-0" />
              Mevcut: {initialStartTime}
            </motion.div>
          )}

          {date && startTime && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg bg-muted/50 p-3 text-sm"
            >
              <div className="font-medium">Secilen Zaman</div>
              <div className="text-muted-foreground">
                {date.getDate()} {TURKISH_MONTHS[date.getMonth()]}{" "}
                {date.getFullYear()}, {startTime} -{" "}
                {calculateEndTime(startTime, parseInt(duration))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}

function calculateEndTime(start: string, durationMin: number): string {
  const [h, m] = start.split(":").map(Number);
  const totalMin = h * 60 + m + durationMin;
  const endH = Math.floor(totalMin / 60);
  const endM = totalMin % 60;
  return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Time Slot Grid with availability
// ---------------------------------------------------------------------------

function TimeSlotGrid({
  date,
  startTime,
  duration,
  arenaId,
  arenaCapacity,
  existingAppointments,
  onSelect,
  ownerPriorityWindow,
  isRiderOwner,
  timeSlots: slots,
  bookingLeadTimeHours,
  timeSlotEnd,
}: {
  date: Date;
  startTime: string;
  duration: string;
  arenaId: string;
  arenaCapacity: number;
  existingAppointments: Appointment[];
  onSelect: (t: string) => void;
  ownerPriorityWindow?: { start: string; end: string };
  isRiderOwner?: boolean;
  timeSlots: string[];
  bookingLeadTimeHours?: number;
  timeSlotEnd?: string;
}) {
  const slotsWithAvailability = useMemo(() => {
    const dur = parseInt(duration) || 60;
    const cap = arenaCapacity || 1;
    const now = new Date();
    const leadTimeMs = (bookingLeadTimeHours ?? 0) * 3600000;
    const closingMinutes = timeSlotEnd ? (() => { const [h, m] = timeSlotEnd.split(":").map(Number); return h * 60 + m; })() : null;

    return slots.map((slot) => {
      const endSlot = calculateEndTime(slot, dur);
      const overlapping = existingAppointments.filter(
        (a) =>
          a.arenaId === arenaId &&
          isSameDay(toSafeDate(a.date), date) &&
          timesOverlap(slot, endSlot, safeTimeStr(a.startTime), safeTimeStr(a.endTime))
      ).length;
      const inOwnerWindow = ownerPriorityWindow
        ? slot < ownerPriorityWindow.end && endSlot > ownerPriorityWindow.start
        : false;
      // Non-owner riders cannot select owner priority window slots
      const blockedByOwner = inOwnerWindow && isRiderOwner === false;

      // Lead time warning (soft for admin)
      let leadTimeWarning = false;
      if (leadTimeMs > 0) {
        const [sh, sm] = slot.split(":").map(Number);
        const slotDateTime = new Date(date.getFullYear(), date.getMonth(), date.getDate(), sh, sm);
        leadTimeWarning = (slotDateTime.getTime() - now.getTime()) < leadTimeMs;
      }

      // End time exceeds working hours (hard block)
      let exceedsEnd = false;
      if (closingMinutes !== null) {
        const [eh, em] = endSlot.split(":").map(Number);
        exceedsEnd = (eh * 60 + em) > closingMinutes;
      }

      return { time: slot, booked: overlapping >= cap || blockedByOwner || exceedsEnd, count: overlapping, capacity: cap, inOwnerWindow, blockedByOwner, leadTimeWarning, exceedsEnd };
    });
  }, [date, duration, arenaId, arenaCapacity, existingAppointments, ownerPriorityWindow, isRiderOwner, slots, bookingLeadTimeHours, timeSlotEnd]);

  return (
    <div className="space-y-2">
      <Label className="flex items-center gap-1.5">
        <Clock className="h-3.5 w-3.5" />
        Baslangic Saati
      </Label>
      <div className="grid grid-cols-4 gap-1.5 max-h-[160px] overflow-y-auto pr-1">
        {slotsWithAvailability.map(({ time, booked, count, capacity, inOwnerWindow, blockedByOwner, leadTimeWarning, exceedsEnd }) => (
          <Button
            key={time}
            variant={startTime === time ? "default" : booked ? "ghost" : "outline"}
            size="sm"
            className={cn(
              "text-xs relative",
              booked && !blockedByOwner && !exceedsEnd && "opacity-40 cursor-not-allowed line-through",
              blockedByOwner && "opacity-40 cursor-not-allowed bg-green-50/50 border-green-200",
              exceedsEnd && "opacity-40 cursor-not-allowed border-red-200",
              !booked && count > 0 && startTime !== time && "border-amber-300 text-amber-700",
              !booked && leadTimeWarning && startTime !== time && "border-amber-300 bg-amber-50/50",
              !booked && inOwnerWindow && !blockedByOwner && startTime !== time && !leadTimeWarning && "border-green-300 bg-green-50"
            )}
            disabled={booked}
            onClick={() => onSelect(time)}
            title={
              exceedsEnd
                ? "Secilen sure ile randevu bitis saati calisma saatlerini asiyor"
                : leadTimeWarning
                  ? `Uyari: Minimum ${bookingLeadTimeHours} saat onceden rezervasyon onerilir`
                  : undefined
            }
          >
            {time}
            {!booked && count > 0 && capacity > 1 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-100 text-[8px] font-bold text-amber-700 border border-amber-300">
                {count}
              </span>
            )}
            {!blockedByOwner && !booked && inOwnerWindow && (
              <span className="absolute -top-1 -left-1 flex h-3 w-3 items-center justify-center rounded-full bg-green-500 text-[7px] text-white font-bold">
                S
              </span>
            )}
            {blockedByOwner && (
              <span className="absolute -top-1 -left-1 flex h-3 w-3 items-center justify-center rounded-full bg-green-600 text-[7px] text-white font-bold">
                🔒
              </span>
            )}
            {!booked && leadTimeWarning && (
              <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full bg-amber-400 text-[7px] text-white font-bold">
                !
              </span>
            )}
          </Button>
        ))}
      </div>
      {ownerPriorityWindow && isRiderOwner === false && (
        <p className="flex items-center gap-1.5 text-[11px] text-amber-700">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          {ownerPriorityWindow.start} - {ownerPriorityWindow.end} arasi sahip binisi saatleri (bu binici at sahibi degil)
        </p>
      )}
      {ownerPriorityWindow && isRiderOwner && (
        <p className="flex items-center gap-1.5 text-[11px] text-green-700">
          <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-green-500 text-[7px] text-white font-bold">S</span>
          {ownerPriorityWindow.start} - {ownerPriorityWindow.end} arasi sahip binisi oncelikli saatler
        </p>
      )}
    </div>
  );
}

// ===========================================================================
// Step 4 - Horse Selection
// ===========================================================================

function StepHorse({
  horses,
  selected,
  onSelect,
  levelFilter,
  onLevelFilterChange,
  selectedDate,
  selectedTime,
  duration,
  existingAppointments,
  isTimeInOwnerWindow,
  selectedRiderOwnedHorseIds,
  initialValue,
  riderLevel,
  levelCompatibilityMatrix,
  dailyLimitEnforcement,
}: {
  horses: Horse[];
  selected: string;
  onSelect: (id: string) => void;
  levelFilter: RiderLevel | "ALL";
  onLevelFilterChange: (l: RiderLevel | "ALL") => void;
  selectedDate: Date | null;
  selectedTime: string;
  duration: string;
  existingAppointments: Appointment[];
  isTimeInOwnerWindow?: boolean;
  selectedRiderOwnedHorseIds?: Set<string>;
  initialValue?: string;
  riderLevel?: RiderLevel;
  levelCompatibilityMatrix?: Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>;
  dailyLimitEnforcement?: "SOFT" | "HARD";
}) {
  const activeHorses = horses.filter((h) => h.isActive);
  const filtered =
    levelFilter === "ALL"
      ? activeHorses
      : activeHorses.filter((h) => h.level === levelFilter);

  // Owner window restriction: only rider's own horses when in owner priority window
  const ownerWindowActive = isTimeInOwnerWindow && !!selectedRiderOwnedHorseIds && selectedRiderOwnedHorseIds.size > 0;

  // Check horse availability: time conflict + daily limits + owner restriction + level compatibility
  const horsesWithAvailability = useMemo(() => {
    if (!selectedDate || !selectedTime) return filtered.map((h) => ({ ...h, booked: false, dailyWarning: "", ownerRestricted: false, levelCompat: null as LevelCompatibility | null, dailyLimitBlocked: false }));
    const dur = parseInt(duration) || 60;
    const endTime = calculateEndTime(selectedTime, dur);
    return filtered.map((h) => {
      // 1. Time conflict
      const booked = existingAppointments.some(
        (a) =>
          a.horseId === h.id &&
          isSameDay(toSafeDate(a.date), selectedDate) &&
          timesOverlap(selectedTime, endTime, safeTimeStr(a.startTime), safeTimeStr(a.endTime))
      );
      // 2. Daily limits
      const dayApts = existingAppointments.filter(
        (a) => a.horseId === h.id && isSameDay(toSafeDate(a.date), selectedDate)
      );
      const dailyLessonCount = dayApts.length;
      const dailyMinutes = dayApts.reduce((sum, a) => sum + (a.durationMinutes || 0), 0) + dur;
      let dailyWarning = "";
      if (h.maxDailyLessons && dailyLessonCount >= h.maxDailyLessons) {
        dailyWarning = `Gunluk ders limiti doldu (${dailyLessonCount}/${h.maxDailyLessons})`;
      } else if (h.maxDailyWorkMinutes && dailyMinutes > h.maxDailyWorkMinutes) {
        dailyWarning = `Gunluk calisma suresi asilacak (${dailyMinutes}/${h.maxDailyWorkMinutes} dk)`;
      }
      // 3. Owner window: block horses owned by OTHER owners, allow club + own horses
      const isOtherOwnerHorse = !!h.ownerId && !selectedRiderOwnedHorseIds!.has(h.id);
      const ownerRestricted = ownerWindowActive && isOtherOwnerHorse;
      // 4. Level compatibility
      const lc = riderLevel && h.level
        ? checkLevelCompatibility(riderLevel, h.level as RiderLevel, levelCompatibilityMatrix)
        : null;
      // 5. Daily limit hard enforcement
      const dailyLimitBlocked = dailyLimitEnforcement === "HARD" && dailyWarning !== "";
      return { ...h, booked, dailyWarning, ownerRestricted, levelCompat: lc, dailyLimitBlocked };
    })
    .filter((h) => h.levelCompat !== "INCOMPATIBLE")
    .sort((a, b) => {
      // Rider's own horses first, then by compatibility (COMPATIBLE > CONDITIONAL)
      const aOwned = selectedRiderOwnedHorseIds?.has(a.id) ? 0 : 1;
      const bOwned = selectedRiderOwnedHorseIds?.has(b.id) ? 0 : 1;
      if (aOwned !== bOwned) return aOwned - bOwned;
      const compatOrder: Record<string, number> = { COMPATIBLE: 0, CONDITIONAL: 1 };
      const aCompat = a.levelCompat ? (compatOrder[a.levelCompat] ?? 2) : 2;
      const bCompat = b.levelCompat ? (compatOrder[b.levelCompat] ?? 2) : 2;
      return aCompat - bCompat;
    });
  }, [filtered, selectedDate, selectedTime, duration, existingAppointments, ownerWindowActive, selectedRiderOwnedHorseIds, riderLevel, levelCompatibilityMatrix, dailyLimitEnforcement]);

  const initialHorseName = initialValue ? horses.find((h) => h.id === initialValue)?.name : undefined;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Randevu icin bir at secin</p>
        <Select
          value={levelFilter}
          onValueChange={(v) => onLevelFilterChange(v as RiderLevel | "ALL")}
        >
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Seviye" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tum Seviyeler</SelectItem>
            <SelectItem value="BEGINNER">Baslangic</SelectItem>
            <SelectItem value="INTERMEDIATE">Orta</SelectItem>
            <SelectItem value="ADVANCED">Ileri</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {initialHorseName && (
        <div className="flex items-center gap-1.5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
          <Info className="h-3.5 w-3.5 shrink-0" />
          Mevcut secim: <strong>{initialHorseName}</strong>
        </div>
      )}

      {ownerWindowActive && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-800">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <p>Sahip binisi saati — baska sahiplerin atlari bu saatte secilemez</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 max-h-[280px] overflow-y-auto pr-1">
        {horsesWithAvailability.map((horse) => {
          const isDisabled = horse.booked || horse.ownerRestricted || horse.dailyLimitBlocked;
          const isOwnedHorse = !!horse.ownerId;
          const isRiderOwnHorse = selectedRiderOwnedHorseIds?.has(horse.id);
          return (
            <motion.div
              key={horse.id}
              whileHover={!isDisabled ? { scale: 1.02 } : undefined}
              whileTap={!isDisabled ? { scale: 0.98 } : undefined}
              onClick={() => !isDisabled && onSelect(horse.id)}
              className={cn(
                "rounded-lg border-2 p-3 transition-colors",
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
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="font-medium">{horse.name}</h4>
                  {horse.breed && (
                    <p className="text-xs text-muted-foreground">{horse.breed}</p>
                  )}
                  {horse.dailyWarning && !horse.booked && !horse.ownerRestricted && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-1 text-[11px] text-amber-600 mt-0.5"
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {horse.dailyWarning}
                    </motion.p>
                  )}
                  {horse.ownerRestricted && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-1 text-[11px] text-green-700 mt-0.5"
                    >
                      <Info className="h-3 w-3" />
                      Bu saatte sadece binicinin kendi ati secilebilir
                    </motion.p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {isRiderOwnHorse && (
                    <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">
                      Kendi Atiniz
                    </Badge>
                  )}
                  {isOwnedHorse && !isRiderOwnHorse && (
                    <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">
                      Sahip Ati
                    </Badge>
                  )}
                  {horse.ownerRestricted && (
                    <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">
                      Kisitli
                    </Badge>
                  )}
                  {horse.booked && !horse.ownerRestricted && (
                    <Badge variant="outline" className="text-[10px] bg-red-50 text-red-700 border-red-200">
                      Dolu
                    </Badge>
                  )}
                  {!horse.booked && !horse.ownerRestricted && horse.dailyWarning && (
                    <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                      Limit
                    </Badge>
                  )}
                  {!horse.booked && !horse.ownerRestricted && !horse.dailyWarning && (
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]", LEVEL_COLORS[horse.level])}
                    >
                      {RIDER_LEVEL_LABELS[horse.level]}
                    </Badge>
                  )}
                  {horse.levelCompat === "CONDITIONAL" && !horse.booked && !horse.ownerRestricted && (
                    <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200">
                      Kosullu
                    </Badge>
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
              </div>
            </motion.div>
          );
        })}
        {horsesWithAvailability.length === 0 && (
          <div className="col-span-2 py-8 text-center text-sm text-muted-foreground">
            Bu seviyede uygun at bulunamadi
          </div>
        )}
      </div>
    </div>
  );
}

// ===========================================================================
// Step 1 - Rider Selection
// ===========================================================================

function StepRider({
  riders,
  selected,
  onSelect,
  isLocked,
  horses,
}: {
  riders: UserType[];
  selected: string;
  onSelect: (id: string) => void;
  isLocked?: boolean;
  horses?: Horse[];
}) {
  // Check which riders own a horse
  const riderOwnershipMap = useMemo(() => {
    const map = new Map<string, boolean>();
    if (!horses) return map;
    riders.forEach((r) => {
      const ownsHorse = horses.some(
        (h) => h.ownerId && (h.ownerId === r.id || h.ownerId === r.uid)
      );
      map.set(r.id, ownsHorse);
    });
    return map;
  }, [riders, horses]);

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Binici secin</p>

      {isLocked && (
        <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs text-blue-800">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <p>Binici duzenleme sirasinda degistirilemez</p>
        </div>
      )}

      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
        {riders.map((rider) => {
          const riderLevel = rider.riderLevel ?? "BEGINNER";
          const isOwner = riderOwnershipMap.get(rider.id) ?? false;
          const isDisabled = isLocked && selected !== rider.id;

          return (
            <motion.div
              key={rider.id}
              whileHover={!isDisabled ? { scale: 1.01 } : undefined}
              whileTap={!isDisabled ? { scale: 0.99 } : undefined}
              onClick={() => !isLocked && onSelect(rider.id)}
              className={cn(
                "flex items-center justify-between rounded-lg border-2 p-3 transition-colors",
                isDisabled
                  ? "cursor-not-allowed border-transparent opacity-40 bg-muted/20"
                  : selected === rider.id
                  ? "cursor-pointer border-primary bg-primary/5"
                  : "cursor-pointer border-transparent bg-muted/40 hover:border-muted-foreground/20"
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-bold">
                  {rider.displayName
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{rider.displayName}</span>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px]", LEVEL_COLORS[riderLevel])}
                    >
                      {RIDER_LEVEL_LABELS[riderLevel]}
                    </Badge>
                    {isOwner && (
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-green-50 text-green-700 border-green-200"
                      >
                        At Sahibi
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {selected === rider.id && (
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
      </div>
    </div>
  );
}

// ===========================================================================
// Step 5 - Trainer & Type
// ===========================================================================

function StepTrainerType({
  trainers,
  selectedTrainerId,
  onTrainerSelect,
  appointmentType,
  onTypeSelect,
  notes,
  onNotesChange,
  selectedDate,
  selectedTime,
  duration,
  existingAppointments,
  isOwnerRide,
  memberSelectableTypes: selectableTypes,
  riderLevel,
  levelSelectableTypes,
  lessonCategory,
  onLessonCategorySelect,
  lessonCategoryPricing,
  trainerInstruction,
  onTrainerInstructionChange,
  groupRideQuota,
  groupRideQuotaExceeded,
}: {
  trainers: UserType[];
  selectedTrainerId: string;
  onTrainerSelect: (id: string) => void;
  appointmentType: AppointmentType | "";
  onTypeSelect: (t: AppointmentType) => void;
  notes: string;
  onNotesChange: (n: string) => void;
  selectedDate: Date | null;
  selectedTime: string;
  duration: string;
  existingAppointments: Appointment[];
  isOwnerRide?: boolean;
  memberSelectableTypes: AppointmentType[];
  riderLevel?: RiderLevel;
  levelSelectableTypes?: Record<RiderLevel, AppointmentType[]>;
  lessonCategory: string;
  onLessonCategorySelect: (c: string) => void;
  lessonCategoryPricing?: Record<LessonCategory, number>;
  trainerInstruction: string;
  onTrainerInstructionChange: (v: string) => void;
  groupRideQuota?: number;
  groupRideQuotaExceeded?: boolean;
}) {
  // Check trainer availability
  const trainersWithAvailability = useMemo(() => {
    if (!selectedDate || !selectedTime) return trainers.map((t) => ({ ...t, busy: false }));
    const endTime = calculateEndTime(selectedTime, parseInt(duration) || 60);
    return trainers.map((t) => {
      const busy = existingAppointments.some(
        (a) =>
          a.trainerId === t.id &&
          isSameDay(toSafeDate(a.date), selectedDate) &&
          timesOverlap(selectedTime, endTime, safeTimeStr(a.startTime), safeTimeStr(a.endTime))
      );
      return { ...t, busy };
    });
  }, [trainers, selectedDate, selectedTime, duration, existingAppointments]);

  return (
    <div className="space-y-5">
      {/* Trainer */}
      <div className="space-y-2">
        <Label className="flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5" />
          Antrenor (Opsiyonel)
        </Label>
        <div className="space-y-2">
          {trainersWithAvailability.map((t) => (
            <motion.div
              key={t.id}
              whileHover={!t.busy ? { scale: 1.01 } : undefined}
              whileTap={!t.busy ? { scale: 0.99 } : undefined}
              onClick={() => !t.busy && onTrainerSelect(t.id)}
              className={cn(
                "flex items-center justify-between rounded-lg border-2 p-3 transition-colors",
                t.busy
                  ? "opacity-50 cursor-not-allowed border-transparent bg-muted/20"
                  : selectedTrainerId === t.id
                  ? "cursor-pointer border-primary bg-primary/5"
                  : "cursor-pointer border-transparent bg-muted/40 hover:border-muted-foreground/20"
              )}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-muted text-xs font-bold">
                  {t.displayName
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")
                    .toUpperCase()}
                </div>
                <div>
                  <span className="font-medium">{t.displayName}</span>
                  {t.busy && (
                    <p className="flex items-center gap-1 text-[11px] text-orange-600 mt-0.5">
                      <Clock className="h-3 w-3" />
                      Bu saatte baska dersi var
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {t.busy && (
                  <Badge variant="outline" className="text-[10px] bg-orange-50 text-orange-700 border-orange-200">
                    Mesgul
                  </Badge>
                )}
                {selectedTrainerId === t.id && !t.busy && (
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
          ))}
        </div>
      </div>

      {/* Appointment Type */}
      <div className="space-y-2">
        <Label>Randevu Turu</Label>
        {isOwnerRide && (
          <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-2.5 text-xs text-green-800 mb-2">
            <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <p>Binici kendi atini kullaniyor — bu randevu <strong>Sahip Binisi</strong> olarak kaydedilecek.</p>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {selectableTypes.map((type) => {
            const outOfLevel =
              !!levelSelectableTypes &&
              !!riderLevel &&
              !(levelSelectableTypes[riderLevel] ?? []).includes(type);
            return (
              <motion.div key={type} whileTap={{ scale: 0.95 }} className="relative">
                <Button
                  variant={appointmentType === type ? "default" : "outline"}
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => onTypeSelect(type)}
                >
                  {APPOINTMENT_TYPE_LABELS[type]}
                </Button>
                {outOfLevel && (
                  <span
                    className="absolute -top-1.5 -right-1 rounded-full border border-amber-300 bg-amber-100 px-1.5 py-px text-[8px] font-bold text-amber-700"
                    title="Binici seviyesi icin onerilmeyen tur (admin yine de secebilir)"
                  >
                    Seviye Disi
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>

        {appointmentType === "TRAIL_RIDE" && riderLevel !== "ADVANCED" && !selectedTrainerId && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <p>Arazi binisi icin ileri seviye disindaki binicilerde antrenor onerilir</p>
          </motion.div>
        )}

        {appointmentType === "GROUP_RIDE" && groupRideQuotaExceeded && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-800"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <p>
              Bu saatte gruplu binis kotasi dolu
              {groupRideQuota ? ` (kota: ${groupRideQuota})` : ""}. Yine de devam
              edebilirsiniz (admin yetkisi).
            </p>
          </motion.div>
        )}
      </div>

      {/* Lesson Category (only for LESSON type) */}
      {appointmentType === "LESSON" && (
        <div className="space-y-2">
          <Label className="flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5" />
            Ders Kategorisi
          </Label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {LESSON_CATEGORIES.map((cat) => (
              <motion.div key={cat} whileTap={{ scale: 0.95 }}>
                <Button
                  variant={lessonCategory === cat ? "default" : "outline"}
                  size="sm"
                  className="w-full h-auto flex-col gap-0.5 py-2 text-xs"
                  onClick={() =>
                    onLessonCategorySelect(lessonCategory === cat ? "" : cat)
                  }
                >
                  <span>{LESSON_CATEGORY_LABELS[cat]}</span>
                  {lessonCategoryPricing?.[cat] != null && (
                    <span className="text-[10px] opacity-80">
                      {formatCurrency(lessonCategoryPricing[cat])}
                    </span>
                  )}
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Notes */}
      <div className="space-y-2">
        <Label>Notlar (Opsiyonel)</Label>
        <Textarea
          placeholder="Randevu ile ilgili eklemek istediginiz notlar..."
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          rows={3}
        />
      </div>

      {/* Trainer Instruction (hidden from student) */}
      <div className="space-y-2">
        <Label>Antrenor Talimati (Opsiyonel)</Label>
        <Textarea
          placeholder="Antrenore iletilecek ozel talimat..."
          value={trainerInstruction}
          onChange={(e) => onTrainerInstructionChange(e.target.value)}
          rows={2}
        />
        <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs text-blue-800">
          <Info className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <p>Bu talimat ogrenciye gosterilmez, sadece antrenor ve yonetici gorur</p>
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// Step 6 - Confirmation
// ===========================================================================

function StepConfirmation({
  formData,
  arena,
  horse,
  rider,
  trainer,
  isOwnerRide,
  riderConflict,
  levelCompat,
  lessonCategoryPricing,
  groupRideQuota,
  groupRideQuotaExceeded,
  coexistence,
}: {
  formData: WizardFormData;
  arena?: Arena;
  horse?: Horse;
  rider?: UserType;
  trainer?: UserType;
  isOwnerRide?: boolean;
  riderConflict?: { hasConflict: boolean; conflictingAppointment?: Appointment } | null;
  levelCompat?: LevelCompatibility | null;
  lessonCategoryPricing?: Record<LessonCategory, number>;
  groupRideQuota?: number;
  groupRideQuotaExceeded?: boolean;
  coexistence?: CoexistenceResult | null;
}) {
  const endTime = formData.startTime
    ? calculateEndTime(formData.startTime, parseInt(formData.duration))
    : "";

  const dateStr = formData.date
    ? `${formData.date.getDate()} ${TURKISH_MONTHS[formData.date.getMonth()]} ${formData.date.getFullYear()}`
    : "-";

  const rows = [
    { label: "Manej", value: arena?.name ?? "-", icon: MapPin },
    {
      label: "Tarih",
      value: dateStr,
      icon: CalendarDays,
    },
    {
      label: "Saat",
      value: formData.startTime ? `${formData.startTime} - ${endTime}` : "-",
      icon: Clock,
    },
    { label: "At", value: horse?.name ?? "-", icon: Hexagon },
    { label: "Binici", value: rider?.displayName ?? "-", icon: User },
    {
      label: "Antrenor",
      value: trainer?.displayName ?? "Belirtilmedi",
      icon: GraduationCap,
    },
    {
      label: "Tur",
      value: formData.appointmentType
        ? isOwnerRide
          ? getAppointmentDisplayLabel("OWNER_RIDE", formData.appointmentType as AppointmentType)
          : APPOINTMENT_TYPE_LABELS[formData.appointmentType as AppointmentType]
        : "-",
      icon: CheckCircle,
    },
  ];

  if (formData.lessonCategory) {
    const cat = formData.lessonCategory as LessonCategory;
    const price = lessonCategoryPricing?.[cat];
    rows.push({
      label: "Kategori",
      value: `${LESSON_CATEGORY_LABELS[cat]}${price != null ? ` (${formatCurrency(price)})` : ""}`,
      icon: Tag,
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Lutfen randevu bilgilerini kontrol edin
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
            <span className="w-20 text-muted-foreground">{label}:</span>
            <span className="font-medium">{value}</span>
          </motion.div>
        ))}

        {formData.notes && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="pt-2 border-t text-sm"
          >
            <span className="text-muted-foreground">Notlar: </span>
            <span>{formData.notes}</span>
          </motion.div>
        )}

        {formData.trainerInstruction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
            className="pt-2 border-t text-sm"
          >
            <span className="text-muted-foreground">Antrenor Talimati: </span>
            <span>{formData.trainerInstruction}</span>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Bu talimat ogrenciye gosterilmez
            </p>
          </motion.div>
        )}
      </motion.div>

      {/* GROUP_RIDE quota warning (soft) */}
      {formData.appointmentType === "GROUP_RIDE" && groupRideQuotaExceeded && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-lg border-2 border-amber-300 bg-amber-50 p-3 text-xs text-amber-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            <strong>Grup kotasi doldu:</strong> Bu saatte gruplu binis kotasi
            {groupRideQuota ? ` (${groupRideQuota})` : ""} asilmis durumda. Yine de
            devam edebilirsiniz (admin yetkisi).
          </p>
        </motion.div>
      )}

      {/* Arena coexistence warning (soft for admin) */}
      {coexistence && coexistence.severity !== "OK" && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "flex items-start gap-2 rounded-lg border-2 p-3 text-xs",
            coexistence.severity === "BLOCK"
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-amber-300 bg-amber-50 text-amber-800"
          )}
        >
          <AlertTriangle
            className={cn(
              "h-4 w-4 shrink-0 mt-0.5",
              coexistence.severity === "BLOCK" ? "text-red-600" : "text-amber-600"
            )}
          />
          <div className="space-y-1">
            <p>
              <strong>Manej birlikte kullanim uyarisi:</strong>
            </p>
            <ul className="list-disc pl-4 space-y-0.5">
              {coexistence.reasons.map((reason, i) => (
                <li key={i}>{reason}</li>
              ))}
            </ul>
            <p>Yine de devam edebilirsiniz (admin yetkisi).</p>
          </div>
        </motion.div>
      )}

      {/* Rider conflict warning */}
      {riderConflict?.hasConflict && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-lg border-2 border-red-300 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
          <p>
            <strong>Binici cakismasi:</strong> Bu binici secilen saatte baska bir randevusu var.
            Yine de devam edebilirsiniz (admin yetkisi).
          </p>
        </motion.div>
      )}

      {/* Level incompatibility warning */}
      {levelCompat === "INCOMPATIBLE" && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-lg border-2 border-red-300 bg-red-50 p-3 text-xs text-red-800"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
          <p>
            <strong>Seviye uyumsuzlugu:</strong> Bu binici ve at seviye olarak uyumsuzdur.
            Devam etmek istediginizden emin misiniz?
          </p>
        </motion.div>
      )}
      {levelCompat === "CONDITIONAL" && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-lg border-2 border-amber-300 bg-amber-50 p-3 text-xs text-amber-800"
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            <strong>Kosullu uyumluluk:</strong> Bu at-binici eslesmesi antrenor gozetimi gerektirebilir.
          </p>
        </motion.div>
      )}

      {/* Owner approval info */}
      {horse?.ownerId && rider && horse.ownerId !== rider.id && horse.ownerId !== (rider as any).uid && (
        <motion.div
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-start gap-2 rounded-lg border-2 border-amber-300 bg-amber-50 p-3 text-xs text-amber-800"
        >
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
          <p>
            <strong>Sahip onayi gerekli:</strong> Bu at baska bir sahibe aittir. Randevu olusturulursa once at sahibinin onayi gerekecektir.
          </p>
        </motion.div>
      )}
    </div>
  );
}
