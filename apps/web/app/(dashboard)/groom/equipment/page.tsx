"use client";

import { useState, useMemo, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wrench,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Search,
  Clock,
  Calendar,
  Camera,
  ImagePlus,
  X,
  Send,
  Shield,
  ShieldAlert,
  ShieldOff,
  ShieldCheck,
  ShieldX,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
import { useToast } from "@/components/ui/use-toast";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import {
  useEquipment as useEquipmentHook,
  useEquipmentAssignments,
  useHorses,
  useClubMutation,
} from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type EquipmentType =
  | "saddle"
  | "bridle"
  | "martingale"
  | "boots"
  | "blanket"
  | "other";

type EquipmentStatus = "ACTIVE" | "MAINTENANCE" | "RETIRED";

interface Equipment {
  id: string;
  name: string;
  type: EquipmentType;
  status: EquipmentStatus;
  purchaseDate?: string;
  purchaseCost?: number;
  nextMaintenanceDate?: string;
  warrantyEndDate?: string;
  warrantyProvider?: string;
}

interface EquipmentAssignment {
  id: string;
  equipmentId: string;
  horseId: string;
  assignedAt: string;
  removedAt?: string;
}

interface HorseInfo {
  id: string;
  name: string;
  avatarColor: string;
}

type DamagePriority = "low" | "normal" | "high" | "urgent";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, string> = {
  saddle: "Eyer",
  bridle: "Başlık",
  martingale: "Martingal",
  boots: "Botes / Bandaj",
  blanket: "Örtü / Battaniye",
  other: "Diğer",
};

const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  ACTIVE: "Aktif",
  MAINTENANCE: "Bakımda",
  RETIRED: "Kullanım Dışı",
};

