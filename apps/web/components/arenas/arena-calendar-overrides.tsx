"use client";

import { useState, useMemo, useCallback } from "react";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
  Clock,
  Ban,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface OverrideEntry {
  id: string;
  arenaId: string;
  date: string; // "2026-04-15"
  isClosed: boolean;
  customHours?: { start: string; end: string };
  reason?: string;
}

interface ArenaCalendarOverridesProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  arena: { id: string; name: string };
  overrides: OverrideEntry[];
  onAddOverride: (data: Omit<OverrideEntry, "id">) => Promise<void>;
  onRemoveOverride: (overrideId: string) => Promise<void>;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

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

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function getMonthDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();

  // Monday = 0, Sunday = 6  (JS getDay: 0=Sun, 1=Mon ... 6=Sat)
  let startDow = firstDay.getDay() - 1;
  if (startDow < 0) startDow = 6;

  return { daysInMonth, startDow };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ArenaCalendarOverrides({
  open,
  onOpenChange,
  arena,
  overrides,
  onAddOverride,
  onRemoveOverride,
}: ArenaCalendarOverridesProps) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  // Form state for the selected day
  const [formMode, setFormMode] = useState<"closed" | "custom">("closed");
  const [customStart, setCustomStart] = useState("08:00");
  const [customEnd, setCustomEnd] = useState("18:00");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  // Build override lookup map
  const overrideMap = useMemo(() => {
    const map: Record<string, OverrideEntry> = {};
    for (const o of overrides) {
      if (o.arenaId === arena.id) {
        map[o.date] = o;
      }
    }
    return map;
  }, [overrides, arena.id]);

  const { daysInMonth, startDow } = useMemo(
    () => getMonthDays(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const selectedOverride = selectedDate ? overrideMap[selectedDate] ?? null : null;

  // Navigate months
  const goToPrev = useCallback(() => {
    setViewMonth((m) => {
      if (m === 0) {
        setViewYear((y) => y - 1);
        return 11;
      }
      return m - 1;
    });
    setSelectedDate(null);
  }, []);

  const goToNext = useCallback(() => {
    setViewMonth((m) => {
      if (m === 11) {
        setViewYear((y) => y + 1);
        return 0;
      }
      return m + 1;
    });
    setSelectedDate(null);
  }, []);

  // When a day is clicked, pre-fill form from existing override
  const handleDayClick = useCallback(
    (dateKey: string) => {
      setSelectedDate(dateKey);
      const existing = overrideMap[dateKey];
      if (existing) {
        setFormMode(existing.isClosed ? "closed" : "custom");
        setCustomStart(existing.customHours?.start ?? "08:00");
        setCustomEnd(existing.customHours?.end ?? "18:00");
        setReason(existing.reason ?? "");
      } else {
        setFormMode("closed");
        setCustomStart("08:00");
        setCustomEnd("18:00");
        setReason("");
      }
    },
    [overrideMap]
  );

  const handleSave = useCallback(async () => {
    if (!selectedDate) return;
    setSaving(true);
    try {
      const trimmedReason = reason.trim();
      await onAddOverride({
        arenaId: arena.id,
        date: selectedDate,
        isClosed: formMode === "closed",
        ...(formMode === "custom"
          ? { customHours: { start: customStart, end: customEnd } }
          : {}),
        ...(trimmedReason ? { reason: trimmedReason } : {}),
      });
      setSelectedDate(null);
    } finally {
      setSaving(false);
    }
  }, [selectedDate, arena.id, formMode, customStart, customEnd, reason, onAddOverride]);

  const handleRemove = useCallback(async () => {
    if (!selectedOverride) return;
    setSaving(true);
    try {
      await onRemoveOverride(selectedOverride.id);
      setSelectedDate(null);
    } finally {
      setSaving(false);
    }
  }, [selectedOverride, onRemoveOverride]);

  // Build calendar grid cells
  const calendarCells = useMemo(() => {
    const cells: Array<{ day: number; dateKey: string } | null> = [];
    // Leading empty cells
    for (let i = 0; i < startDow; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, dateKey: formatDateKey(viewYear, viewMonth, d) });
    }
    return cells;
  }, [daysInMonth, startDow, viewYear, viewMonth]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Manej Takvimi - {arena.name}
          </DialogTitle>
          <DialogDescription>
            Belirli tarihlerde manej programini degistirin veya kapatin.
          </DialogDescription>
        </DialogHeader>

        {/* Month navigation */}
        <div className="flex items-center justify-between mb-2">
          <Button variant="ghost" size="sm" onClick={goToPrev}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-semibold text-sm">
            {TURKISH_MONTHS[viewMonth]} {viewYear}
          </span>
          <Button variant="ghost" size="sm" onClick={goToNext}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Day-of-week headers */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {TURKISH_DAYS_SHORT.map((d) => (
            <div
              key={d}
              className="text-center text-xs font-medium text-muted-foreground py-1"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        <div className="grid grid-cols-7 gap-1 mb-4">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty-${idx}`} />;
            }
            const { day, dateKey } = cell;
            const override = overrideMap[dateKey];
            const isSelected = selectedDate === dateKey;

            const todayKey = formatDateKey(
              today.getFullYear(),
              today.getMonth(),
              today.getDate()
            );
            const isToday = dateKey === todayKey;

            let bgClass = "hover:bg-muted";
            if (override?.isClosed) {
              bgClass = "bg-red-100 text-red-800 hover:bg-red-200";
            } else if (override?.customHours) {
              bgClass = "bg-blue-100 text-blue-800 hover:bg-blue-200";
            }

            return (
              <button
                key={dateKey}
                type="button"
                onClick={() => handleDayClick(dateKey)}
                className={cn(
                  "relative h-9 w-full rounded-md text-sm font-medium transition-colors",
                  bgClass,
                  isSelected && "ring-2 ring-primary ring-offset-1",
                  isToday && !override && "border border-primary"
                )}
              >
                {day}
                {override && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-current" />
                )}
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground mb-3">
          <div className="flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded bg-red-100 border border-red-200" />
            Kapali
          </div>
          <div className="flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded bg-blue-100 border border-blue-200" />
            Ozel Saatler
          </div>
        </div>

        {/* Selected date form */}
        {selectedDate && (
          <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{selectedDate}</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => setSelectedDate(null)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>

            {selectedOverride && (
              <Badge
                variant="outline"
                className={cn(
                  "text-xs",
                  selectedOverride.isClosed
                    ? "bg-red-50 text-red-700 border-red-200"
                    : "bg-blue-50 text-blue-700 border-blue-200"
                )}
              >
                {selectedOverride.isClosed ? (
                  <>
                    <Ban className="h-3 w-3 mr-1" />
                    Kapali
                  </>
                ) : (
                  <>
                    <Clock className="h-3 w-3 mr-1" />
                    {selectedOverride.customHours?.start} -{" "}
                    {selectedOverride.customHours?.end}
                  </>
                )}
              </Badge>
            )}

            {/* Mode selection */}
            <div className="space-y-2">
              <Label className="text-xs font-medium">Durum</Label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFormMode("closed")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors",
                    formMode === "closed"
                      ? "bg-red-100 text-red-800 border-red-300"
                      : "bg-background border-border hover:bg-muted"
                  )}
                >
                  <Ban className="h-3 w-3" />
                  Kapali
                </button>
                <button
                  type="button"
                  onClick={() => setFormMode("custom")}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors",
                    formMode === "custom"
                      ? "bg-blue-100 text-blue-800 border-blue-300"
                      : "bg-background border-border hover:bg-muted"
                  )}
                >
                  <Clock className="h-3 w-3" />
                  Ozel Saatler
                </button>
              </div>
            </div>

            {/* Custom hours inputs */}
            {formMode === "custom" && (
              <div className="flex items-center gap-2">
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Baslangic</Label>
                  <Input
                    type="time"
                    className="h-8 text-xs"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                  />
                </div>
                <div className="flex-1 space-y-1">
                  <Label className="text-xs">Bitis</Label>
                  <Input
                    type="time"
                    className="h-8 text-xs"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Reason */}
            <div className="space-y-1">
              <Label className="text-xs">Sebep (istege bagli)</Label>
              <Input
                className="h-8 text-xs"
                placeholder="Ornek: Zemin bakimi"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-1">
              <Button
                size="sm"
                className="text-xs"
                onClick={handleSave}
                disabled={saving}
              >
                Kaydet
              </Button>
              {selectedOverride && (
                <Button
                  size="sm"
                  variant="destructive"
                  className="text-xs"
                  onClick={handleRemove}
                  disabled={saving}
                >
                  Kaldir
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
