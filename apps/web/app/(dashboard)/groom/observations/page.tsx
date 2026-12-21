"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  ThumbsUp,
  Minus,
  ThumbsDown,
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Camera,
  ImagePlus,
  X,
  Clock,
  Save,
  ChevronDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import { useHorses, useObservations, useClubMutation } from "@/lib/hooks/use-club-data";
import { useHorseMap } from "@/lib/hooks/use-entity-maps";
import { useAuth } from "@/lib/auth-context";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ObservationAppetite = "good" | "reduced" | "none";
type ObservationDroppings = "normal" | "soft" | "hard" | "diarrhea";
type ObservationBehavior = "calm" | "restless" | "lethargic" | "aggressive";
type ObservationFlag = "NORMAL" | "ATTENTION" | "URGENT";

interface ObservationEntry {
  id: string;
  horseId: string;
  horseName: string;
  avatarColor: string;
  time: string;
  appetite: ObservationAppetite;
  droppings: ObservationDroppings;
  behavior: ObservationBehavior;
  lameness: boolean;
  wounds: boolean;
  flag: ObservationFlag;
  notes?: string;
}

interface HorseOption {
  horseId: string;
  horseName: string;
  avatarColor: string;
  hasObservation: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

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
];

const APPETITE_OPTIONS: {
  value: ObservationAppetite;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: typeof ThumbsUp;
}[] = [
  {
    value: "good",
    label: "İyi",
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-50 dark:bg-green-950/30",
    borderColor: "border-green-500",
    icon: ThumbsUp,
  },
  {
    value: "reduced",
    label: "Azalmış",
    color: "text-yellow-600 dark:text-yellow-400",
    bgColor: "bg-yellow-50 dark:bg-yellow-950/30",
    borderColor: "border-yellow-500",
    icon: Minus,
  },
  {
    value: "none",
    label: "Yemiyor",
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-50 dark:bg-red-950/30",
    borderColor: "border-red-500",
    icon: ThumbsDown,
  },
];

const DROPPINGS_OPTIONS: {
  value: ObservationDroppings;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}[] = [
  {
    value: "normal",
    label: "Normal",
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-50 dark:bg-green-950/30",
    borderColor: "border-green-500",
  },
  {
    value: "soft",
    label: "Yumuşak",
    color: "text-yellow-600 dark:text-yellow-400",
    bgColor: "bg-yellow-50 dark:bg-yellow-950/30",
    borderColor: "border-yellow-500",
  },
  {
    value: "hard",
    label: "Sert",
    color: "text-orange-600 dark:text-orange-400",
    bgColor: "bg-orange-50 dark:bg-orange-950/30",
    borderColor: "border-orange-500",
  },
  {
    value: "diarrhea",
    label: "İshal",
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-50 dark:bg-red-950/30",
    borderColor: "border-red-500",
  },
];

const BEHAVIOR_OPTIONS: {
  value: ObservationBehavior;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
}[] = [
  {
    value: "calm",
    label: "Sakin",
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-50 dark:bg-green-950/30",
    borderColor: "border-green-500",
  },
  {
    value: "restless",
    label: "Huzursuz",
    color: "text-yellow-600 dark:text-yellow-400",
    bgColor: "bg-yellow-50 dark:bg-yellow-950/30",
    borderColor: "border-yellow-500",
  },
  {
    value: "lethargic",
    label: "Hareketsiz",
    color: "text-orange-600 dark:text-orange-400",
    bgColor: "bg-orange-50 dark:bg-orange-950/30",
    borderColor: "border-orange-500",
  },
  {
    value: "aggressive",
    label: "Saldırgan",
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-50 dark:bg-red-950/30",
    borderColor: "border-red-500",
  },
];

