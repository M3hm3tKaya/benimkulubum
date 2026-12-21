"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Plus,
  Pencil,
  Trash2,
  Users,
  Layers,
  Lightbulb,
  RectangleHorizontal,
  Clock,
  AlertCircle,
  Calendar,
} from "lucide-react";
import type { Arena, ArenaType } from "@benimkulubum/shared";
import { ARENA_TYPE_LABELS } from "@benimkulubum/shared";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { EmptyState } from "@/components/shared/empty-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useToast } from "@/components/ui/use-toast";
import { ArenaFormDialog } from "@/components/arenas/arena-form-dialog";
import { ArenaCalendarOverrides } from "@/components/arenas/arena-calendar-overrides";
import type { OverrideEntry } from "@/components/arenas/arena-calendar-overrides";
import { useArenas, useArenaScheduleOverrides, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";

// -- Type color mapping --

const ARENA_TYPE_COLORS: Record<ArenaType, string> = {
  indoor: "bg-blue-100 text-blue-800 border-blue-200",
  outdoor: "bg-green-100 text-green-800 border-green-200",
  mini: "bg-yellow-100 text-yellow-800 border-yellow-200",
  round_pen: "bg-orange-100 text-orange-800 border-orange-200",
};

// -- Working hours helpers --

interface DaySchedule {
  start: string;
  end: string;
}

type WorkingHoursMap = Record<string, DaySchedule>;

const DAY_SHORT_LABELS: Record<string, string> = {
  monday: "Pzt",
  tuesday: "Sal",
  wednesday: "Car",
  thursday: "Per",
  friday: "Cum",
  saturday: "Cmt",
  sunday: "Paz",
};

const DAY_ORDER = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

function formatWorkingHours(hours: WorkingHoursMap): string[] {
  if (!hours || Object.keys(hours).length === 0) {
    return ["Belirtilmemiş"];
  }

  // Group consecutive days with the same schedule
  const activeDays = DAY_ORDER.filter((d) => hours[d]);
  if (activeDays.length === 0) return ["Kapalı"];

  const groups: { days: string[]; start: string; end: string }[] = [];

  for (const day of activeDays) {
    const sched = hours[day];
    const last = groups[groups.length - 1];
    if (
      last &&
      last.start === sched.start &&
      last.end === sched.end &&
      DAY_ORDER.indexOf(day) ===
        DAY_ORDER.indexOf(last.days[last.days.length - 1]) + 1
    ) {
      last.days.push(day);
    } else {
      groups.push({ days: [day], start: sched.start, end: sched.end });
    }
  }

  return groups.map((g) => {
    const dayRange =
      g.days.length === 1
        ? DAY_SHORT_LABELS[g.days[0]]
        : `${DAY_SHORT_LABELS[g.days[0]]}-${DAY_SHORT_LABELS[g.days[g.days.length - 1]]}`;
    return `${dayRange}: ${g.start}-${g.end}`;
  });
}

// -- Arena Row type (mapped from Firestore) --

interface ArenaRow extends Arena {
  workingHours: WorkingHoursMap;
  currentUsage: number;
}

// -- Helper: Map Firestore document to ArenaRow --

function mapFirestoreToArenaRow(doc: Record<string, unknown>): ArenaRow {
  // schedule array (UI format) veya workingHours object (legacy) parse et
  let workingHours: WorkingHoursMap = {};
  const rawSchedule = doc.schedule as Array<{ dayKey: string; enabled: boolean; start: string; end: string }> | undefined;
  if (Array.isArray(rawSchedule)) {
    for (const entry of rawSchedule) {
      if (entry.enabled && entry.dayKey) {
        workingHours[entry.dayKey] = { start: entry.start, end: entry.end };
      }
    }
  } else {
    const rawWorkingHours = doc.workingHours as WorkingHoursMap | undefined;
    workingHours = rawWorkingHours && typeof rawWorkingHours === "object"
      ? rawWorkingHours
      : {};
  }

  return {
    id: doc.id as string,
    clubId: (doc.clubId as string) || "",
    name: (doc.name as string) || "",
    type: (doc.type as ArenaType) || "indoor",
    capacity: typeof doc.capacity === "number" ? doc.capacity : 0,
    surface: (doc.surface as string) || "",
    dimensions: (doc.dimensions as string) || undefined,
    hasLighting: doc.hasLighting === true,
    hasMirrors: doc.hasMirrors === true,
    isActive: doc.isActive !== false,
    notes: (doc.notes as string) || "",
    createdAt: doc.createdAt instanceof Date
      ? doc.createdAt
      : typeof doc.createdAt === "object" && doc.createdAt !== null && "toDate" in doc.createdAt
        ? (doc.createdAt as { toDate: () => Date }).toDate()
        : new Date(),
    workingHours,
    currentUsage: typeof doc.currentUsage === "number" ? doc.currentUsage : 0,
    isAvailableForRental: doc.isAvailableForRental === true,
    rentalPricePerHour: typeof doc.rentalPricePerHour === "number" ? doc.rentalPricePerHour : undefined,
  };
}

// -- Capacity bar component --

function CapacityBar({
  capacity,
  currentUsage,
}: {
  capacity: number;
  currentUsage: number;
}) {
  const percentage = capacity > 0 ? Math.min((currentUsage / capacity) * 100, 100) : 0;
  const barColor =
    percentage > 80
      ? "bg-red-500"
      : percentage > 50
        ? "bg-yellow-500"
        : "bg-green-500";

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground flex items-center gap-1">
          <Users className="h-3 w-3" />
          Kapasite: {capacity} binici
        </span>
        <span className="text-muted-foreground">
          {currentUsage}/{capacity}
        </span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <motion.div
          className={cn("h-full rounded-full", barColor)}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
        />
      </div>
    </div>
  );
}

