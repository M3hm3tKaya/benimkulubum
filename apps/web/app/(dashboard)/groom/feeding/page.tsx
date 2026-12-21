"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wheat,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ChevronRight,
  Save,
  User,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import { useHorses, useFeedingPlans, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type FeedingSlotStatus = "completed" | "pending" | "skipped";
type ConsumptionLevel = "full" | "half" | "little" | "none";

interface FeedingSlot {
  id: string;
  time: string;
  feedType: string;
  amount: number;
  brand: string;
  status: FeedingSlotStatus;
  givenAmount?: number;
  consumed?: ConsumptionLevel;
  deviationNote?: string;
}

interface HorseFeedingPlan {
  horseId: string;
  horseName: string;
  avatarColor: string;
  nextFeedingTime: string;
  slots: FeedingSlot[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CONSUMPTION_OPTIONS: { value: ConsumptionLevel; label: string }[] = [
  { value: "full", label: "Tamamını yedi" },
  { value: "half", label: "Yarısını yedi" },
  { value: "little", label: "Az yedi" },
  { value: "none", label: "Yemedi" },
];

const AVATAR_INITIALS = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

const AVATAR_COLORS = [
  "bg-amber-500",
  "bg-blue-500",
  "bg-gray-500",
  "bg-emerald-500",
  "bg-rose-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
  "bg-cyan-500",
  "bg-violet-500",
];

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const slotVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function GroomFeedingPage() {
  const { user, userData } = useAuth();
  const { data: rawHorses, loading: horsesLoading } = useHorses();
  const { data: rawFeedingPlans, loading: feedingLoading } = useFeedingPlans();
  const { addItem: addFeedingLog } = useClubMutation("feedingLogs");

  const dataLoading = horsesLoading || feedingLoading;

  // Build horse feeding plans from Firestore
  const horseFeedingPlans: HorseFeedingPlan[] = useMemo(() => {
    return rawHorses.map((h, index) => {
      const horseId = h.id as string;
      const horseName = (h.name as string) || (h.displayName as string) || "Bilinmeyen At";
      const avatarColor = AVATAR_COLORS[index % AVATAR_COLORS.length];

      // Find feeding plan for this horse
      const plan = rawFeedingPlans.find(
        (fp) => (fp.horseId as string) === horseId && fp.isActive !== false
      );

      let slots: FeedingSlot[] = [];
      if (plan) {
        // Parse rations/meals from the feeding plan
        const meals = (plan.rations as unknown[]) || (plan.meals as unknown[]) || [];
        if (Array.isArray(meals)) {
          slots = meals.map((meal: unknown, idx: number) => {
            const m = meal as Record<string, unknown>;
            return {
              id: `${horseId}-s${idx}`,
              time: (m.time as string) || `${7 + idx * 5}:00`,
              feedType: (m.feedType as string) || (m.type as string) || "Kuru Yem",
              amount: (m.amount as number) || (m.kg as number) || 3,
              brand: (m.brand as string) || "",
              status: ((m.status as string) || "pending") as FeedingSlotStatus,
              givenAmount: m.givenAmount as number | undefined,
              consumed: m.consumed as ConsumptionLevel | undefined,
              deviationNote: m.deviationNote as string | undefined,
            };
          });
        }
      }

      // If no feeding plan found, create default slots
      if (slots.length === 0) {
        slots = [
          { id: `${horseId}-s0`, time: "07:00", feedType: "Kuru Yem", amount: 3, brand: "", status: "pending" },
          { id: `${horseId}-s1`, time: "12:00", feedType: "Kuru Yem", amount: 2.5, brand: "", status: "pending" },
          { id: `${horseId}-s2`, time: "18:00", feedType: "Kuru Yem", amount: 3, brand: "", status: "pending" },
        ];
      }

      // Find next feeding time
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const pendingSlots = slots.filter((s) => s.status === "pending");
      let nextFeedingTime = "";
      for (const slot of pendingSlots) {
        const [hh, mm] = slot.time.split(":").map(Number);
        if (hh * 60 + mm >= currentMinutes) {
          nextFeedingTime = slot.time;
          break;
        }
      }
      if (!nextFeedingTime && pendingSlots.length > 0) {
        nextFeedingTime = pendingSlots[0].time;
      }

      return {
        horseId,
        horseName,
        avatarColor,
        nextFeedingTime,
        slots,
      };
    });
  }, [rawHorses, rawFeedingPlans]);

  const [slotOverrides, setSlotOverrides] = useState<
    Record<string, Partial<FeedingSlot>>
  >({});
  const [selectedHorseId, setSelectedHorseId] = useState<string>("");
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [formGivenAmount, setFormGivenAmount] = useState<string>("");
  const [formConsumed, setFormConsumed] = useState<ConsumptionLevel | "">("");
  const [formDeviationNote, setFormDeviationNote] = useState<string>("");
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Set initial selected horse
  useMemo(() => {
    if (!selectedHorseId && horseFeedingPlans.length > 0) {
      setSelectedHorseId(horseFeedingPlans[0].horseId);
    }
  }, [horseFeedingPlans, selectedHorseId]);

  // Get merged horse data with overrides
  const horses: HorseFeedingPlan[] = useMemo(() => {
    return horseFeedingPlans.map((h) => ({
      ...h,
      slots: h.slots.map((s) => {
        const override = slotOverrides[s.id];
        if (!override) return s;
        return { ...s, ...override };
      }),
    }));
  }, [horseFeedingPlans, slotOverrides]);

  const selectedHorse = useMemo(
    () => horses.find((h) => h.horseId === selectedHorseId) ?? horses[0],
    [horses, selectedHorseId]
  );

  const activeSlot = useMemo(
    () => (selectedHorse ? selectedHorse.slots.find((s) => s.id === activeSlotId) ?? null : null),
    [selectedHorse, activeSlotId]
  );

  // Deviation percentage
  const deviationPercent = useMemo(() => {
    if (!activeSlot || !formGivenAmount) return 0;
    const given = parseFloat(formGivenAmount);
    if (isNaN(given) || activeSlot.amount === 0) return 0;
    return Math.abs(((given - activeSlot.amount) / activeSlot.amount) * 100);
  }, [activeSlot, formGivenAmount]);

  const hasDeviation = deviationPercent > 20;

  // Today summary
  const todaySummary = useMemo(() => {
    let total = 0;
    let completed = 0;
    horses.forEach((h) => {
      h.slots.forEach((s) => {
        total++;
        if (s.status === "completed") completed++;
      });
    });
    return { total, completed, percent: total > 0 ? Math.round((completed / total) * 100) : 0 };
  }, [horses]);

  const handleSelectSlot = useCallback(
    (slotId: string) => {
      if (!selectedHorse) return;
      const slot = selectedHorse.slots.find((s) => s.id === slotId);
      if (!slot || slot.status !== "pending") return;
      setActiveSlotId(slotId);
      setFormGivenAmount(String(slot.amount));
      setFormConsumed("");
      setFormDeviationNote("");
    },
    [selectedHorse]
  );

  const handleSave = useCallback(async () => {
    if (!activeSlot || !formConsumed || !selectedHorse) return;

    setSlotOverrides((prev) => ({
      ...prev,
      [activeSlot.id]: {
        status: "completed" as FeedingSlotStatus,
        givenAmount: parseFloat(formGivenAmount) || activeSlot.amount,
        consumed: formConsumed as ConsumptionLevel,
        deviationNote: formDeviationNote || undefined,
      },
    }));

    // Persist to Firestore
    try {
      await addFeedingLog({
        horseId: selectedHorse.horseId,
        date: new Date(),
        mealLabel: `${activeSlot.time} - ${activeSlot.feedType}`,
        givenAmount: parseFloat(formGivenAmount) || activeSlot.amount,
        consumptionLevel: formConsumed as ConsumptionLevel,
        notes: formDeviationNote || undefined,
        completedBy: userData?.id || user?.uid,
        completedAt: new Date(),
      });
    } catch (error) {
      console.error("Failed to save feeding log to Firestore:", error);
    }

    setSaveSuccess(activeSlotId);
    setActiveSlotId(null);

    setTimeout(() => setSaveSuccess(null), 2000);
  }, [activeSlot, activeSlotId, formConsumed, formGivenAmount, formDeviationNote, selectedHorse, addFeedingLog, user, userData]);

  // Per-horse summary
  const horseSummary = useMemo(() => {
    if (!selectedHorse) return { done: 0, total: 0 };
    const done = selectedHorse.slots.filter((s) => s.status === "completed").length;
    return { done, total: selectedHorse.slots.length };
  }, [selectedHorse]);

  if (dataLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6 max-w-2xl mx-auto">
        <LoadingSkeleton variant="card" count={1} />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  if (!selectedHorse) {
    return (
      <div className="p-4 sm:p-6 space-y-6 max-w-2xl mx-auto">
        <div className="text-center py-12 text-muted-foreground">
          <Wheat className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>Henüz at kaydı bulunmamaktadır.</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 space-y-6 max-w-2xl mx-auto"
    >
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Wheat className="h-6 w-6" />
          Beslenme Yönetimi
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Atlarınızın beslenme planlarını takip edin ve kayıt girin
        </p>
      </div>

      {/* Today Summary */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Bugünün Özeti</span>
              <span className="text-sm text-muted-foreground">
                {todaySummary.completed} / {todaySummary.total} yemleme
              </span>
            </div>
            <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
              <motion.div
                className="bg-green-500 h-3 rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${todaySummary.percent}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1 text-right">
              %{todaySummary.percent} tamamlandı
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Horse Selection - Horizontal Scroll */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          At Seçimi
        </h2>
        <div
          ref={scrollRef}
          className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 scrollbar-hide"
        >
          {horses.map((horse, index) => {
            const isSelected = horse.horseId === selectedHorseId;
            const done = horse.slots.filter((s) => s.status === "completed").length;
            const total = horse.slots.length;

            return (
              <motion.button
                key={horse.horseId}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.06 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setSelectedHorseId(horse.horseId);
                  setActiveSlotId(null);
                }}
                className={cn(
                  "flex-shrink-0 flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all min-w-[100px]",
                  isSelected
                    ? "border-primary bg-primary/5 shadow-md"
                    : "border-transparent bg-muted/50 hover:bg-muted"
                )}
              >
                <motion.div
                  className={cn(
                    "w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg",
                    horse.avatarColor
                  )}
                  animate={isSelected ? { scale: [1, 1.1, 1] } : {}}
                  transition={{ duration: 0.3 }}
                >
                  {AVATAR_INITIALS(horse.horseName)}
                </motion.div>
                <span className="text-sm font-medium truncate max-w-[90px]">
                  {horse.horseName}
                </span>
                <span className="text-xs text-muted-foreground">
                  {done}/{total} yemleme
                </span>
                {done < total && horse.nextFeedingTime && (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 py-0"
                  >
                    <Clock className="h-3 w-3 mr-1" />
                    {horse.nextFeedingTime}
                  </Badge>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Selected Horse Feeding Schedule */}
      <motion.div
        key={selectedHorseId}
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <div
                  className={cn(
                    "w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold",
                    selectedHorse.avatarColor
                  )}
                >
                  {AVATAR_INITIALS(selectedHorse.horseName)}
                </div>
                {selectedHorse.horseName} - Günlük Plan
              </CardTitle>
              <Badge variant="secondary">
                {horseSummary.done}/{horseSummary.total}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <AnimatePresence mode="wait">
              {selectedHorse.slots.map((slot, index) => {
                const isActive = activeSlotId === slot.id;
                const justSaved = saveSuccess === slot.id;

                return (
                  <motion.div
                    key={slot.id}
                    variants={slotVariants}
                    initial="hidden"
                    animate="visible"
                    transition={{ delay: index * 0.1 }}
                    layout
                  >
                    <motion.div
                      className={cn(
                        "rounded-xl border-2 p-4 transition-all",
                        slot.status === "completed"
                          ? "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/30"
                          : slot.status === "skipped"
                            ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30"
                            : isActive
                              ? "border-primary bg-primary/5 shadow-lg"
                              : "border-muted hover:border-muted-foreground/20 cursor-pointer"
                      )}
                      whileTap={
                        slot.status === "pending" && !isActive
                          ? { scale: 0.98 }
                          : {}
                      }
                      onClick={() => {
                        if (slot.status === "pending" && !isActive) {
                          handleSelectSlot(slot.id);
                        }
                      }}
                    >
                      {/* Slot Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {slot.status === "completed" || justSaved ? (
                            <motion.div
                              initial={justSaved ? { scale: 0 } : {}}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 300 }}
                            >
                              <CheckCircle2 className="h-7 w-7 text-green-500" />
                            </motion.div>
                          ) : slot.status === "skipped" ? (
                            <XCircle className="h-7 w-7 text-red-500" />
                          ) : (
                            <Clock className="h-7 w-7 text-yellow-500" />
                          )}
                          <div>
                            <p className="font-semibold text-base">{slot.time}</p>
                            <p className="text-sm text-muted-foreground">
                              {slot.feedType}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{slot.amount} kg</p>
                          <p className="text-xs text-muted-foreground">
                            {slot.brand}
                          </p>
                        </div>
                      </div>

                      {/* Completed info */}
                      {slot.status === "completed" && slot.givenAmount !== undefined && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          className="mt-3 pt-3 border-t border-green-200 dark:border-green-800"
                        >
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">
                              Verilen: {slot.givenAmount} kg
                            </span>
                            <span className="text-muted-foreground">
                              {CONSUMPTION_OPTIONS.find(
                                (c) => c.value === slot.consumed
                              )?.label ?? "-"}
                            </span>
                          </div>
                          {slot.deviationNote && (
                            <p className="text-xs text-muted-foreground mt-1 italic">
                              Not: {slot.deviationNote}
                            </p>
                          )}
                        </motion.div>
                      )}

                      {/* Pending indicator */}
                      {slot.status === "pending" && !isActive && (
                        <div className="mt-3 flex items-center justify-center text-sm text-muted-foreground">
                          <span>Kayıt girmek için dokunun</span>
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </div>
                      )}
                    </motion.div>

                    {/* Feeding Log Form */}
                    <AnimatePresence>
                      {isActive && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.3 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 p-4 rounded-xl border bg-card space-y-5">
                            {/* Plan details reminder */}
                            <div className="bg-muted/50 rounded-lg p-3">
                              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                                Plandaki Bilgiler
                              </p>
                              <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                  <span className="text-muted-foreground">
                                    Yem:{" "}
                                  </span>
                                  <span className="font-medium">
                                    {slot.feedType}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">
                                    Miktar:{" "}
                                  </span>
                                  <span className="font-medium">
                                    {slot.amount} kg
                                  </span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">
                                    Marka:{" "}
                                  </span>
                                  <span className="font-medium">
                                    {slot.brand || "-"}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground">
                                    Saat:{" "}
                                  </span>
                                  <span className="font-medium">
                                    {slot.time}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Given Amount */}
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Verilen Miktar (kg)
                              </label>
                              <Input
                                type="number"
                                step="0.1"
                                min="0"
                                value={formGivenAmount}
                                onChange={(e) =>
                                  setFormGivenAmount(e.target.value)
                                }
                                className="h-14 text-xl font-bold text-center"
                                placeholder="0.0"
                              />
                              {/* Deviation Warning */}
                              <AnimatePresence>
                                {hasDeviation && (
                                  <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -10 }}
                                    className="mt-2 flex items-center gap-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-3"
                                  >
                                    <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                                    <div>
                                      <p className="text-sm font-semibold">
                                        Sapma Uyarısı
                                      </p>
                                      <p className="text-xs">
                                        Planlanan miktardan %
                                        {Math.round(deviationPercent)} sapma var.
                                        Lütfen nedenini belirtin.
                                      </p>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>

                            {/* Consumption */}
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Tüketim
                              </label>
                              <div className="grid grid-cols-2 gap-2">
                                {CONSUMPTION_OPTIONS.map((option) => (
                                  <motion.button
                                    key={option.value}
                                    whileTap={{ scale: 0.95 }}
                                    onClick={() =>
                                      setFormConsumed(option.value)
                                    }
                                    className={cn(
                                      "p-3 rounded-xl border-2 text-sm font-medium transition-all text-center",
                                      formConsumed === option.value
                                        ? "border-primary bg-primary/10 text-primary"
                                        : "border-muted bg-muted/30 hover:bg-muted/50"
                                    )}
                                  >
                                    {option.label}
                                  </motion.button>
                                ))}
                              </div>
                            </div>

                            {/* Deviation Note */}
                            <div>
                              <label className="block text-sm font-medium mb-2">
                                Sapma Notu
                                {hasDeviation && (
                                  <span className="text-red-500 ml-1">
                                    (zorunlu)
                                  </span>
                                )}
                              </label>
                              <Textarea
                                value={formDeviationNote}
                                onChange={(e) =>
                                  setFormDeviationNote(e.target.value)
                                }
                                placeholder="Farklı miktar verilmesinin nedeni..."
                                className="min-h-[80px] text-base"
                              />
                            </div>

                            {/* Actions */}
                            <div className="flex gap-3">
                              <Button
                                variant="outline"
                                className="flex-1 h-14 text-base"
                                onClick={() => setActiveSlotId(null)}
                              >
                                İptal
                              </Button>
                              <motion.div
                                className="flex-1"
                                whileTap={{ scale: 0.97 }}
                              >
                                <Button
                                  className="w-full h-14 text-base font-semibold"
                                  disabled={
                                    !formConsumed ||
                                    (hasDeviation && !formDeviationNote.trim())
                                  }
                                  onClick={handleSave}
                                >
                                  <Save className="h-5 w-5 mr-2" />
                                  Kaydet
                                </Button>
                              </motion.div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </CardContent>
        </Card>
      </motion.div>

      {/* Per-horse Progress */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          Tüm Atların Durumu
        </h2>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-2"
        >
          {horses.map((horse) => {
            const done = horse.slots.filter(
              (s) => s.status === "completed"
            ).length;
            const total = horse.slots.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const allDone = done === total;

            return (
              <motion.div
                key={horse.horseId}
                variants={itemVariants}
                whileTap={{ scale: 0.98 }}
                onClick={() => {
                  setSelectedHorseId(horse.horseId);
                  setActiveSlotId(null);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors",
                  horse.horseId === selectedHorseId
                    ? "border-primary/50 bg-primary/5"
                    : "hover:bg-muted/50"
                )}
              >
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0",
                    horse.avatarColor
                  )}
                >
                  {AVATAR_INITIALS(horse.horseName)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium truncate">
                      {horse.horseName}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {done}/{total}
                    </span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                    <motion.div
                      className={cn(
                        "h-2 rounded-full",
                        allDone ? "bg-green-500" : "bg-amber-500"
                      )}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, ease: "easeOut" }}
                    />
                  </div>
                </div>
                {allDone && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 300 }}
                  >
                    <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
