"use client";

import { useState, useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Footprints,
  RotateCw,
  X,
} from "lucide-react";
import type { HorseActivityType } from "@benimkulubum/shared";
import { HORSE_ACTIVITY_TYPE_LABELS } from "@benimkulubum/shared";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import {
  useHorses,
  useAppointments,
  useHorseActivityLogs,
  useClubMutation,
} from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { toSafeDate } from "@/lib/date-utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface HorseActivityBoardProps {
  canEdit: boolean;
}

type ActivityFilter = "all" | "out" | "not_out" | "lunged";

interface DayLog {
  id: string;
  activityType: HorseActivityType;
  durationMinutes?: number;
  notes?: string;
}

interface DayAppointment {
  id: string;
  startTime: string;
  endTime: string;
}

interface HorseDayStatus {
  horseId: string;
  horseName: string;
  avatarColor: string;
  appointments: DayAppointment[];
  logs: DayLog[];
  wentOut: boolean;
  lunged: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ACTIVITY_BADGE_STYLES: Record<HorseActivityType, string> = {
  RIDE: "bg-green-100 text-green-800 border-green-200",
  LUNGE: "bg-blue-100 text-blue-800 border-blue-200",
  TURNOUT: "bg-amber-100 text-amber-800 border-amber-200",
  WALKER: "bg-purple-100 text-purple-800 border-purple-200",
};

const QUICK_ADD_BUTTONS: { type: HorseActivityType; label: string }[] = [
  { type: "LUNGE", label: "Lonj" },
  { type: "TURNOUT", label: "Padok" },
  { type: "WALKER", label: "Yuruyus" },
  { type: "RIDE", label: "Binis" },
];

const FILTER_CHIPS: { value: ActivityFilter; label: string }[] = [
  { value: "all", label: "Tumu" },
  { value: "out", label: "Cikanlar" },
  { value: "not_out", label: "Cikmayanlar" },
  { value: "lunged", label: "Lonj Yapilanlar" },
];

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

const AVATAR_INITIALS = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HorseActivityBoard({ canEdit }: HorseActivityBoardProps) {
  const { userData } = useAuth();
  const { toast } = useToast();
  const { data: rawHorses, loading: horsesLoading } = useHorses();
  const { data: rawAppointments, loading: appointmentsLoading } =
    useAppointments();
  const { data: rawLogs, loading: logsLoading } = useHorseActivityLogs();
  const { addItem: addLog, removeItem: removeLog } =
    useClubMutation("horseActivityLogs");

  const dataLoading = horsesLoading || appointmentsLoading || logsLoading;

  const [dateKey, setDateKey] = useState<string>(() => toDateKey(new Date()));
  const [filter, setFilter] = useState<ActivityFilter>("all");

  // Quick add dialog state
  const [addTarget, setAddTarget] = useState<{
    horseId: string;
    horseName: string;
    activityType: HorseActivityType;
  } | null>(null);
  const [formDuration, setFormDuration] = useState<string>("");
  const [formNotes, setFormNotes] = useState<string>("");
  const [saving, setSaving] = useState(false);

  // Delete confirm state
  const [deleteTarget, setDeleteTarget] = useState<{
    logId: string;
    label: string;
  } | null>(null);

  // -------------------------------------------------------------------------
  // Derived data
  // -------------------------------------------------------------------------

  const horseStatuses: HorseDayStatus[] = useMemo(() => {
    const activeHorses = rawHorses
      .filter((h) => h.isActive !== false)
      .sort((a, b) =>
        ((a.name as string) || "").localeCompare((b.name as string) || "", "tr")
      );

    // Appointments of the selected day (not cancelled), grouped by horseId
    const apptsByHorse = new Map<string, DayAppointment[]>();
    rawAppointments.forEach((a) => {
      if ((a.status as string) === "CANCELLED") return;
      if (!a.horseId) return;
      if (toDateKey(toSafeDate(a.date)) !== dateKey) return;
      const horseId = a.horseId as string;
      const list = apptsByHorse.get(horseId) ?? [];
      list.push({
        id: a.id as string,
        startTime: (a.startTime as string) || "",
        endTime: (a.endTime as string) || "",
      });
      apptsByHorse.set(horseId, list);
    });
    apptsByHorse.forEach((list) =>
      list.sort((a, b) => a.startTime.localeCompare(b.startTime))
    );

    // Manual logs of the selected day, grouped by horseId
    const logsByHorse = new Map<string, DayLog[]>();
    rawLogs.forEach((l) => {
      if ((l.date as string) !== dateKey) return;
      if (!l.horseId) return;
      const horseId = l.horseId as string;
      const list = logsByHorse.get(horseId) ?? [];
      list.push({
        id: l.id as string,
        activityType: l.activityType as HorseActivityType,
        durationMinutes: l.durationMinutes as number | undefined,
        notes: l.notes as string | undefined,
      });
      logsByHorse.set(horseId, list);
    });

    return activeHorses.map((h, index) => {
      const horseId = h.id as string;
      const appointments = apptsByHorse.get(horseId) ?? [];
      const logs = logsByHorse.get(horseId) ?? [];
      return {
        horseId,
        horseName: (h.name as string) || "Bilinmeyen At",
        avatarColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
        appointments,
        logs,
        wentOut: appointments.length > 0 || logs.length > 0,
        lunged: logs.some((l) => l.activityType === "LUNGE"),
      };
    });
  }, [rawHorses, rawAppointments, rawLogs, dateKey]);

  const summary = useMemo(() => {
    const total = horseStatuses.length;
    const out = horseStatuses.filter((h) => h.wentOut).length;
    const lunged = horseStatuses.filter((h) => h.lunged).length;
    return { total, out, notOut: total - out, lunged };
  }, [horseStatuses]);

  const filteredHorses = useMemo(() => {
    switch (filter) {
      case "out":
        return horseStatuses.filter((h) => h.wentOut);
      case "not_out":
        return horseStatuses.filter((h) => !h.wentOut);
      case "lunged":
        return horseStatuses.filter((h) => h.lunged);
      default:
        return horseStatuses;
    }
  }, [horseStatuses, filter]);

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------

  const openAddDialog = useCallback(
    (horseId: string, horseName: string, activityType: HorseActivityType) => {
      setAddTarget({ horseId, horseName, activityType });
      setFormDuration("");
      setFormNotes("");
    },
    []
  );

  const handleAddLog = useCallback(async () => {
    if (!addTarget) return;
    setSaving(true);
    try {
      const duration = parseInt(formDuration, 10);
      await addLog({
        horseId: addTarget.horseId,
        horseName: addTarget.horseName,
        date: dateKey,
        activityType: addTarget.activityType,
        durationMinutes:
          !isNaN(duration) && duration > 0 ? duration : undefined,
        notes: formNotes.trim() || undefined,
        recordedBy: userData?.id ?? "",
        recordedByName: userData?.displayName ?? "",
      });
      toast({
        title: "Aktivite kaydedildi",
        description: `${addTarget.horseName} icin ${
          HORSE_ACTIVITY_TYPE_LABELS[addTarget.activityType]
        } kaydi eklendi.`,
      });
      setAddTarget(null);
    } catch (error) {
      console.error("Aktivite kaydi eklenemedi:", error);
      toast({
        title: "Hata",
        description: "Aktivite kaydi eklenirken bir sorun olustu.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  }, [addTarget, formDuration, formNotes, dateKey, userData, addLog, toast]);

  const handleDeleteLog = useCallback(async () => {
    if (!deleteTarget) return;
    try {
      await removeLog(deleteTarget.logId);
      toast({
        title: "Kayit silindi",
        description: `${deleteTarget.label} kaydi silindi.`,
      });
    } catch (error) {
      console.error("Aktivite kaydi silinemedi:", error);
      toast({
        title: "Hata",
        description: "Kayit silinirken bir sorun olustu.",
        variant: "destructive",
      });
    } finally {
      setDeleteTarget(null);
    }
  }, [deleteTarget, removeLog, toast]);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  if (dataLoading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="card" count={1} />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Date picker */}
      <div className="flex flex-wrap items-center gap-3">
        <Label htmlFor="activity-date" className="text-sm font-medium">
          Tarih
        </Label>
        <Input
          id="activity-date"
          type="date"
          value={dateKey}
          onChange={(e) => e.target.value && setDateKey(e.target.value)}
          className="w-auto"
        />
      </div>

      {/* Summary cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 lg:grid-cols-4 gap-3"
      >
        {[
          {
            label: "Toplam Aktif At",
            value: summary.total,
            icon: Footprints,
            color: "text-foreground",
          },
          {
            label: "Bugun Cikan",
            value: summary.out,
            icon: CheckCircle2,
            color: "text-green-600",
          },
          {
            label: "Cikmayan",
            value: summary.notOut,
            icon: AlertTriangle,
            color: "text-amber-600",
          },
          {
            label: "Lonj Yapilan",
            value: summary.lunged,
            icon: RotateCw,
            color: "text-blue-600",
          },
        ].map((stat) => (
          <motion.div key={stat.label} variants={itemVariants}>
            <Card>
              <CardContent className="p-4 flex items-center gap-3">
                <stat.icon className={cn("h-6 w-6 shrink-0", stat.color)} />
                <div>
                  <p className={cn("text-2xl font-bold", stat.color)}>
                    {stat.value}
                  </p>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {FILTER_CHIPS.map((chip) => (
          <button
            key={chip.value}
            onClick={() => setFilter(chip.value)}
            className={cn(
              "px-3 py-1.5 rounded-full text-sm font-medium border transition-colors",
              filter === chip.value
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-muted/40 text-muted-foreground border-transparent hover:bg-muted"
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Horse list */}
      {filteredHorses.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Footprints className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>
            {horseStatuses.length === 0
              ? "Aktif at kaydi bulunmamaktadir."
              : "Bu filtreye uyan at bulunamadi."}
          </p>
        </div>
      ) : (
        <motion.div
          key={`${dateKey}-${filter}`}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-2"
        >
          {filteredHorses.map((horse) => (
            <motion.div key={horse.horseId} variants={itemVariants}>
              <Card>
                <CardContent className="p-3 sm:p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    {/* Horse identity */}
                    <div className="flex items-center gap-3 min-w-0 sm:w-48 shrink-0">
                      <div
                        className={cn(
                          "w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0",
                          horse.avatarColor
                        )}
                      >
                        {AVATAR_INITIALS(horse.horseName)}
                      </div>
                      <span className="text-sm font-semibold truncate">
                        {horse.horseName}
                      </span>
                    </div>

                    {/* Day status badges */}
                    <div className="flex-1 flex flex-wrap items-center gap-1.5 min-w-0">
                      {horse.appointments.map((appt) => (
                        <Badge
                          key={appt.id}
                          variant="outline"
                          className={ACTIVITY_BADGE_STYLES.RIDE}
                        >
                          Binis (randevu)
                          {appt.startTime && (
                            <span className="ml-1 font-normal">
                              {appt.startTime}
                              {appt.endTime ? `-${appt.endTime}` : ""}
                            </span>
                          )}
                        </Badge>
                      ))}
                      {horse.logs.map((log) => (
                        <Badge
                          key={log.id}
                          variant="outline"
                          className={cn(
                            ACTIVITY_BADGE_STYLES[log.activityType] ??
                              "bg-gray-100 text-gray-800 border-gray-200",
                            "gap-1"
                          )}
                        >
                          {HORSE_ACTIVITY_TYPE_LABELS[log.activityType] ??
                            log.activityType}
                          {log.durationMinutes ? (
                            <span className="font-normal">
                              {log.durationMinutes} dk
                            </span>
                          ) : null}
                          {canEdit && (
                            <button
                              onClick={() =>
                                setDeleteTarget({
                                  logId: log.id,
                                  label: `${horse.horseName} - ${
                                    HORSE_ACTIVITY_TYPE_LABELS[
                                      log.activityType
                                    ] ?? log.activityType
                                  }`,
                                })
                              }
                              className="ml-0.5 rounded-full hover:bg-black/10 p-0.5"
                              aria-label="Kaydi sil"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </Badge>
                      ))}
                      {!horse.wentOut && (
                        <Badge
                          variant="outline"
                          className="bg-gray-100 text-gray-600 border-gray-200 gap-1"
                        >
                          <AlertTriangle className="h-3 w-3 text-amber-500" />
                          Bugun Cikmadi
                        </Badge>
                      )}
                    </div>

                    {/* Quick add buttons */}
                    {canEdit && (
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        {QUICK_ADD_BUTTONS.map((btn) => (
                          <Button
                            key={btn.type}
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() =>
                              openAddDialog(
                                horse.horseId,
                                horse.horseName,
                                btn.type
                              )
                            }
                          >
                            {btn.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Quick add dialog */}
      <Dialog
        open={!!addTarget}
        onOpenChange={(open) => {
          if (!open) setAddTarget(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {addTarget
                ? `${addTarget.horseName} - ${
                    HORSE_ACTIVITY_TYPE_LABELS[addTarget.activityType]
                  }`
                : "Aktivite Ekle"}
            </DialogTitle>
            <DialogDescription>
              {dateKey} tarihi icin aktivite kaydi ekleyin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="activity-duration">Sure (dk, opsiyonel)</Label>
              <Input
                id="activity-duration"
                type="number"
                min="0"
                step="5"
                value={formDuration}
                onChange={(e) => setFormDuration(e.target.value)}
                placeholder="Orn: 40"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="activity-notes">Not (opsiyonel)</Label>
              <Textarea
                id="activity-notes"
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                placeholder="Kisa bir not..."
                className="min-h-[70px]"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setAddTarget(null)}
              disabled={saving}
            >
              Iptal
            </Button>
            <Button onClick={handleAddLog} disabled={saving}>
              {saving ? "Kaydediliyor..." : "Kaydet"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Kaydi Sil"
        description={
          deleteTarget
            ? `${deleteTarget.label} kaydi silinecek. Emin misiniz?`
            : ""
        }
        onConfirm={handleDeleteLog}
        confirmText="Sil"
        variant="destructive"
      />
    </div>
  );
}