// -- Card animation variants --

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: "easeOut" },
  },
};

// -- Main Page Component --

export default function AdminArenasPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const { data: firestoreArenas, loading, error } = useArenas();
  const { addItem: addArena, updateItem: updateArena, removeItem: deleteArena } = useClubMutation("arenas");
  const { data: rawOverrides } = useArenaScheduleOverrides();
  const { addItem: addOverrideItem, removeItem: removeOverrideItem } = useClubMutation("arenaScheduleOverrides");

  // Map Firestore data to ArenaRow format
  const arenas = useMemo(() => {
    return firestoreArenas.map(mapFirestoreToArenaRow);
  }, [firestoreArenas]);

  // Map overrides for calendar component
  const overrides = useMemo<OverrideEntry[]>(() => {
    return rawOverrides.map((o) => ({
      id: o.id as string,
      arenaId: (o.arenaId as string) ?? "",
      date: (o.date as string) ?? "",
      isClosed: o.isClosed === true,
      customHours: o.customHours as { start: string; end: string } | undefined,
      reason: (o.reason as string) ?? undefined,
    }));
  }, [rawOverrides]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingArena, setEditingArena] = useState<ArenaRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArenaRow | null>(null);
  const [calendarArena, setCalendarArena] = useState<ArenaRow | null>(null);

  const handleAdd = useCallback(() => {
    setEditingArena(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback(
    (arena: ArenaRow) => {
      setEditingArena(arena);
      setFormOpen(true);
    },
    []
  );

  const handleFormSubmit = useCallback(
    async (data: Record<string, unknown>) => {
      try {
        if (editingArena) {
          await updateArena(editingArena.id, { ...data });
          toast({
            title: "Manej Güncellendi",
            description: `${data.name} başarıyla güncellendi.`,
          });
        } else {
          await addArena({ ...data });
          toast({
            title: "Manej Eklendi",
            description: `${data.name} başarıyla eklendi.`,
          });
        }
        setFormOpen(false);
      } catch (error) {
        console.error("Manej kaydetme hatası:", error);
        toast({
          title: "Hata",
          description: "İşlem sırasında bir hata oluştu.",
          variant: "destructive",
        });
      }
    },
    [editingArena, toast, addArena, updateArena]
  );

  const handleDelete = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await deleteArena(deleteTarget.id);
      toast({
        title: "Manej Silindi",
        description: `${deleteTarget.name} başarıyla silindi.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      console.error("Manej silme hatası:", error);
      toast({
        title: "Hata",
        description: "Silme işlemi sırasında bir hata oluştu.",
        variant: "destructive",
      });
    }
  }, [deleteTarget, toast, deleteArena]);

  const handleAddOverride = useCallback(
    async (data: Omit<OverrideEntry, "id">) => {
      try {
        // Remove existing override for same arena+date if any
        const existing = overrides.find(
          (o) => o.arenaId === data.arenaId && o.date === data.date
        );
        if (existing) {
          await removeOverrideItem(existing.id);
        }
        await addOverrideItem({
          ...data,
          createdBy: user?.uid ?? "",
        } as Record<string, unknown>);
        toast({
          title: "Takvim Guncellendi",
          description: `${data.date} icin program degisikligi kaydedildi.`,
        });
      } catch (err) {
        console.error("Override kaydetme hatasi:", err);
        toast({
          title: "Hata",
          description: "Program degisikligi kaydedilemedi.",
          variant: "destructive",
        });
      }
    },
    [overrides, addOverrideItem, removeOverrideItem, user, toast]
  );

  const handleRemoveOverride = useCallback(
    async (overrideId: string) => {
      try {
        await removeOverrideItem(overrideId);
        toast({
          title: "Degisiklik Kaldirildi",
          description: "Program degisikligi basariyla kaldirildi.",
        });
      } catch (err) {
        console.error("Override silme hatasi:", err);
        toast({
          title: "Hata",
          description: "Program degisikligi kaldirilamadi.",
          variant: "destructive",
        });
      }
    },
    [removeOverrideItem, toast]
  );

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={4} className="lg:grid-cols-3 md:grid-cols-2" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="h-16 w-16 text-destructive/50 mb-4" />
          <h3 className="text-lg font-semibold">Veri yüklenirken hata oluştu</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="p-6 space-y-6"
    >
      {/* -- Header -- */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <motion.h1
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="text-2xl font-bold flex items-center gap-2"
        >
          <MapPin className="h-6 w-6" />
          Manej Yönetimi
        </motion.h1>
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={handleAdd}>
              <Plus className="h-4 w-4 mr-2" />
              Yeni Manej Ekle
            </Button>
          </motion.div>
        </motion.div>
      </div>

      {/* -- Content -- */}
      {arenas.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title="Henüz Manej Eklenmemiş"
          description="Kulübünüze ait manej alanları burada görüntülenecektir. Yeni bir manej ekleyerek başlayabilirsiniz."
          action={{
            label: "Yeni Manej Ekle",
            onClick: handleAdd,
          }}
        />
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          <AnimatePresence mode="popLayout">
            {arenas.map((arena) => (
              <motion.div
                key={arena.id}
                variants={cardVariants}
                layout
                whileHover={{ scale: 1.02, y: -2 }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              >
                <Card className="h-full flex flex-col overflow-hidden">
                  {/* Card Header */}
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {/* Active status dot */}
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{
                              type: "spring",
                              stiffness: 400,
                              damping: 15,
                              delay: 0.2,
                            }}
                            className={cn(
                              "h-2.5 w-2.5 rounded-full shrink-0",
                              arena.isActive ? "bg-green-500" : "bg-red-500"
                            )}
                            title={arena.isActive ? "Aktif" : "Pasif"}
                          />
                          <CardTitle className="text-base truncate">
                            {arena.name}
                          </CardTitle>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs font-medium",
                            ARENA_TYPE_COLORS[arena.type]
                          )}
                        >
                          {ARENA_TYPE_LABELS[arena.type]}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>

                  {/* Card Content */}
                  <CardContent className="flex-1 space-y-4 pb-3">
                    {/* Capacity Bar */}
                    <CapacityBar
                      capacity={arena.capacity}
                      currentUsage={arena.currentUsage}
                    />

                    {/* Surface */}
                    {arena.surface && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="flex items-center gap-2 text-sm"
                      >
                        <Layers className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-muted-foreground">Zemin:</span>
                        <span className="font-medium">{arena.surface}</span>
                      </motion.div>
                    )}

                    {/* Dimensions */}
                    {arena.dimensions && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.45 }}
                        className="flex items-center gap-2 text-sm"
                      >
                        <RectangleHorizontal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-muted-foreground">Boyut:</span>
                        <span className="font-medium">{arena.dimensions}</span>
                      </motion.div>
                    )}

                    {/* Features */}
                    {(arena.hasLighting || arena.hasMirrors) && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        className="flex items-center gap-2 flex-wrap"
                      >
                        {arena.hasLighting && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                            <Lightbulb className="h-3 w-3" />
                            Aydınlatma
                          </span>
                        )}
                        {arena.hasMirrors && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                            <RectangleHorizontal className="h-3 w-3" />
                            Aynalar
                          </span>
                        )}
                      </motion.div>
                    )}

                    {/* Working Hours */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.55 }}
                      className="space-y-1"
                    >
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>Çalışma Saatleri</span>
                      </div>
                      <div className="text-xs space-y-0.5 pl-5">
                        {formatWorkingHours(arena.workingHours).map(
                          (line, i) => (
                            <div key={i} className="font-medium">
                              {line}
                            </div>
                          )
                        )}
                      </div>
                    </motion.div>
                  </CardContent>

                  {/* Card Footer */}
                  <CardFooter className="border-t pt-3 gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(arena)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>Düzenle</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setCalendarArena(arena)}
                            >
                              <Calendar className="h-3.5 w-3.5" />
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>Takvim</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setDeleteTarget(arena)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </motion.div>
                        </TooltipTrigger>
                        <TooltipContent>Sil</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </CardFooter>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* -- Form Dialog -- */}
      <ArenaFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        arena={editingArena}
        onSubmit={handleFormSubmit}
      />

      {/* -- Delete Confirm Dialog -- */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Manej Silinsin mi?"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" isimli manej kalıcı olarak silinecektir. Bu işlem geri alınamaz.`
            : ""
        }
        onConfirm={handleDelete}
        confirmText="Sil"
        cancelText="Vazgeç"
        variant="destructive"
      />

      {/* -- Arena Calendar Overrides Dialog -- */}
      {calendarArena && (
        <ArenaCalendarOverrides
          open={!!calendarArena}
          onOpenChange={(open) => {
            if (!open) setCalendarArena(null);
          }}
          arena={{ id: calendarArena.id, name: calendarArena.name }}
          overrides={overrides}
          onAddOverride={handleAddOverride}
          onRemoveOverride={handleRemoveOverride}
        />
      )}
    </motion.div>
  );
}