const EQUIPMENT_TYPE_COLORS: Record<EquipmentType, string> = {
  saddle: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  bridle: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  martingale: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400",
  boots: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  blanket: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  other: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

const EQUIPMENT_STATUS_COLORS: Record<EquipmentStatus, string> = {
  ACTIVE: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  MAINTENANCE: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  RETIRED: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const PRIORITY_OPTIONS: { value: DamagePriority; label: string; color: string }[] = [
  { value: "low", label: "Düşük", color: "text-blue-600 border-blue-500 bg-blue-50 dark:bg-blue-950/30" },
  { value: "normal", label: "Normal", color: "text-green-600 border-green-500 bg-green-50 dark:bg-green-950/30" },
  { value: "high", label: "Yüksek", color: "text-orange-600 border-orange-500 bg-orange-50 dark:bg-orange-950/30" },
  { value: "urgent", label: "Acil", color: "text-red-600 border-red-500 bg-red-50 dark:bg-red-950/30" },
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
];

type TypeFilter = "all" | EquipmentType;
type StatusFilter = "all" | EquipmentStatus;

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDateStr(val: unknown): string | undefined {
  if (!val) return undefined;
  if (typeof val === "string") return val;
  if (val instanceof Date) return val.toISOString().split("T")[0];
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate().toISOString().split("T")[0];
  }
  return undefined;
}

function isMaintenanceSoon(dateStr?: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  const now = new Date();
  const diffDays = (d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 14;
}

function isMaintenanceOverdue(dateStr?: string): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  return d.getTime() < new Date().getTime();
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr);
  const now = new Date();
  return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function getWarrantyStatus(dateStr?: string): "active" | "expiring" | "expired" | null {
  if (!dateStr) return null;
  const days = daysUntil(dateStr);
  if (days < 0) return "expired";
  if (days <= 30) return "expiring";
  return "active";
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function GroomEquipmentPage() {
  const { user, userData } = useAuth();
  const { toast } = useToast();

  const { data: rawEquipment, loading: equipmentLoading } = useEquipmentHook();
  const { updateItem: updateEquipment } = useClubMutation("equipment");
  const { data: rawAssignments, loading: assignmentsLoading } = useEquipmentAssignments();
  const { data: rawHorses, loading: horsesLoading } = useHorses();

  const dataLoading = equipmentLoading || assignmentsLoading || horsesLoading;

  // Build horse info from Firestore
  const horseInfoList: HorseInfo[] = useMemo(() => {
    return rawHorses.map((h, index) => ({
      id: (h.id as string) || "",
      name: (h.name as string) || (h.displayName as string) || "Bilinmeyen At",
      avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
    }));
  }, [rawHorses]);

  // Build equipment from Firestore
  const firestoreEquipment: Equipment[] = useMemo(() => {
    return rawEquipment.map((eq) => ({
      id: (eq.id as string) || "",
      name: (eq.name as string) || "Bilinmeyen Ekipman",
      type: ((eq.type as string) || "other") as EquipmentType,
      status: (((eq.status as string) || "ACTIVE").toUpperCase()) as EquipmentStatus,
      purchaseDate: toDateStr(eq.purchaseDate),
      purchaseCost: (eq.purchaseCost as number) || undefined,
      nextMaintenanceDate: toDateStr(eq.nextMaintenanceDate),
      warrantyEndDate: toDateStr(eq.warrantyEndDate),
      warrantyProvider: (eq.warrantyProvider as string) || undefined,
    }));
  }, [rawEquipment]);

  // Build assignments from Firestore
  const firestoreAssignments: EquipmentAssignment[] = useMemo(() => {
    return rawAssignments.map((a) => ({
      id: (a.id as string) || "",
      equipmentId: (a.equipmentId as string) || "",
      horseId: (a.horseId as string) || "",
      assignedAt: toDateStr(a.assignedAt) || "",
      removedAt: toDateStr(a.removedAt) || undefined,
    }));
  }, [rawAssignments]);

  const [equipmentOverrides, setEquipmentOverrides] = useState<
    Record<string, Partial<Equipment>>
  >({});
  const [selectedHorseId, setSelectedHorseId] = useState<string>("");

  // Set initial selected horse
  useMemo(() => {
    if (!selectedHorseId && horseInfoList.length > 0) {
      setSelectedHorseId(horseInfoList[0].id);
    }
  }, [horseInfoList, selectedHorseId]);

  // Merged equipment
  const equipment: Equipment[] = useMemo(() => {
    return firestoreEquipment.map((eq) => {
      const override = equipmentOverrides[eq.id];
      if (!override) return eq;
      return { ...eq, ...override };
    });
  }, [firestoreEquipment, equipmentOverrides]);

  const assignments = firestoreAssignments;

  // All equipment list state
  const [showAllEquipment, setShowAllEquipment] = useState(false);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Damage report dialog state
  const [damageDialogOpen, setDamageDialogOpen] = useState(false);
  const [damageEquipmentId, setDamageEquipmentId] = useState<string | null>(
    null
  );
  const [damageDescription, setDamageDescription] = useState("");
  const [damagePriority, setDamagePriority] = useState<DamagePriority | "">("");
  const [damagePhotos, setDamagePhotos] = useState<
    { url: string; name: string }[]
  >([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Selected horse
  const selectedHorse = useMemo(
    () => horseInfoList.find((h) => h.id === selectedHorseId) ?? horseInfoList[0],
    [horseInfoList, selectedHorseId]
  );

  // Assignments for selected horse
  const horseAssignments = useMemo(
    () =>
      assignments.filter(
        (a) => a.horseId === selectedHorseId && !a.removedAt
      ),
    [assignments, selectedHorseId]
  );

  // Equipment for the selected horse
  const horseEquipment = useMemo(
    () =>
      horseAssignments
        .map((a) => equipment.find((eq) => eq.id === a.equipmentId))
        .filter(Boolean) as Equipment[],
    [horseAssignments, equipment]
  );

  // Filtered all equipment
  const filteredEquipment = useMemo(() => {
    let items = equipment;
    if (typeFilter !== "all") {
      items = items.filter((eq) => eq.type === typeFilter);
    }
    if (statusFilter !== "all") {
      items = items.filter((eq) => eq.status === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter((eq) => eq.name.toLowerCase().includes(q));
    }
    return items;
  }, [equipment, typeFilter, statusFilter, searchQuery]);

  // Damage report
  const damageEquipment = useMemo(
    () => equipment.find((eq) => eq.id === damageEquipmentId) ?? null,
    [equipment, damageEquipmentId]
  );

  const openDamageDialog = useCallback((eqId: string) => {
    setDamageEquipmentId(eqId);
    setDamageDescription("");
    setDamagePriority("");
    setDamagePhotos([]);
    setDamageDialogOpen(true);
  }, []);

  const handleDamagePhotoSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;
      const newPhotos = Array.from(files).map((f) => ({
        url: URL.createObjectURL(f),
        name: f.name,
      }));
      setDamagePhotos((prev) => [...prev, ...newPhotos]);
      e.target.value = "";
    },
    []
  );

  const handleRemoveDamagePhoto = useCallback((index: number) => {
    setDamagePhotos((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const canSubmitDamage = useMemo(
    () => damageDescription.trim().length > 0 && damagePriority !== "",
    [damageDescription, damagePriority]
  );

  const handleSubmitDamage = useCallback(async () => {
    if (!canSubmitDamage || !damageEquipmentId) return;

    // Change equipment status to MAINTENANCE locally
    setEquipmentOverrides((prev) => ({
      ...prev,
      [damageEquipmentId]: {
        ...prev[damageEquipmentId],
        status: "MAINTENANCE" as EquipmentStatus,
      },
    }));

    // Persist to Firestore
    try {
      await updateEquipment(damageEquipmentId, {
        status: "MAINTENANCE",
        damageDescription,
        damagePriority,
        reportedBy: userData?.id || user?.uid,
        reportedAt: new Date(),
      });
    } catch (error) {
      console.error("Failed to update equipment in Firestore:", error);
    }

    setDamageDialogOpen(false);

    toast({
      title: "Hasar Raporu Gönderildi",
      description: `${damageEquipment?.name} için hasar raporu oluşturuldu ve yöneticiye bildirildi.`,
    });
  }, [canSubmitDamage, damageEquipmentId, damageEquipment, damageDescription, damagePriority, toast, updateEquipment, user, userData]);

  if (dataLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
        <LoadingSkeleton variant="card" count={3} className="lg:grid-cols-3" />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  if (!selectedHorse) {
    return (
      <div className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
        <div className="text-center py-12 text-muted-foreground">
          <Wrench className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>Henüz at kaydı bulunmamaktadır.</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto"
    >
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Wrench className="h-6 w-6" />
          Ekipman Yönetimi
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Atlara atanan ekipmanları görüntüleyin ve hasar raporları oluşturun
        </p>
      </div>

      {/* Horse Selection - Horizontal Scroll */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          At Seçimi
        </h2>
        <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 scrollbar-hide">
          {horseInfoList.map((horse, index) => {
            const isSelected = horse.id === selectedHorseId;
            const eqCount = assignments.filter(
              (a) => a.horseId === horse.id && !a.removedAt
            ).length;

            return (
              <motion.button
                key={horse.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.06 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSelectedHorseId(horse.id)}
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
                  {AVATAR_INITIALS(horse.name)}
                </motion.div>
                <span className="text-sm font-medium truncate max-w-[90px]">
                  {horse.name}
                </span>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  <Wrench className="h-3 w-3 mr-1" />
                  {eqCount} ekipman
                </Badge>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Selected Horse Equipment */}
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
                  {AVATAR_INITIALS(selectedHorse.name)}
                </div>
                {selectedHorse.name} - Ekipmanlar
              </CardTitle>
              <Badge variant="secondary">{horseEquipment.length} adet</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {horseEquipment.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-10"
              >
                <Wrench className="h-12 w-12 mx-auto mb-3 opacity-30 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Bu ata atanmış ekipman bulunmamaktadır.
                </p>
              </motion.div>
            ) : (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="space-y-3"
              >
                {horseEquipment.map((eq) => {
                  const maintenanceSoon = isMaintenanceSoon(
                    eq.nextMaintenanceDate
                  );
                  const maintenanceOverdue = isMaintenanceOverdue(
                    eq.nextMaintenanceDate
                  );
                  const days = eq.nextMaintenanceDate
                    ? daysUntil(eq.nextMaintenanceDate)
                    : null;

                  return (
                    <motion.div
                      key={eq.id}
                      variants={itemVariants}
                      className={cn(
                        "rounded-xl border-2 p-4 transition-all",
                        eq.status === "MAINTENANCE"
                          ? "border-yellow-300 dark:border-yellow-800 bg-yellow-50/30 dark:bg-yellow-950/10"
                          : eq.status === "RETIRED"
                            ? "border-red-200 dark:border-red-800/50 bg-red-50/20 dark:bg-red-950/10"
                            : maintenanceOverdue
                              ? "border-orange-300 dark:border-orange-800"
                              : "border-muted"
                      )}
                    >
                      {/* Equipment info */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-base">{eq.name}</p>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <Badge
                              className={cn(
                                "border-0 text-[10px]",
                                EQUIPMENT_TYPE_COLORS[eq.type] || EQUIPMENT_TYPE_COLORS.other
                              )}
                            >
                              {EQUIPMENT_TYPE_LABELS[eq.type] || "Diğer"}
                            </Badge>
                            <Badge
                              className={cn(
                                "border-0 text-[10px]",
                                EQUIPMENT_STATUS_COLORS[eq.status]
                              )}
                            >
                              {eq.status === "ACTIVE" ? (
                                <Shield className="h-3 w-3 mr-1" />
                              ) : eq.status === "MAINTENANCE" ? (
                                <ShieldAlert className="h-3 w-3 mr-1" />
                              ) : (
                                <ShieldOff className="h-3 w-3 mr-1" />
                              )}
                              {EQUIPMENT_STATUS_LABELS[eq.status]}
                            </Badge>
                          </div>
                        </div>
                        {/* Damage report button */}
                        {eq.status === "ACTIVE" && (
                          <motion.div whileTap={{ scale: 0.95 }}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-10 px-3 text-orange-600 border-orange-200 hover:bg-orange-50 dark:text-orange-400 dark:border-orange-800 dark:hover:bg-orange-950/30"
                              onClick={() => openDamageDialog(eq.id)}
                            >
                              <AlertTriangle className="h-4 w-4 mr-1" />
                              Hasar Bildir
                            </Button>
                          </motion.div>
                        )}
                      </div>

                      {/* Maintenance date */}
                      {eq.nextMaintenanceDate && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className={cn(
                            "mt-3 flex items-center gap-2 text-sm rounded-lg p-2",
                            maintenanceOverdue
                              ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"
                              : maintenanceSoon
                                ? "bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400"
                                : "bg-muted/50 text-muted-foreground"
                          )}
                        >
                          <Calendar className="h-4 w-4 flex-shrink-0" />
                          <span>
                            Sonraki bakım:{" "}
                            {formatDate(eq.nextMaintenanceDate)}
                          </span>
                          {maintenanceOverdue && (
                            <Badge variant="destructive" className="ml-auto text-[10px]">
                              Gecikti
                            </Badge>
                          )}
                          {maintenanceSoon && !maintenanceOverdue && days !== null && (
                            <Badge
                              className="ml-auto text-[10px] bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400 border-0"
                            >
                              {days} gün kaldı
                            </Badge>
                          )}
                        </motion.div>
                      )}

                      {/* Warranty info */}
                      {eq.warrantyEndDate && (() => {
                        const wStatus = getWarrantyStatus(eq.warrantyEndDate);
                        const wDays = eq.warrantyEndDate ? daysUntil(eq.warrantyEndDate) : 0;
                        return (
                          <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={cn(
                              "mt-2 flex items-center gap-2 text-sm rounded-lg p-2",
                              wStatus === "expired"
                                ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"
                                : wStatus === "expiring"
                                  ? "bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400"
                                  : "bg-green-50 dark:bg-green-950/30 text-green-600 dark:text-green-400"
                            )}
                          >
                            {wStatus === "active" && <ShieldCheck className="h-4 w-4 flex-shrink-0" />}
                            {wStatus === "expiring" && <ShieldAlert className="h-4 w-4 flex-shrink-0" />}
                            {wStatus === "expired" && <ShieldX className="h-4 w-4 flex-shrink-0" />}
                            <span>
                              Garanti: {formatDate(eq.warrantyEndDate)}
                              {eq.warrantyProvider && ` - ${eq.warrantyProvider}`}
                            </span>
                            {wStatus === "expired" && (
                              <Badge className="ml-auto text-[10px] bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-0">
                                Suresi dolmus
                              </Badge>
                            )}
                            {wStatus === "expiring" && (
                              <Badge className="ml-auto text-[10px] bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-0">
                                {wDays} gun kaldi
                              </Badge>
                            )}
                          </motion.div>
                        );
                      })()}
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* All Equipment List (Collapsible) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowAllEquipment(!showAllEquipment)}
          className="w-full flex items-center justify-between p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-muted-foreground" />
            <span className="font-semibold">Tüm Ekipmanlar</span>
            <Badge variant="secondary">{equipment.length}</Badge>
          </div>
          <motion.div
            animate={{ rotate: showAllEquipment ? 180 : 0 }}
            transition={{ duration: 0.2 }}
          >
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
          </motion.div>
        </motion.button>

        <AnimatePresence>
          {showAllEquipment && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="mt-3 space-y-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ekipman ara..."
                    className="pl-10 h-12 text-base"
                  />
                </div>

                {/* Filters */}
                <div className="flex gap-2 flex-wrap">
                  <Select
                    value={typeFilter}
                    onValueChange={(v) => setTypeFilter(v as TypeFilter)}
                  >
                    <SelectTrigger className="w-[160px] h-10">
                      <SelectValue placeholder="Tür" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tüm Türler</SelectItem>
                      {(
                        Object.entries(EQUIPMENT_TYPE_LABELS) as [
                          EquipmentType,
                          string
                        ][]
                      ).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={statusFilter}
                    onValueChange={(v) => setStatusFilter(v as StatusFilter)}
                  >
                    <SelectTrigger className="w-[160px] h-10">
                      <SelectValue placeholder="Durum" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tüm Durumlar</SelectItem>
                      {(
                        Object.entries(EQUIPMENT_STATUS_LABELS) as [
                          EquipmentStatus,
                          string
                        ][]
                      ).map(([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Equipment grid */}
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                  key={`${typeFilter}-${statusFilter}-${searchQuery}`}
                >
                  {filteredEquipment.map((eq) => {
                    // Which horse is this assigned to?
                    const assignment = assignments.find(
                      (a) => a.equipmentId === eq.id && !a.removedAt
                    );
                    const assignedHorse = assignment
                      ? horseInfoList.find((h) => h.id === assignment.horseId)
                      : null;

                    return (
                      <motion.div key={eq.id} variants={itemVariants}>
                        <Card
                          className={cn(
                            "transition-all",
                            eq.status === "MAINTENANCE"
                              ? "border-yellow-200 dark:border-yellow-800/50"
                              : eq.status === "RETIRED"
                                ? "border-red-200 dark:border-red-800/50 opacity-60"
                                : ""
                          )}
                        >
                          <CardContent className="p-4 space-y-2">
                            <p className="font-bold text-sm truncate">
                              {eq.name}
                            </p>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge
                                className={cn(
                                  "border-0 text-[10px]",
                                  EQUIPMENT_TYPE_COLORS[eq.type] || EQUIPMENT_TYPE_COLORS.other
                                )}
                              >
                                {EQUIPMENT_TYPE_LABELS[eq.type] || "Diğer"}
                              </Badge>
                              <Badge
                                className={cn(
                                  "border-0 text-[10px]",
                                  EQUIPMENT_STATUS_COLORS[eq.status]
                                )}
                              >
                                {EQUIPMENT_STATUS_LABELS[eq.status]}
                              </Badge>
                            </div>
                            {assignedHorse && (
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <div
                                  className={cn(
                                    "w-5 h-5 rounded-full flex items-center justify-center text-white text-[8px] font-bold",
                                    assignedHorse.avatarColor
                                  )}
                                >
                                  {AVATAR_INITIALS(assignedHorse.name)}
                                </div>
                                <span>{assignedHorse.name}</span>
                              </div>
                            )}
                            {!assignedHorse && (
                              <p className="text-xs text-muted-foreground italic">
                                Atanmamış
                              </p>
                            )}
                            {eq.purchaseDate && (
                              <p className="text-[10px] text-muted-foreground">
                                Alış: {formatDate(eq.purchaseDate)}
                                {eq.purchaseCost && (
                                  <span className="ml-1">
                                    - {eq.purchaseCost.toLocaleString("tr-TR")} TL
                                  </span>
                                )}
                              </p>
                            )}
                            {eq.warrantyEndDate && (() => {
                              const wStatus = getWarrantyStatus(eq.warrantyEndDate);
                              const wDays = eq.warrantyEndDate ? daysUntil(eq.warrantyEndDate) : 0;
                              return (
                                <div className="flex items-center gap-1.5">
                                  {wStatus === "active" && (
                                    <Badge className="text-[10px] px-1.5 py-0 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0">
                                      <ShieldCheck className="h-3 w-3 mr-0.5" />
                                      Garantili
                                    </Badge>
                                  )}
                                  {wStatus === "expiring" && (
                                    <Badge className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-0">
                                      <ShieldAlert className="h-3 w-3 mr-0.5" />
                                      {wDays} gun
                                    </Badge>
                                  )}
                                  {wStatus === "expired" && (
                                    <Badge className="text-[10px] px-1.5 py-0 bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-0">
                                      <ShieldX className="h-3 w-3 mr-0.5" />
                                      Suresi dolmus
                                    </Badge>
                                  )}
                                </div>
                              );
                            })()}
                          </CardContent>
                        </Card>
                      </motion.div>
                    );
                  })}
                </motion.div>

                {filteredEquipment.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-10 text-muted-foreground"
                  >
                    <Wrench className="h-12 w-12 mx-auto mb-3 opacity-40" />
                    <p className="text-sm">
                      Filtrelere uygun ekipman bulunmamaktadır.
                    </p>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Damage Report Dialog */}
      <Dialog open={damageDialogOpen} onOpenChange={setDamageDialogOpen}>
        <DialogContent className="max-w-md mx-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Hasar Bildir
            </DialogTitle>
            <DialogDescription>
              Ekipmandaki hasarı raporlayın. Yöneticiye otomatik bildirim
              gönderilecektir.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 mt-2">
            {/* Equipment name (read-only) */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Ekipman
              </label>
              <div className="h-12 px-4 flex items-center rounded-md bg-muted text-sm font-medium">
                {damageEquipment?.name ?? "-"}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Hasar Açıklaması <span className="text-red-500">*</span>
              </label>
              <Textarea
                value={damageDescription}
                onChange={(e) => setDamageDescription(e.target.value)}
                placeholder="Hasarın detaylarını açıklayınız..."
                className="min-h-[100px] text-base"
              />
            </div>

            {/* Priority */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Öncelik <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRIORITY_OPTIONS.map((option) => {
                  const isSelected = damagePriority === option.value;
                  return (
                    <motion.button
                      key={option.value}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setDamagePriority(option.value)}
                      className={cn(
                        "p-3 rounded-xl border-2 text-sm font-medium transition-all text-center",
                        isSelected
                          ? option.color
                          : "border-muted bg-muted/30 text-muted-foreground hover:bg-muted/50"
                      )}
                    >
                      {option.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Photo upload */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Fotoğraf
              </label>
              <div className="flex gap-3 mb-3">
                <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                  <Button
                    variant="outline"
                    className="w-full h-12 text-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Camera className="h-4 w-4 mr-2" />
                    Kamera
                  </Button>
                </motion.div>
                <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                  <Button
                    variant="outline"
                    className="w-full h-12 text-sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus className="h-4 w-4 mr-2" />
                    Galeri
                  </Button>
                </motion.div>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleDamagePhotoSelect}
                className="hidden"
              />
              {/* Photo previews */}
              <AnimatePresence>
                {damagePhotos.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="grid grid-cols-3 gap-2"
                  >
                    {damagePhotos.map((photo, index) => (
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
                          onClick={() => handleRemoveDamagePhoto(index)}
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
          </div>

          <DialogFooter className="mt-4">
            <motion.div whileTap={{ scale: 0.97 }} className="w-full">
              <Button
                className="w-full h-14 text-base font-semibold"
                disabled={!canSubmitDamage}
                onClick={handleSubmitDamage}
              >
                <Send className="h-5 w-5 mr-2" />
                Bildir
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
