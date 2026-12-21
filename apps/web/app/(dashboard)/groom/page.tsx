"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardCheck,
  ChevronLeft,
  ChevronRight,
  Calendar,
  ListFilter,
  Sparkles,
  Wheat,
  Wrench,
  Wind,
  Pill,
  Droplets,
  Search,
  Clock,
  CheckCircle,
  Loader2,
  SkipForward,
  CircleDot,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import {
  TaskCard,
  type ClubTaskData,
  type TaskType,
  type TaskStatus,
} from "@/components/groom/task-card";
import {
  PaddockGrid,
  type PaddockInfo,
} from "@/components/groom/paddock-grid";
import { useAuth } from "@/lib/auth-context";
import { useTasks, useHorses, useClubUsers, useClubMutation } from "@/lib/hooks/use-club-data";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type FilterStatus = "ALL" | TaskStatus;
type FilterType = "ALL" | TaskType;

// ---------------------------------------------------------------------------
// Date Helpers
// ---------------------------------------------------------------------------

function formatDate(date: Date): string {
  const days = [
    "Pazar",
    "Pazartesi",
    "Salı",
    "Çarşamba",
    "Perşembe",
    "Cuma",
    "Cumartesi",
  ];
  const months = [
    "Ocak",
    "Şubat",
    "Mart",
    "Nisan",
    "Mayıs",
    "Haziran",
    "Temmuz",
    "Ağustos",
    "Eylül",
    "Ekim",
    "Kasım",
    "Aralık",
  ];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate();
  }
  return null;
}

// ---------------------------------------------------------------------------
// Task Type Label Map
// ---------------------------------------------------------------------------

const TASK_TYPE_LABELS: Record<TaskType, string> = {
  GROOMING: "Tımarlık",
  FEEDING: "Beslenme",
  TACK_UP: "Takımlama",
  COOL_DOWN: "Soğutma",
  MEDICATION: "İlaç",
  CLEANING: "Temizlik",
  EQUIPMENT_CHECK: "Ekipman Kontrol",
};

const TASK_TYPE_ICONS: Record<TaskType, typeof Sparkles> = {
  GROOMING: Sparkles,
  FEEDING: Wheat,
  TACK_UP: Wrench,
  COOL_DOWN: Wind,
  MEDICATION: Pill,
  CLEANING: Droplets,
  EQUIPMENT_CHECK: Search,
};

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
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Summary Card Animated Count
// ---------------------------------------------------------------------------

