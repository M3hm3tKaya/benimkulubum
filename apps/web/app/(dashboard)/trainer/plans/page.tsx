"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardList,
  Plus,
  Save,
  ChevronDown,
  ChevronUp,
  LayoutTemplate,
  Calendar,
  Clock,
  Dumbbell,
  FileText,
  Percent,
  Loader2,
} from "lucide-react";
import { useClubUsers, useTrainerNotes, useAppointments, useHorses, useTrainingPlans, useClubMutation } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap } from "@/lib/hooks/use-entity-maps";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  WeeklyPlanView,
  type WeeklyPlan,
  type DayPlan,
  type DayKey,
  type ActivityType,
} from "@/components/trainer/weekly-plan-view";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface RiderOption {
  id: string;
  name: string;
  level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ACTIVITY_OPTIONS: ActivityType[] = [
  "Duzluk",
  "Engel",
  "Dresaj",
  "Lonj",
  "Teorik",
  "Serbest",
];

const DAY_KEYS: DayKey[] = ["Pzt", "Sal", "Car", "Per", "Cum", "Cmt", "Paz"];

const DAY_FULL_LABELS: Record<DayKey, string> = {
  Pzt: "Pazartesi",
  Sal: "Sali",
  Car: "Carsamba",
  Per: "Persembe",
  Cum: "Cuma",
  Cmt: "Cumartesi",
  Paz: "Pazar",
};

// HORSE_OPTIONS will be derived from Firestore data inside the component

// ---------------------------------------------------------------------------
// Templates
// ---------------------------------------------------------------------------

type TemplateName = "beginner" | "intermediate" | "advanced";

const TEMPLATE_LABELS: Record<TemplateName, string> = {
  beginner: "Baslangic Sablonu",
  intermediate: "Orta Sablon",
  advanced: "Ileri Sablon",
};

function makeRestDay(): DayPlan {
  return { active: false };
}

function makeDay(type: ActivityType, duration: number, horse?: string, notes?: string): DayPlan {
  return { active: true, activityType: type, duration, horse, focusNotes: notes };
}

const TEMPLATES: Record<TemplateName, Record<DayKey, DayPlan>> = {
  beginner: {
    Pzt: makeDay("Duzluk", 45, "Yildiz", "Temel oturusu ve denge"),
    Sal: makeDay("Lonj", 30, "Bulut", "Dizgin olmadan denge calismasi"),
    Car: makeRestDay(),
    Per: makeDay("Duzluk", 45, "Yildiz", "Trot gecisleri"),
    Cum: makeDay("Teorik", 60, undefined, "At bakimi ve guvenlik kurallari"),
    Cmt: makeRestDay(),
    Paz: makeRestDay(),
  },
  intermediate: {
    Pzt: makeDay("Duzluk", 60, "Firtina", "Galop gecisleri ve hiz kontrolu"),
    Sal: makeDay("Engel", 60, "Kasirga", "Dusuk engel parcuru"),
    Car: makeDay("Dresaj", 45, "Firtina", "Temel dresaj figurleri"),
    Per: makeRestDay(),
    Cum: makeDay("Engel", 60, "Kasirga", "Engel yuksekligi artirma"),
    Cmt: makeDay("Serbest", 45, "Firtina", "Serbest binis"),
    Paz: makeRestDay(),
  },
  advanced: {
    Pzt: makeDay("Dresaj", 60, "Sahbaz", "Ileri dresaj figurleri"),
    Sal: makeDay("Engel", 75, "Kasirga", "Yuksek engel parcuru"),
    Car: makeDay("Duzluk", 60, "Sahbaz", "Hiz ve dayaniklilik calismasi"),
    Per: makeDay("Engel", 75, "Kasirga", "Musabaka simUlasyonu"),
    Cum: makeDay("Dresaj", 60, "Sahbaz", "Musabaka dresaj programi"),
    Cmt: makeDay("Serbest", 45, "Firtina", "Serbest binis - rahatlama"),
    Paz: makeRestDay(),
  },
};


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
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helper: Default empty day form state
// ---------------------------------------------------------------------------

function emptyDayForm(): DayPlan {
  return { active: false, activityType: undefined, duration: undefined, horse: undefined, focusNotes: undefined };
}

function defaultFormDays(): Record<DayKey, DayPlan> {
  const days: Partial<Record<DayKey, DayPlan>> = {};
  DAY_KEYS.forEach((d) => {
    days[d] = emptyDayForm();
  });
  return days as Record<DayKey, DayPlan>;
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function TrainerPlansPage() {
  // ---------- Firestore data ----------
  const { data: rawUsers, loading: usersLoading } = useClubUsers();
  const { data: rawNotes } = useTrainerNotes();
  const { data: rawAppointments } = useAppointments();
  const { data: rawHorses } = useHorses();
  const { data: rawPlans, loading: plansLoading } = useTrainingPlans();
  const { user, userData } = useAuth();
  const userMap = useUserMap();
  const { addItem: addPlan, updateItem: updatePlan } = useClubMutation("trainingPlans");

  // Derive rider list from Firestore users (members only)
  const riders: RiderOption[] = useMemo(
    () =>
      rawUsers
        .filter((u) => (u.role as string) === "MEMBER")
        .map((u) => ({
          id: u.id as string,
          name: (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim(),
          level: ((u.riderLevel as string) ?? "BEGINNER") as RiderOption["level"],
        })),
    [rawUsers]
  );

  // Derive horse options from Firestore (id + name pairs)
  const horseOptionsList = useMemo(
    () => rawHorses.map((h) => ({ id: h.id as string, name: (h.name as string) ?? "" })).filter((h) => h.name),
    [rawHorses]
  );
  const horseMapLookup = useHorseMap();

  // Build plans from Firestore data
  const plans: WeeklyPlan[] = useMemo(() => {
    const trainerId = userData?.id || user?.uid || "";
    return rawPlans
      .filter((p) => (p.trainerId as string) === trainerId || !(p.trainerId))
      .map((p) => ({
        id: p.id as string,
        riderId: (p.riderId as string) ?? "",
        riderName: userMap[(p.riderId as string) || ""] || "",
        weekStart: (p.weekStart as string) ?? "",
        days: (p.days as Record<DayKey, DayPlan>) ?? defaultFormDays(),
      }));
  }, [rawPlans, userData, user, userMap]);

  // ---------- Local state ----------
  const [selectedRiderId, setSelectedRiderId] = useState<string>("");
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<WeeklyPlan | null>(null);
  const [pastPlansOpen, setPastPlansOpen] = useState(false);

  // Form state for create/edit dialog
  const [formRiderId, setFormRiderId] = useState<string>("");
  const [formWeekStart, setFormWeekStart] = useState<string>("");
  const [formDays, setFormDays] = useState<Record<DayKey, DayPlan>>(defaultFormDays());
  const [saving, setSaving] = useState(false);

  // Derived data
  const selectedRider = useMemo(
    () => riders.find((r) => r.id === selectedRiderId) ?? null,
    [riders, selectedRiderId]
  );

  const currentPlan = useMemo(
    () => plans.find((p) => p.riderId === selectedRiderId) ?? null,
    [plans, selectedRiderId]
  );

  // No past plans collection yet - empty for now
  const pastPlans: { weekStart: string; weekEnd: string; completionPercent: number }[] = [];

  // ---- Form helpers ----

  function updateDayField(day: DayKey, field: keyof DayPlan, value: any) {
    setFormDays((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  }

  function applyTemplate(template: TemplateName) {
    setFormDays({ ...TEMPLATES[template] });
  }

  function openCreateDialog() {
    setEditingPlan(null);
    setFormRiderId(selectedRiderId || "");
    setFormWeekStart("24.02.2026");
    setFormDays(defaultFormDays());
    setCreateDialogOpen(true);
  }

  function openEditDialog() {
    if (!currentPlan) return;
    setEditingPlan(currentPlan);
    setFormRiderId(currentPlan.riderId);
    setFormWeekStart(currentPlan.weekStart);
    setFormDays({ ...currentPlan.days });
    setCreateDialogOpen(true);
  }

  async function handleSave() {
    const rider = riders.find((r) => r.id === formRiderId);
    if (!rider) return;

    setSaving(true);
    try {
      const planData = {
        riderId: formRiderId,
        weekStart: formWeekStart,
        days: { ...formDays },
        trainerId: userData?.id || user?.uid || "",
      };

      if (editingPlan) {
        await updatePlan(editingPlan.id, planData);
      } else {
        // Ayni binici icin mevcut plan varsa guncelle, yoksa yeni ekle
        const existing = plans.find((p) => p.riderId === formRiderId);
        if (existing) {
          await updatePlan(existing.id, planData);
        } else {
          await addPlan(planData);
        }
      }
    } catch (err) {
      console.error("Plan kaydedilemedi:", err);
    } finally {
      setSaving(false);
    }

    setCreateDialogOpen(false);
  }

  if (usersLoading || plansLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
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
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ClipboardList className="h-6 w-6" />
            Antrenman Planlari
          </h1>
          <p className="text-muted-foreground mt-1">
            Binicileriniz icin haftalik antrenman planlari olusturun
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-1" />
          Yeni Plan
        </Button>
      </div>

      {/* Rider Selector */}
      <Card>
        <CardContent className="p-4">
          <Label className="text-sm font-medium mb-2 block">Binici Sec</Label>
          <Select value={selectedRiderId} onValueChange={setSelectedRiderId}>
            <SelectTrigger className="max-w-sm">
              <SelectValue placeholder="Binici secin..." />
            </SelectTrigger>
            <SelectContent>
              {riders.map((rider) => (
                <SelectItem key={rider.id} value={rider.id}>
                  {rider.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Selected Rider Plan */}
      {selectedRiderId && (
        <motion.div
          key={selectedRiderId}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {currentPlan ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Calendar className="h-5 w-5" />
                  {currentPlan.riderName} - Mevcut Plan
                </CardTitle>
              </CardHeader>
              <CardContent>
                <WeeklyPlanView plan={currentPlan} onEdit={openEditDialog} horseMap={horseMapLookup} />
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <ClipboardList className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-30" />
                <p className="text-muted-foreground mb-4">
                  Bu binici icin henuz bir plan olusturulmamiş.
                </p>
                <Button onClick={openCreateDialog}>
                  <Plus className="h-4 w-4 mr-1" />
                  Plan Olustur
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Past Plans */}
          {pastPlans.length > 0 && (
            <Card>
              <CardHeader
                className="cursor-pointer"
                onClick={() => setPastPlansOpen(!pastPlansOpen)}
              >
                <CardTitle className="flex items-center justify-between text-lg">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Gecmis Planlar
                    <Badge variant="secondary">{pastPlans.length}</Badge>
                  </div>
                  {pastPlansOpen ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </CardTitle>
              </CardHeader>
              <AnimatePresence>
                {pastPlansOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="overflow-hidden"
                  >
                    <CardContent className="pt-0">
                      <motion.div
                        variants={containerVariants}
                        initial="hidden"
                        animate="visible"
                        className="space-y-2"
                      >
                        {pastPlans.map((pp, idx) => (
                          <motion.div
                            key={idx}
                            variants={itemVariants}
                            className="flex items-center justify-between rounded-lg border p-3"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                                <Calendar className="h-5 w-5 text-muted-foreground" />
                              </div>
                              <div>
                                <p className="text-sm font-medium">
                                  {pp.weekStart} - {pp.weekEnd}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Haftalik plan
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Percent className="h-4 w-4 text-muted-foreground" />
                              <div className="w-20 h-2 bg-muted rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${pp.completionPercent}%` }}
                                  transition={{ duration: 0.8, delay: idx * 0.1 }}
                                  className={cn(
                                    "h-full rounded-full",
                                    pp.completionPercent === 100
                                      ? "bg-green-500"
                                      : pp.completionPercent >= 75
                                      ? "bg-blue-500"
                                      : pp.completionPercent >= 50
                                      ? "bg-yellow-500"
                                      : "bg-orange-500"
                                  )}
                                />
                              </div>
                              <span className="text-sm font-medium w-10 text-right">
                                %{pp.completionPercent}
                              </span>
                            </div>
                          </motion.div>
                        ))}
                      </motion.div>
                    </CardContent>
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          )}
        </motion.div>
      )}

      {!selectedRiderId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16 text-muted-foreground"
        >
          <Dumbbell className="h-16 w-16 mx-auto mb-4 opacity-20" />
          <p className="text-lg">Bir binici secerek antrenman planini goruntuleyebilirsiniz</p>
        </motion.div>
      )}

      {/* ---------- Create/Edit Dialog ---------- */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5" />
              {editingPlan ? "Plani Duzenle" : "Yeni Antrenman Plani"}
            </DialogTitle>
            <DialogDescription>
              Haftalik antrenman planini gun gun duzenleyin.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Rider & Week */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Binici</Label>
                <Select value={formRiderId} onValueChange={setFormRiderId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Binici secin..." />
                  </SelectTrigger>
                  <SelectContent>
                    {riders.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Hafta Baslangici</Label>
                <Input
                  value={formWeekStart}
                  onChange={(e) => setFormWeekStart(e.target.value)}
                  placeholder="GG.AA.YYYY"
                />
              </div>
            </div>

            {/* Template Buttons */}
            <div className="space-y-2">
              <Label className="flex items-center gap-1">
                <LayoutTemplate className="h-4 w-4" />
                Haftalik Sablondan Olustur
              </Label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(TEMPLATES) as TemplateName[]).map((key) => (
                  <Button
                    key={key}
                    variant="outline"
                    size="sm"
                    onClick={() => applyTemplate(key)}
                  >
                    {TEMPLATE_LABELS[key]}
                  </Button>
                ))}
              </div>
            </div>

            {/* Day sections */}
            <div className="space-y-4">
              {DAY_KEYS.map((day) => {
                const dayData = formDays[day];
                return (
                  <motion.div
                    key={day}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "rounded-lg border p-4 transition-colors",
                      dayData.active ? "bg-card" : "bg-muted/30 border-dashed"
                    )}
                  >
                    {/* Day Header with toggle */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-semibold text-sm">
                        {DAY_FULL_LABELS[day]} ({day})
                      </span>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <span className="text-xs text-muted-foreground">Aktif</span>
                        <input
                          type="checkbox"
                          checked={dayData.active}
                          onChange={(e) => updateDayField(day, "active", e.target.checked)}
                          className="h-4 w-4 rounded border-input accent-primary"
                        />
                      </label>
                    </div>

                    {dayData.active && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                      >
                        {/* Activity Type */}
                        <div className="space-y-1">
                          <Label className="text-xs">Aktivite Turu</Label>
                          <Select
                            value={dayData.activityType ?? ""}
                            onValueChange={(v) =>
                              updateDayField(day, "activityType", v as ActivityType)
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Tur secin..." />
                            </SelectTrigger>
                            <SelectContent>
                              {ACTIVITY_OPTIONS.map((opt) => (
                                <SelectItem key={opt} value={opt}>
                                  {opt}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Duration */}
                        <div className="space-y-1">
                          <Label className="text-xs flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            Sure (dk)
                          </Label>
                          <Input
                            type="number"
                            min={15}
                            max={120}
                            step={15}
                            value={dayData.duration ?? ""}
                            onChange={(e) =>
                              updateDayField(day, "duration", e.target.value ? Number(e.target.value) : undefined)
                            }
                            placeholder="45"
                          />
                        </div>

                        {/* Horse */}
                        <div className="space-y-1">
                          <Label className="text-xs flex items-center gap-1">
                            <Dumbbell className="h-3 w-3" />
                            At
                          </Label>
                          <Select
                            value={dayData.horse ?? ""}
                            onValueChange={(v) => updateDayField(day, "horse", v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="At secin..." />
                            </SelectTrigger>
                            <SelectContent>
                              {horseOptionsList.map((h) => (
                                <SelectItem key={h.id} value={h.id}>
                                  {h.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Focus Notes */}
                        <div className="space-y-1 sm:col-span-2">
                          <Label className="text-xs">Odak Notlari</Label>
                          <Textarea
                            rows={2}
                            value={dayData.focusNotes ?? ""}
                            onChange={(e) => updateDayField(day, "focusNotes", e.target.value)}
                            placeholder="Bu gun icin odak noktalarini yazin..."
                          />
                        </div>
                      </motion.div>
                    )}

                    {!dayData.active && (
                      <p className="text-xs text-muted-foreground">Dinlenme gunu</p>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Iptal
            </Button>
            <Button onClick={handleSave} disabled={!formRiderId || !formWeekStart || saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