const FLAG_OPTIONS: {
  value: ObservationFlag;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: typeof CheckCircle2;
}[] = [
  {
    value: "NORMAL",
    label: "Normal",
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-50 dark:bg-green-950/30",
    borderColor: "border-green-500",
    icon: CheckCircle2,
  },
  {
    value: "ATTENTION",
    label: "Dikkat",
    color: "text-yellow-600 dark:text-yellow-400",
    bgColor: "bg-yellow-50 dark:bg-yellow-950/30",
    borderColor: "border-yellow-500",
    icon: AlertTriangle,
  },
  {
    value: "URGENT",
    label: "Acil",
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-50 dark:bg-red-950/30",
    borderColor: "border-red-500",
    icon: AlertOctagon,
  },
];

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

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function todayFormatted(): string {
  const d = new Date();
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function GroomObservationsPage() {
  const { user, userData } = useAuth();
  const { data: rawHorses, loading: horsesLoading } = useHorses();
  const { data: rawObservations, loading: observationsLoading } = useObservations();
  const { addItem: addObservation } = useClubMutation("observations");
  const horseMapLookup = useHorseMap();

  const dataLoading = horsesLoading || observationsLoading;

  // Build today's observations from Firestore
  const firestoreObservations: ObservationEntry[] = useMemo(() => {
    const today = new Date();
    return rawObservations
      .filter((obs) => {
        const obsDate = toDate(obs.date) || toDate(obs.createdAt);
        return obsDate ? isSameDay(obsDate, today) : false;
      })
      .map((obs, index) => ({
        id: (obs.id as string) || `obs_${index}`,
        horseId: (obs.horseId as string) || "",
        horseName: horseMapLookup[(obs.horseId as string) || ""] || "",
        avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
        time: (() => {
          const d = toDate(obs.date) || toDate(obs.createdAt);
          return d
            ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
            : "";
        })(),
        appetite: ((obs.appetite as string) || "good") as ObservationAppetite,
        droppings: ((obs.droppings as string) || "normal") as ObservationDroppings,
        behavior: ((obs.behavior as string) || "calm") as ObservationBehavior,
        lameness: (obs.lameness as boolean) || false,
        wounds: (obs.wounds as boolean) || false,
        flag: ((obs.flag as string) || "NORMAL").toUpperCase() as ObservationFlag,
        notes: (obs.notes as string) || undefined,
      }));
  }, [rawObservations, horseMapLookup]);

  // Build horse options
  const horseOptions: HorseOption[] = useMemo(() => {
    return rawHorses.map((h, index) => {
      const horseId = h.id as string;
      const horseName = (h.name as string) || (h.displayName as string) || "Bilinmeyen At";
      const hasObservation = firestoreObservations.some((obs) => obs.horseId === horseId);
      return {
        horseId,
        horseName,
        avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
        hasObservation,
      };
    });
  }, [rawHorses, firestoreObservations]);

  const [selectedHorseId, setSelectedHorseId] = useState<string>("");
  const [horses, setHorses] = useState<HorseOption[]>([]);
  const [localObservations, setLocalObservations] = useState<ObservationEntry[]>([]);

  // Sync from Firestore
  useEffect(() => {
    if (horseOptions.length > 0) {
      setHorses(horseOptions);
      if (!selectedHorseId) {
        setSelectedHorseId(horseOptions[0].horseId);
      }
    }
  }, [horseOptions, selectedHorseId]);

  useEffect(() => {
    setLocalObservations(firestoreObservations);
  }, [firestoreObservations]);

  // Merge observations
  const observations = localObservations;

  // Form state
  const [appetite, setAppetite] = useState<ObservationAppetite | "">("");
  const [droppings, setDroppings] = useState<ObservationDroppings | "">("");
  const [behavior, setBehavior] = useState<ObservationBehavior | "">("");
  const [lameness, setLameness] = useState(false);
  const [wounds, setWounds] = useState(false);
  const [flag, setFlag] = useState<ObservationFlag | "">("");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<{ url: string; name: string }[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedHorse = useMemo(
    () => horses.find((h) => h.horseId === selectedHorseId) ?? horses[0],
    [horses, selectedHorseId]
  );

  // Auto-suggest flag based on conditions
  useEffect(() => {
    if (appetite === "none" || behavior === "aggressive") {
      setFlag("URGENT");
    } else if (lameness || wounds) {
      setFlag("ATTENTION");
    }
  }, [appetite, behavior, lameness, wounds]);

  const resetForm = useCallback(() => {
    setAppetite("");
    setDroppings("");
    setBehavior("");
    setLameness(false);
    setWounds(false);
    setFlag("");
    setNotes("");
    setPhotos([]);
  }, []);

  const handleSelectHorse = useCallback(
    (horseId: string) => {
      setSelectedHorseId(horseId);
      resetForm();
    },
    [resetForm]
  );

  const handlePhotoSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      const newPhotos = Array.from(files).map((f) => ({
        url: URL.createObjectURL(f),
        name: f.name,
      }));
      setPhotos((prev) => [...prev, ...newPhotos]);
      e.target.value = "";
    },
    []
  );

  const handleRemovePhoto = useCallback((index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const canSubmit = useMemo(
    () => appetite !== "" && droppings !== "" && behavior !== "" && flag !== "",
    [appetite, droppings, behavior, flag]
  );

  const handleSubmit = useCallback(async () => {
    if (!canSubmit || !selectedHorse) return;

    const newObs: ObservationEntry = {
      id: `obs_${Date.now()}`,
      horseId: selectedHorseId,
      horseName: selectedHorse.horseName,
      avatarColor: selectedHorse.avatarColor,
      time: nowTime(),
      appetite: appetite as ObservationAppetite,
      droppings: droppings as ObservationDroppings,
      behavior: behavior as ObservationBehavior,
      lameness,
      wounds,
      flag: flag as ObservationFlag,
      notes: notes || undefined,
    };

    setLocalObservations((prev) => [newObs, ...prev]);
    setHorses((prev) =>
      prev.map((h) =>
        h.horseId === selectedHorseId ? { ...h, hasObservation: true } : h
      )
    );

    // Persist to Firestore
    try {
      await addObservation({
        horseId: selectedHorseId,
        appetite: appetite as ObservationAppetite,
        droppings: droppings as ObservationDroppings,
        behavior: behavior as ObservationBehavior,
        flag: flag as ObservationFlag,
        lameness,
        wounds,
        notes: notes || undefined,
        observedBy: userData?.id || user?.uid,
        date: new Date(),
      });
    } catch (error) {
      console.error("Failed to save observation to Firestore:", error);
    }

    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      resetForm();
    }, 2000);
  }, [
    canSubmit,
    selectedHorseId,
    selectedHorse,
    appetite,
    droppings,
    behavior,
    lameness,
    wounds,
    flag,
    notes,
    resetForm,
    addObservation,
    user,
    userData,
  ]);

  const todayObservations = observations;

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
          <Eye className="h-12 w-12 mx-auto mb-3 opacity-30" />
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
          <Eye className="h-6 w-6" />
          Gözlem Formu
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Atlarınızın günlük sağlık gözlemlerini kaydedin
        </p>
      </div>

      {/* Horse Selection */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          At Seçimi
        </h2>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 scrollbar-hide">
          {horses.map((horse, index) => {
            const isSelected = horse.horseId === selectedHorseId;

            return (
              <motion.button
                key={horse.horseId}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.06 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleSelectHorse(horse.horseId)}
                className={cn(
                  "flex-shrink-0 flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all min-w-[100px] relative",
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
                {horse.hasObservation ? (
                  <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0 text-[10px]">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Tamam
                  </Badge>
                ) : (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1.5 py-0"
                  >
                    <Clock className="h-3 w-3 mr-1" />
                    Bekliyor
                  </Badge>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Success Animation Overlay */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-10 shadow-2xl flex flex-col items-center gap-4"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
              >
                <CheckCircle2 className="h-20 w-20 text-green-500" />
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-xl font-bold"
              >
                Gözlem Kaydedildi
              </motion.p>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-sm text-muted-foreground"
              >
                {selectedHorse.horseName} için gözlem başarıyla oluşturuldu.
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Observation Form */}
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
                {selectedHorse.horseName}
              </CardTitle>
              <Badge variant="secondary">{todayFormatted()}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* İştah (Appetite) */}
            <div>
              <label className="block text-sm font-semibold mb-3">İştah</label>
              <div className="grid grid-cols-3 gap-3">
                {APPETITE_OPTIONS.map((option) => {
                  const isSelected = appetite === option.value;
                  const Icon = option.icon;
                  return (
                    <motion.button
                      key={option.value}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => setAppetite(option.value)}
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                        isSelected
                          ? `${option.borderColor} ${option.bgColor} shadow-md`
                          : "border-muted bg-muted/30 hover:bg-muted/50"
                      )}
                    >
                      <motion.div
                        animate={isSelected ? { scale: [1, 1.2, 1] } : {}}
                        transition={{ duration: 0.3 }}
                      >
                        <Icon
                          className={cn(
                            "h-8 w-8",
                            isSelected
                              ? option.color
                              : "text-muted-foreground"
                          )}
                        />
                      </motion.div>
                      <span
                        className={cn(
                          "text-sm font-medium",
                          isSelected ? option.color : "text-muted-foreground"
                        )}
                      >
                        {option.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Dışkı (Droppings) */}
            <div>
              <label className="block text-sm font-semibold mb-3">Dışkı</label>
              <div className="grid grid-cols-2 gap-3">
                {DROPPINGS_OPTIONS.map((option) => {
                  const isSelected = droppings === option.value;
                  return (
                    <motion.button
                      key={option.value}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => setDroppings(option.value)}
                      className={cn(
                        "flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all",
                        isSelected
                          ? `${option.borderColor} ${option.bgColor} shadow-md`
                          : "border-muted bg-muted/30 hover:bg-muted/50"
                      )}
                    >
                      <span
                        className={cn(
                          "text-sm font-medium",
                          isSelected ? option.color : "text-muted-foreground"
                        )}
                      >
                        {option.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Davranış (Behavior) */}
            <div>
              <label className="block text-sm font-semibold mb-3">
                Davranış
              </label>
              <div className="grid grid-cols-2 gap-3">
                {BEHAVIOR_OPTIONS.map((option) => {
                  const isSelected = behavior === option.value;
                  return (
                    <motion.button
                      key={option.value}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => setBehavior(option.value)}
                      className={cn(
                        "flex items-center justify-center gap-2 p-4 rounded-xl border-2 transition-all",
                        isSelected
                          ? `${option.borderColor} ${option.bgColor} shadow-md`
                          : "border-muted bg-muted/30 hover:bg-muted/50"
                      )}
                    >
                      <span
                        className={cn(
                          "text-sm font-medium",
                          isSelected ? option.color : "text-muted-foreground"
                        )}
                      >
                        {option.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Topallama (Lameness) Toggle */}
            <div>
              <label className="block text-sm font-semibold mb-3">
                Topallama
              </label>
              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setLameness(false)}
                  className={cn(
                    "p-4 rounded-xl border-2 text-center font-medium transition-all",
                    !lameness
                      ? "border-green-500 bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 shadow-md"
                      : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/50"
                  )}
                >
                  Hayır
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setLameness(true)}
                  className={cn(
                    "p-4 rounded-xl border-2 text-center font-medium transition-all",
                    lameness
                      ? "border-red-500 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 shadow-md"
                      : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/50"
                  )}
                >
                  Evet
                </motion.button>
              </div>
            </div>

            {/* Yara (Wounds) Toggle */}
            <div>
              <label className="block text-sm font-semibold mb-3">Yara</label>
              <div className="grid grid-cols-2 gap-3">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setWounds(false)}
                  className={cn(
                    "p-4 rounded-xl border-2 text-center font-medium transition-all",
                    !wounds
                      ? "border-green-500 bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400 shadow-md"
                      : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/50"
                  )}
                >
                  Hayır
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setWounds(true)}
                  className={cn(
                    "p-4 rounded-xl border-2 text-center font-medium transition-all",
                    wounds
                      ? "border-red-500 bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 shadow-md"
                      : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/50"
                  )}
                >
                  Evet
                </motion.button>
              </div>
            </div>

            {/* Bayrak (Flag) */}
            <div>
              <label className="block text-sm font-semibold mb-3">
                Bayrak
              </label>
              <div className="grid grid-cols-3 gap-3">
                {FLAG_OPTIONS.map((option) => {
                  const isSelected = flag === option.value;
                  const Icon = option.icon;
                  return (
                    <motion.button
                      key={option.value}
                      whileTap={{ scale: 0.93 }}
                      onClick={() => setFlag(option.value)}
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                        isSelected
                          ? `${option.borderColor} ${option.bgColor} shadow-md`
                          : "border-muted bg-muted/30 hover:bg-muted/50"
                      )}
                    >
                      <motion.div
                        animate={isSelected ? { scale: [1, 1.2, 1] } : {}}
                        transition={{ duration: 0.3 }}
                      >
                        <Icon
                          className={cn(
                            "h-8 w-8",
                            isSelected
                              ? option.color
                              : "text-muted-foreground"
                          )}
                        />
                      </motion.div>
                      <span
                        className={cn(
                          "text-sm font-medium",
                          isSelected ? option.color : "text-muted-foreground"
                        )}
                      >
                        {option.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
              {/* Auto-suggest hint */}
              <AnimatePresence>
                {(lameness || wounds || appetite === "none" || behavior === "aggressive") && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="mt-2 flex items-center gap-2 text-sm p-2 rounded-lg bg-yellow-50 dark:bg-yellow-950/30 border border-yellow-200 dark:border-yellow-800 text-yellow-700 dark:text-yellow-400"
                  >
                    <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                    <span>
                      {appetite === "none" || behavior === "aggressive"
                        ? "Otomatik olarak ACİL bayrak önerildi."
                        : "Otomatik olarak DİKKAT bayrak önerildi."}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Notlar */}
            <div>
              <label className="block text-sm font-semibold mb-3">
                Notlar
              </label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ek gözlemler, öneriler, notlar..."
                className="min-h-[100px] text-base"
              />
            </div>

            {/* Fotoğraf */}
            <div>
              <label className="block text-sm font-semibold mb-3">
                Fotoğraf
              </label>
              <div className="flex gap-3 mb-3">
                <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                  <Button
                    variant="outline"
                    className="w-full h-14 text-base"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera className="h-5 w-5 mr-2" />
                    Kamera
                  </Button>
                </motion.div>
                <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                  <Button
                    variant="outline"
                    className="w-full h-14 text-base"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus className="h-5 w-5 mr-2" />
                    Galeri
                  </Button>
                </motion.div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoSelect}
                className="hidden"
              />
              {/* Photo Previews */}
              <AnimatePresence>
                {photos.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="grid grid-cols-3 gap-2"
                  >
                    {photos.map((photo, index) => (
                      <motion.div
                        key={`${photo.name}-${index}`}
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        transition={{ delay: index * 0.05 }}
                        className="relative aspect-square rounded-xl overflow-hidden border"
                      >
                        <img
                          src={photo.url}
                          alt={photo.name}
                          className="w-full h-full object-cover"
                        />
                        <motion.button
                          whileTap={{ scale: 0.9 }}
                          onClick={() => handleRemovePhoto(index)}
                          className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1"
                        >
                          <X className="h-4 w-4" />
                        </motion.button>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Submit Button */}
            <motion.div whileTap={{ scale: 0.97 }}>
              <Button
                className="w-full h-16 text-lg font-semibold"
                disabled={!canSubmit}
                onClick={handleSubmit}
              >
                <Save className="h-6 w-6 mr-2" />
                Gözlemi Kaydet
              </Button>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Bugünün Gözlemleri */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          Bugünün Gözlemleri
        </h2>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {todayObservations.length === 0 ? (
            <motion.div
              variants={itemVariants}
              className="text-center py-8 text-muted-foreground text-sm"
            >
              Henüz bugün için gözlem kaydedilmedi.
            </motion.div>
          ) : (
            todayObservations.map((obs) => {
              const flagOption = FLAG_OPTIONS.find(
                (f) => f.value === obs.flag
              );
              const FlagIcon = flagOption?.icon ?? CheckCircle2;
              const appetiteLabel =
                APPETITE_OPTIONS.find((a) => a.value === obs.appetite)?.label ??
                "-";
              const droppingsLabel =
                DROPPINGS_OPTIONS.find((d) => d.value === obs.droppings)
                  ?.label ?? "-";
              const behaviorLabel =
                BEHAVIOR_OPTIONS.find((b) => b.value === obs.behavior)?.label ??
                "-";

              return (
                <motion.div
                  key={obs.id}
                  variants={itemVariants}
                  className={cn(
                    "rounded-xl border-2 p-4 transition-all",
                    obs.flag === "URGENT"
                      ? "border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20"
                      : obs.flag === "ATTENTION"
                        ? "border-yellow-300 dark:border-yellow-800 bg-yellow-50/50 dark:bg-yellow-950/20"
                        : "border-muted"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold",
                          obs.avatarColor
                        )}
                      >
                        {AVATAR_INITIALS(obs.horseName)}
                      </div>
                      <div>
                        <p className="font-semibold">{obs.horseName}</p>
                        <p className="text-xs text-muted-foreground">
                          {obs.time}
                        </p>
                      </div>
                    </div>
                    <Badge
                      className={cn(
                        "flex items-center gap-1 border-0",
                        obs.flag === "URGENT"
                          ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                          : obs.flag === "ATTENTION"
                            ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400"
                            : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                      )}
                    >
                      <FlagIcon className="h-3 w-3" />
                      {flagOption?.label}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs mt-3">
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <p className="text-muted-foreground">İştah</p>
                      <p className="font-medium mt-0.5">{appetiteLabel}</p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <p className="text-muted-foreground">Dışkı</p>
                      <p className="font-medium mt-0.5">{droppingsLabel}</p>
                    </div>
                    <div className="bg-muted/50 rounded-lg p-2 text-center">
                      <p className="text-muted-foreground">Davranış</p>
                      <p className="font-medium mt-0.5">{behaviorLabel}</p>
                    </div>
                  </div>

                  {(obs.lameness || obs.wounds) && (
                    <div className="flex gap-2 mt-2">
                      {obs.lameness && (
                        <Badge
                          variant="outline"
                          className="text-red-600 dark:text-red-400 border-red-200 dark:border-red-800"
                        >
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Topallama
                        </Badge>
                      )}
                      {obs.wounds && (
                        <Badge
                          variant="outline"
                          className="text-red-600 dark:text-red-400 border-red-200 dark:border-red-800"
                        >
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Yara
                        </Badge>
                      )}
                    </div>
                  )}

                  {obs.notes && (
                    <p className="text-xs text-muted-foreground mt-2 italic">
                      {obs.notes}
                    </p>
                  )}
                </motion.div>
              );
            })
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