function AnimatedCount({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  return (
    <motion.span
      key={value}
      initial={{ scale: 1.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 20 }}
      className={cn("text-2xl font-bold tabular-nums", className)}
    >
      {value}
    </motion.span>
  );
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function GroomTaskManagementPage() {
  const { user, userData } = useAuth();
  const { data: rawTasks, loading: tasksLoading } = useTasks();
  const { updateItem: updateTask } = useClubMutation("tasks");
  const { data: rawHorses, loading: horsesLoading } = useHorses();
  const { data: rawUsers, loading: usersLoading } = useClubUsers();

  const dataLoading = tasksLoading || horsesLoading || usersLoading;

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [taskOverrides, setTaskOverrides] = useState<
    Record<string, Partial<ClubTaskData>>
  >({});
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("ALL");
  const [filterType, setFilterType] = useState<FilterType>("ALL");
  const [showFilters, setShowFilters] = useState(false);

  const isToday = isSameDay(currentDate, new Date());

  // ---------- Lookup maps ----------
  const horseMap = useMemo(() => {
    const m: Record<string, string> = {};
    rawHorses.forEach((h) => {
      m[h.id as string] = (h.name as string) || (h.displayName as string) || "Bilinmeyen At";
    });
    return m;
  }, [rawHorses]);

  const userMap = useMemo(() => {
    const m: Record<string, string> = {};
    rawUsers.forEach((u) => {
      m[u.id as string] = (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim() || "";
    });
    return m;
  }, [rawUsers]);

  // ---------- Build tasks from Firestore ----------
  const tasks: ClubTaskData[] = useMemo(() => {
    return rawTasks
      .filter((t) => {
        const scheduledAt = toDate(t.scheduledAt);
        if (!scheduledAt) return false;
        return isSameDay(scheduledAt, currentDate);
      })
      .map((t) => {
        const id = t.id as string;
        const override = taskOverrides[id] || {};

        const type = ((t.type as string) || "GROOMING").toUpperCase() as TaskType;
        const status = (override.status || ((t.status as string) || "PENDING").toUpperCase()) as TaskStatus;
        const horseId = (t.horseId as string) || "";
        const assigneeId = (t.assigneeId as string) || "";
        const scheduledAt = toDate(t.scheduledAt) || new Date();
        const completedAt = override.completedAt
          ? override.completedAt
          : toDate(t.completedAt) || undefined;
        const notes = override.notes !== undefined ? override.notes : ((t.notes as string) || undefined);

        // Parse checklist
        let checklist: { item: string; done: boolean }[] = [];
        if (override.checklist) {
          checklist = override.checklist;
        } else if (Array.isArray(t.checklist)) {
          checklist = (t.checklist as { item: string; done: boolean }[]).map(
            (c) => ({
              item: (c.item as string) || "",
              done: (c.done as boolean) || false,
            })
          );
        }

        return {
          id,
          type,
          assigneeId,
          creatorId: (t.creatorId as string) || "",
          horseId,
          scheduledAt,
          completedAt,
          status,
          checklist,
          notes,
          appointmentId: (t.appointmentId as string) || undefined,
        } as ClubTaskData;
      })
      .sort(
        (a, b) =>
          new Date(a.scheduledAt).getTime() -
          new Date(b.scheduledAt).getTime()
      );
  }, [rawTasks, currentDate, taskOverrides]);

  // ---------------------------------------------------------------------------
  // Date Navigation
  // ---------------------------------------------------------------------------

  const handlePrevDay = useCallback(() => {
    setCurrentDate((prev) => addDays(prev, -1));
  }, []);

  const handleNextDay = useCallback(() => {
    setCurrentDate((prev) => addDays(prev, 1));
  }, []);

  const handleToday = useCallback(() => {
    setCurrentDate(new Date());
  }, []);

  // ---------------------------------------------------------------------------
  // Task Actions
  // ---------------------------------------------------------------------------

  const handleStatusChange = useCallback(
    async (taskId: string, newStatus: TaskStatus) => {
      setTaskOverrides((prev) => ({
        ...prev,
        [taskId]: {
          ...prev[taskId],
          status: newStatus,
          completedAt:
            newStatus === "COMPLETED" ? new Date() : prev[taskId]?.completedAt,
        },
      }));

      // Persist to Firestore
      try {
        await updateTask(taskId, {
          status: newStatus,
          ...(newStatus === "COMPLETED" ? { completedAt: new Date() } : {}),
        });
      } catch (error) {
        console.error("Failed to update task status in Firestore:", error);
      }
    },
    [updateTask]
  );

  const handleChecklistToggle = useCallback(
    (taskId: string, itemIndex: number) => {
      setTaskOverrides((prev) => {
        const existing = prev[taskId];
        const task = tasks.find((t) => t.id === taskId);
        const currentChecklist = existing?.checklist || task?.checklist || [];
        const updatedChecklist = currentChecklist.map((item, i) => {
          if (i !== itemIndex) return item;
          return { ...item, done: !item.done };
        });
        return {
          ...prev,
          [taskId]: {
            ...existing,
            checklist: updatedChecklist,
          },
        };
      });
    },
    [tasks]
  );

  const handleNotesChange = useCallback(
    (taskId: string, notes: string) => {
      setTaskOverrides((prev) => ({
        ...prev,
        [taskId]: {
          ...prev[taskId],
          notes,
        },
      }));
    },
    []
  );

  // ---------------------------------------------------------------------------
  // Filtered & Sorted Tasks
  // ---------------------------------------------------------------------------

  const filteredTasks = useMemo(() => {
    let result = [...tasks];

    if (filterStatus !== "ALL") {
      result = result.filter((t) => t.status === filterStatus);
    }

    if (filterType !== "ALL") {
      result = result.filter((t) => t.type === filterType);
    }

    return result;
  }, [tasks, filterStatus, filterType]);

  const activeTasks = useMemo(
    () =>
      filteredTasks.filter(
        (t) => t.status !== "COMPLETED" && t.status !== "SKIPPED"
      ),
    [filteredTasks]
  );

  const completedTasks = useMemo(
    () =>
      filteredTasks.filter(
        (t) => t.status === "COMPLETED" || t.status === "SKIPPED"
      ),
    [filteredTasks]
  );

  // ---------------------------------------------------------------------------
  // Summary Stats
  // ---------------------------------------------------------------------------

  const stats = useMemo(() => {
    const total = tasks.length;
    const pending = tasks.filter((t) => t.status === "PENDING").length;
    const inProgress = tasks.filter(
      (t) => t.status === "IN_PROGRESS"
    ).length;
    const completed = tasks.filter(
      (t) => t.status === "COMPLETED"
    ).length;
    return { total, pending, inProgress, completed };
  }, [tasks]);

  // ---------------------------------------------------------------------------
  // Paddock data from horses
  // ---------------------------------------------------------------------------

  const paddocks: PaddockInfo[] = useMemo(() => {
    const today = new Date();
    return rawHorses.map((h, index) => {
      const horseName = (h.name as string) || (h.displayName as string) || "";
      const stallCleanedAt = toDate(h.stallCleanedAt) || toDate(h.lastCleaned);
      const stallChecklistUpdatedAt = toDate(h.stallChecklistUpdatedAt);
      const cleanedToday = stallCleanedAt && isSameDay(stallCleanedAt, today);
      const checklistFromToday = stallChecklistUpdatedAt && isSameDay(stallChecklistUpdatedAt, today);

      const storedChecklist: { item: string; done: boolean }[] = Array.isArray(h.stallChecklist)
        ? (h.stallChecklist as { item: string; done: boolean }[]).map((c) => ({
            item: String(c.item || ""),
            done: !!c.done,
          }))
        : [];

      const defaultChecklist = [
        { item: "Zemin temizligi", done: false },
        { item: "Su kontrolu", done: false },
        { item: "Yem kontrolu", done: false },
        { item: "Genel temizlik", done: false },
      ];

      // Use stored checklist if it was updated today; otherwise reset to fresh
      const effectiveChecklist = (checklistFromToday && storedChecklist.length > 0)
        ? storedChecklist
        : defaultChecklist;

      const allDone = effectiveChecklist.every((c) => c.done);
      const someDone = effectiveChecklist.some((c) => c.done);
      let status: "clean" | "attention" | "dirty";
      if (cleanedToday && allDone) status = "clean";
      else if (someDone) status = "attention";
      else status = "dirty";

      const timeStr = stallCleanedAt
        ? `${String(stallCleanedAt.getHours()).padStart(2, "0")}:${String(stallCleanedAt.getMinutes()).padStart(2, "0")}`
        : "—";
      const dateLabel = cleanedToday ? timeStr : (stallCleanedAt ? stallCleanedAt.toLocaleDateString("tr-TR") : "Hic temizlenmedi");

      return {
        id: (h.id as string) || `p${index}`,
        name: (h.stallName as string) || `Boks ${index + 1}`,
        horseName: horseName || undefined,
        lastCleaned: dateLabel,
        status,
        checklist: effectiveChecklist,
      };
    });
  }, [rawHorses]);

  // ---------- Persist paddock updates to horse documents ----------
  const { updateItem: updateHorse } = useClubMutation("horses");
  const handlePaddockUpdate = useCallback(async (updated: PaddockInfo[]) => {
    for (const p of updated) {
      const prev = paddocks.find((x) => x.id === p.id);
      if (!prev) continue;
      const changed =
        prev.status !== p.status ||
        prev.checklist.some((c, i) => c.done !== p.checklist[i]?.done);
      if (!changed) continue;
      try {
        const allDone = p.checklist.every((c) => c.done);
        await updateHorse(p.id, {
          stallChecklist: p.checklist,
          stallChecklistUpdatedAt: new Date(),
          ...(allDone ? { stallCleanedAt: new Date() } : {}),
        });
      } catch (e) {
        console.error("Boks guncellenemedi:", e);
      }
    }
  }, [paddocks, updateHorse]);

  // ---------------------------------------------------------------------------
  // Filter Status Options
  // ---------------------------------------------------------------------------

  const statusFilterOptions: { value: FilterStatus; label: string }[] = [
    { value: "ALL", label: "Tümü" },
    { value: "PENDING", label: "Bekleyen" },
    { value: "IN_PROGRESS", label: "Devam Eden" },
    { value: "COMPLETED", label: "Tamamlanan" },
    { value: "SKIPPED", label: "Atlanan" },
  ];

  const typeFilterOptions: { value: FilterType; label: string }[] = [
    { value: "ALL", label: "Tüm Türler" },
    ...Object.entries(TASK_TYPE_LABELS).map(([key, label]) => ({
      value: key as FilterType,
      label,
    })),
  ];

  // ---------------------------------------------------------------------------
  // Loading
  // ---------------------------------------------------------------------------

  if (dataLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6 max-w-3xl mx-auto">
        <LoadingSkeleton variant="card" count={4} className="grid-cols-4" />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 space-y-6 max-w-3xl mx-auto"
    >
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ClipboardCheck className="h-6 w-6" />
          Görev Yönetimi
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Günlük görevlerinizi takip edin ve tamamlayın
        </p>
      </div>

      {/* Date Navigation */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <motion.div whileTap={{ scale: 0.9 }}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handlePrevDay}
                  className="h-12 w-12"
                >
                  <ChevronLeft className="h-6 w-6" />
                </Button>
              </motion.div>

              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleToday}
                className="flex flex-col items-center gap-0.5"
              >
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="font-bold text-base">
                    {formatDate(currentDate)}
                  </span>
                </div>
                {isToday && (
                  <Badge
                    variant="default"
                    className="text-[10px] px-2 py-0"
                  >
                    Bugün
                  </Badge>
                )}
                {!isToday && (
                  <span className="text-xs text-primary cursor-pointer">
                    Bugüne dön
                  </span>
                )}
              </motion.button>

              <motion.div whileTap={{ scale: 0.9 }}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleNextDay}
                  className="h-12 w-12"
                >
                  <ChevronRight className="h-6 w-6" />
                </Button>
              </motion.div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Summary Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3"
      >
        {[
          {
            label: "Toplam",
            value: stats.total,
            icon: ClipboardCheck,
            color: "text-slate-600 dark:text-slate-400",
            bg: "bg-slate-100 dark:bg-slate-900/30",
            border: "border-slate-200 dark:border-slate-800",
          },
          {
            label: "Bekleyen",
            value: stats.pending,
            icon: Clock,
            color: "text-blue-600 dark:text-blue-400",
            bg: "bg-blue-100 dark:bg-blue-900/30",
            border: "border-blue-200 dark:border-blue-800",
          },
          {
            label: "Devam",
            value: stats.inProgress,
            icon: Loader2,
            color: "text-yellow-600 dark:text-yellow-400",
            bg: "bg-yellow-100 dark:bg-yellow-900/30",
            border: "border-yellow-200 dark:border-yellow-800",
          },
          {
            label: "Tamam",
            value: stats.completed,
            icon: CheckCircle,
            color: "text-green-600 dark:text-green-400",
            bg: "bg-green-100 dark:bg-green-900/30",
            border: "border-green-200 dark:border-green-800",
          },
        ].map((stat, index) => {
          const StatIcon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + index * 0.05 }}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              <Card
                className={cn(
                  "border",
                  stat.border,
                  "hover:shadow-md transition-shadow"
                )}
              >
                <CardContent className="p-3 sm:p-4 flex flex-col items-center text-center">
                  <div
                    className={cn(
                      "rounded-lg p-2 mb-1.5",
                      stat.bg
                    )}
                  >
                    <StatIcon className={cn("h-4 w-4 sm:h-5 sm:w-5", stat.color)} />
                  </div>
                  <AnimatedCount
                    value={stat.value}
                    className={stat.color}
                  />
                  <span className="text-[10px] sm:text-xs text-muted-foreground mt-0.5">
                    {stat.label}
                  </span>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Progress Bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <div className="flex items-center justify-between text-sm mb-1.5">
          <span className="text-muted-foreground">İlerleme</span>
          <span className="font-semibold">
            {stats.total > 0
              ? Math.round((stats.completed / stats.total) * 100)
              : 0}
            %
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
          <motion.div
            className="bg-green-500 h-3 rounded-full"
            initial={{ width: 0 }}
            animate={{
              width: `${
                stats.total > 0
                  ? (stats.completed / stats.total) * 100
                  : 0
              }%`,
            }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.4 }}
          />
        </div>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35 }}
      >
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-3"
        >
          <ListFilter className="h-4 w-4" />
          Filtreler
          {(filterStatus !== "ALL" || filterType !== "ALL") && (
            <Badge variant="default" className="text-[10px] px-1.5 py-0 ml-1">
              Aktif
            </Badge>
          )}
        </motion.button>

        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden"
            >
              <Card className="mb-4">
                <CardContent className="p-4 space-y-4">
                  {/* Status Filter */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Durum
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {statusFilterOptions.map((option) => (
                        <motion.button
                          key={option.value}
                          whileTap={{ scale: 0.95 }}
                          onClick={() =>
                            setFilterStatus(option.value)
                          }
                          className={cn(
                            "px-3 py-2 rounded-lg text-sm font-medium border transition-all",
                            filterStatus === option.value
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-muted/50 border-muted text-muted-foreground hover:bg-muted"
                          )}
                        >
                          {option.label}
                        </motion.button>
                      ))}
                    </div>
                  </div>

                  {/* Type Filter */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Görev Türü
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {typeFilterOptions.map((option) => {
                        const TypeFilterIcon =
                          option.value !== "ALL"
                            ? TASK_TYPE_ICONS[
                                option.value as TaskType
                              ]
                            : CircleDot;
                        return (
                          <motion.button
                            key={option.value}
                            whileTap={{ scale: 0.95 }}
                            onClick={() =>
                              setFilterType(option.value)
                            }
                            className={cn(
                              "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border transition-all",
                              filterType === option.value
                                ? "bg-primary text-primary-foreground border-primary"
                                : "bg-muted/50 border-muted text-muted-foreground hover:bg-muted"
                            )}
                          >
                            <TypeFilterIcon className="h-3.5 w-3.5" />
                            {option.label}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Clear filters */}
                  {(filterStatus !== "ALL" || filterType !== "ALL") && (
                    <motion.div whileTap={{ scale: 0.97 }}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setFilterStatus("ALL");
                          setFilterType("ALL");
                        }}
                        className="w-full"
                      >
                        Filtreleri Temizle
                      </Button>
                    </motion.div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Active Task Timeline */}
      {activeTasks.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
            Aktif Görevler ({activeTasks.length})
          </h2>

          {/* Timeline */}
          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-[27px] top-4 bottom-4 w-0.5 bg-muted hidden sm:block" />

            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-3"
            >
              <AnimatePresence mode="popLayout">
                {activeTasks.map((task) => {
                  const riderName = task.appointmentId
                    ? userMap[task.appointmentId] || undefined
                    : undefined;

                  return (
                    <motion.div
                      key={task.id}
                      variants={itemVariants}
                      layout
                    >
                      <TaskCard
                        task={task}
                        horseName={
                          horseMap[task.horseId] || "Bilinmeyen At"
                        }
                        riderName={riderName}
                        onStatusChange={handleStatusChange}
                        onChecklistToggle={handleChecklistToggle}
                        onNotesChange={handleNotesChange}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          </div>
        </motion.div>
      )}

      {/* Empty State */}
      {filteredTasks.length === 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center py-12"
        >
          <ClipboardCheck className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-lg font-semibold">Görev bulunamadı</p>
          <p className="text-sm text-muted-foreground mt-1">
            {filterStatus !== "ALL" || filterType !== "ALL"
              ? "Filtre kriterlerine uygun görev yok. Filtreleri değiştirmeyi deneyin."
              : "Bu tarihte henüz görev bulunmuyor."}
          </p>
        </motion.div>
      )}

      {/* Completed / Skipped Tasks */}
      {completedTasks.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
            Tamamlanan / Atlanan ({completedTasks.length})
          </h2>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            <AnimatePresence mode="popLayout">
              {completedTasks.map((task) => {
                const riderName = task.appointmentId
                  ? userMap[task.appointmentId] || undefined
                  : undefined;

                return (
                  <motion.div
                    key={task.id}
                    variants={itemVariants}
                    layout
                  >
                    <TaskCard
                      task={task}
                      horseName={
                        horseMap[task.horseId] || "Bilinmeyen At"
                      }
                      riderName={riderName}
                      onStatusChange={handleStatusChange}
                      onChecklistToggle={handleChecklistToggle}
                      onNotesChange={handleNotesChange}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}

      {/* Paddock & Stall Section */}
      {paddocks.length > 0 && <PaddockGrid paddocks={paddocks} onPaddockUpdate={handlePaddockUpdate} />}
    </motion.div>
  );
}
