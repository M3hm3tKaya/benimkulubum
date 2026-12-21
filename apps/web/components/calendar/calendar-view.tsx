"use client";

import { useState, useMemo, useCallback } from "react";
import { toSafeDate as toSafeDateUtil } from "@/lib/date-utils";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Clock,
  CircleCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Appointment, Arena, AppointmentType, AppointmentStatus } from "@benimkulubum/shared";
import { APPOINTMENT_TYPE_LABELS, APPOINTMENT_STATUS_LABELS, getAppointmentDisplayLabel } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

type ViewMode = "day" | "week" | "month";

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

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 - 21:00

const TYPE_COLORS: Record<AppointmentType, string> = {
  LESSON: "bg-blue-500",
  OWNER_RIDE: "bg-green-500",
  FREE_RIDE: "bg-purple-500",
  TRAINING: "bg-orange-500",
  COMPETITION_PREP: "bg-red-500",
  TRAIL_RIDE: "bg-teal-500",
  GROUP_RIDE: "bg-indigo-500",
};

const TYPE_COLORS_LIGHT: Record<AppointmentType, string> = {
  LESSON: "bg-blue-100 text-blue-800 border-blue-300",
  OWNER_RIDE: "bg-green-100 text-green-800 border-green-300",
  FREE_RIDE: "bg-purple-100 text-purple-800 border-purple-300",
  TRAINING: "bg-orange-100 text-orange-800 border-orange-300",
  COMPETITION_PREP: "bg-red-100 text-red-800 border-red-300",
  TRAIL_RIDE: "bg-teal-100 text-teal-800 border-teal-300",
  GROUP_RIDE: "bg-indigo-100 text-indigo-800 border-indigo-300",
};

const STATUS_LABELS: Record<string, { label: string; color: string; dotColor: string }> = {
  PENDING: { label: "Beklemede", color: "text-yellow-400", dotColor: "bg-yellow-400" },
  CONFIRMED: { label: "Onaylandi", color: "text-emerald-400", dotColor: "bg-emerald-400" },
  COMPLETED: { label: "Tamamlandi", color: "text-gray-400", dotColor: "bg-gray-400" },
  CANCELLED: { label: "Iptal", color: "text-red-400", dotColor: "bg-red-400" },
};

function StatusIcon({ status, className }: { status: string; className?: string }) {
  if (status === "PENDING") return <Clock className={cn("h-3 w-3", className)} />;
  if (status === "CONFIRMED") return <CircleCheck className={cn("h-3 w-3", className)} />;
  if (status === "COMPLETED") return <CheckCircle2 className={cn("h-3 w-3", className)} />;
  return null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const toSafeDate = toSafeDateUtil;

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function isToday(d: Date): boolean {
  return isSameDay(d, new Date());
}

function safeTimeStr(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "seconds" in t) {
    const d = new Date((t as any).seconds * 1000);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  return "00:00";
}

function timeToMinutes(t: unknown): number {
  const str = safeTimeStr(t);
  const [h, m] = str.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/**
 * Compute overlap layout columns for a list of appointments.
 * Returns a map from appointment id to { col, totalCols }.
 */
function computeOverlapLayout(
  apts: { id: string; startTime: unknown; endTime: unknown }[]
): Map<string, { col: number; totalCols: number }> {
  const result = new Map<string, { col: number; totalCols: number }>();
  if (apts.length === 0) return result;

  // Sort by start time, then by longer duration first
  const sorted = [...apts].sort((a, b) => {
    const startDiff = timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    if (startDiff !== 0) return startDiff;
    return timeToMinutes(b.endTime) - timeToMinutes(a.endTime);
  });

  // Greedy column assignment
  const columns: { id: string; endMin: number }[][] = [];
  for (const apt of sorted) {
    const startMin = timeToMinutes(apt.startTime);
    const endMin = timeToMinutes(apt.endTime);
    let placed = false;
    for (let c = 0; c < columns.length; c++) {
      const lastInCol = columns[c][columns[c].length - 1];
      if (lastInCol.endMin <= startMin) {
        columns[c].push({ id: apt.id, endMin });
        result.set(apt.id, { col: c, totalCols: 0 }); // totalCols set later
        placed = true;
        break;
      }
    }
    if (!placed) {
      columns.push([{ id: apt.id, endMin }]);
      result.set(apt.id, { col: columns.length - 1, totalCols: 0 });
    }
  }

  // Find overlap groups and set totalCols per group
  const totalCols = columns.length;
  for (const [id, layout] of result) {
    layout.totalCols = totalCols;
  }

  return result;
}

/** Get Monday of the week containing `date` (ISO weeks, Monday-first). */
function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number): number {
  const d = new Date(year, month, 1).getDay(); // 0=Sun
  return d === 0 ? 6 : d - 1; // convert to Mon=0
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type AppointmentWithNames = Appointment & {
  arenaName?: string;
  horseName?: string;
  riderName?: string;
  trainerName?: string;
};

interface CalendarViewProps {
  appointments: AppointmentWithNames[];
  onDateSelect?: (date: Date) => void;
  onAppointmentClick?: (apt: AppointmentWithNames) => void;
  arenas?: Arena[];
  selectedArenaId?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CalendarView({
  appointments,
  onDateSelect,
  onAppointmentClick,
  arenas,
  selectedArenaId,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("week");
  const [currentDate, setCurrentDate] = useState(new Date());
  const [direction, setDirection] = useState(0);

  // Filter by arena if selected
  const filteredAppointments = useMemo(() => {
    if (!selectedArenaId || selectedArenaId === "all") return appointments;
    return appointments.filter((a) => a.arenaId === selectedArenaId);
  }, [appointments, selectedArenaId]);

  // Navigation
  const navigate = useCallback(
    (dir: -1 | 1) => {
      setDirection(dir);
      setCurrentDate((prev) => {
        const d = new Date(prev);
        if (viewMode === "day") d.setDate(d.getDate() + dir);
        else if (viewMode === "week") d.setDate(d.getDate() + 7 * dir);
        else d.setMonth(d.getMonth() + dir);
        return d;
      });
    },
    [viewMode]
  );

  const goToToday = useCallback(() => {
    setDirection(0);
    setCurrentDate(new Date());
  }, []);

  const switchToDay = useCallback(
    (date: Date) => {
      setDirection(0);
      setCurrentDate(date);
      setViewMode("day");
      onDateSelect?.(date);
    },
    [onDateSelect]
  );

  // Header label
  const headerLabel = useMemo(() => {
    if (viewMode === "day") {
      const day = currentDate.getDate();
      const monthName = TURKISH_MONTHS[currentDate.getMonth()];
      const year = currentDate.getFullYear();
      const dayIdx = currentDate.getDay();
      const dayName = TURKISH_DAYS_SHORT[dayIdx === 0 ? 6 : dayIdx - 1];
      return `${dayName}, ${day} ${monthName} ${year}`;
    }
    if (viewMode === "week") {
      const monday = getMonday(currentDate);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const mMonth = TURKISH_MONTHS[monday.getMonth()];
      const sMonth = TURKISH_MONTHS[sunday.getMonth()];
      if (monday.getMonth() === sunday.getMonth()) {
        return `${monday.getDate()} - ${sunday.getDate()} ${mMonth} ${monday.getFullYear()}`;
      }
      return `${monday.getDate()} ${mMonth} - ${sunday.getDate()} ${sMonth} ${sunday.getFullYear()}`;
    }
    return `${TURKISH_MONTHS[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  }, [viewMode, currentDate]);

  // Animation variants
  const slideVariants = {
    enter: (d: number) => ({ x: d > 0 ? 60 : -60, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: d > 0 ? -60 : 60, opacity: 0 }),
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Navigation */}
        <div className="flex items-center gap-2">
          <motion.div whileTap={{ scale: 0.92 }}>
            <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.92 }}>
            <Button variant="outline" size="sm" onClick={goToToday}>
              Bugun
            </Button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.92 }}>
            <Button variant="outline" size="icon" onClick={() => navigate(1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </motion.div>
          <motion.span
            key={headerLabel}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="ml-2 text-lg font-semibold"
          >
            {headerLabel}
          </motion.span>
        </div>

        {/* View mode toggle */}
        <div className="flex items-center gap-1 rounded-md border p-1">
          {(
            [
              { mode: "day" as ViewMode, icon: Calendar, label: "Gun" },
              { mode: "week" as ViewMode, icon: CalendarDays, label: "Hafta" },
              { mode: "month" as ViewMode, icon: CalendarRange, label: "Ay" },
            ] as const
          ).map(({ mode, icon: Icon, label }) => (
            <motion.div key={mode} whileTap={{ scale: 0.92 }}>
              <Button
                variant={viewMode === mode ? "default" : "ghost"}
                size="sm"
                className="gap-1.5 min-h-[44px] sm:min-h-0"
                onClick={() => setViewMode(mode)}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Button>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        {(Object.keys(TYPE_COLORS) as AppointmentType[]).map((type) => (
          <div key={type} className="flex items-center gap-1.5">
            <span
              className={cn("inline-block h-2.5 w-2.5 rounded-full", TYPE_COLORS[type])}
            />
            <span>{APPOINTMENT_TYPE_LABELS[type]}</span>
          </div>
        ))}
        <span className="mx-1 text-muted-foreground/30">|</span>
        {(["PENDING", "CONFIRMED", "COMPLETED"] as const).map((status) => (
          <div key={status} className="flex items-center gap-1">
            <span className={cn("inline-block h-2 w-2 rounded-full", STATUS_LABELS[status].dotColor)} />
            <span>{STATUS_LABELS[status].label}</span>
          </div>
        ))}
      </div>

      {/* Calendar Body */}
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={`${viewMode}-${currentDate.toISOString()}`}
          custom={direction}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          {viewMode === "month" && (
            <MonthView
              currentDate={currentDate}
              appointments={filteredAppointments}
              onDayClick={switchToDay}
              onAppointmentClick={onAppointmentClick}
            />
          )}
          {viewMode === "week" && (
            <WeekView
              currentDate={currentDate}
              appointments={filteredAppointments}
              onDayClick={switchToDay}
              onAppointmentClick={onAppointmentClick}
            />
          )}
          {viewMode === "day" && (
            <DayView
              currentDate={currentDate}
              appointments={filteredAppointments}
              onAppointmentClick={onAppointmentClick}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ===========================================================================
// Month View
// ===========================================================================

function MonthView({
  currentDate,
  appointments,
  onDayClick,
  onAppointmentClick,
}: {
  currentDate: Date;
  appointments: AppointmentWithNames[];
  onDayClick: (d: Date) => void;
  onAppointmentClick?: (apt: AppointmentWithNames) => void;
}) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  // Build grid: preceding blanks + days
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  // Pad to complete the last row
  while (cells.length % 7 !== 0) cells.push(null);

  const aptsByDay = useMemo(() => {
    const map = new Map<number, AppointmentWithNames[]>();
    appointments.forEach((apt) => {
      const d = toSafeDate(apt.date);
      if (d.getFullYear() === year && d.getMonth() === month) {
        const day = d.getDate();
        if (!map.has(day)) map.set(day, []);
        map.get(day)!.push(apt);
      }
    });
    return map;
  }, [appointments, year, month]);

  return (
    <div className="rounded-lg border bg-card">
      {/* Header */}
      <div className="grid grid-cols-7 border-b">
        {TURKISH_DAYS_SHORT.map((day) => (
          <div
            key={day}
            className="px-2 py-2.5 text-center text-xs font-medium text-muted-foreground"
          >
            {day}
          </div>
        ))}
      </div>
      {/* Body */}
      <div className="grid grid-cols-7">
        {cells.map((day, idx) => {
          const dateObj = day ? new Date(year, month, day) : null;
          const today = dateObj ? isToday(dateObj) : false;
          const dayApts = day ? aptsByDay.get(day) ?? [] : [];

          return (
            <motion.div
              key={idx}
              whileHover={day ? { backgroundColor: "hsl(var(--accent))" } : undefined}
              onClick={() => dateObj && onDayClick(dateObj)}
              className={cn(
                "min-h-[60px] sm:min-h-[100px] cursor-pointer border-b border-r p-1.5 transition-colors",
                !day && "bg-muted/30 cursor-default",
                today && "bg-primary/5"
              )}
            >
              {day && (
                <>
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium",
                        today && "bg-primary text-primary-foreground"
                      )}
                    >
                      {day}
                    </span>
                    {dayApts.length > 3 && (
                      <span className="text-[10px] text-muted-foreground">
                        +{dayApts.length - 2} daha
                      </span>
                    )}
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {dayApts.slice(0, 2).map((apt) => (
                      <TooltipProvider key={apt.id} delayDuration={200}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <motion.div
                              whileHover={{ scale: 1.03 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                onAppointmentClick?.(apt);
                              }}
                              className={cn(
                                "flex items-center gap-0.5 truncate rounded px-1 py-0.5 text-[10px] font-medium text-white cursor-pointer w-full",
                                TYPE_COLORS[apt.type],
                                apt.status === "PENDING" &&
                                  "border border-dashed border-white/50 opacity-80",
                                apt.status === "COMPLETED" && "opacity-50",
                                apt.status === "CANCELLED" && "line-through opacity-40"
                              )}
                            >
                              <StatusIcon status={apt.status} className="shrink-0 h-2.5 w-2.5" />
                              <span className="truncate">{safeTimeStr(apt.startTime)} {apt.riderName ?? "Binici"}</span>
                            </motion.div>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="text-xs">
                            <p className="font-medium">
                              {getAppointmentDisplayLabel(apt.type, apt.subType)}
                            </p>
                            <p>
                              {safeTimeStr(apt.startTime)} - {safeTimeStr(apt.endTime)}
                            </p>
                            <p>{apt.horseName ?? "At"}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ))}
                    {dayApts.length > 2 && (
                      <div className="flex gap-0.5 pl-1 pt-0.5">
                        {dayApts.slice(2, 5).map((apt) => (
                          <span
                            key={apt.id}
                            className={cn(
                              "inline-block h-1.5 w-1.5 rounded-full",
                              TYPE_COLORS[apt.type]
                            )}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

// ===========================================================================
// Week View
// ===========================================================================

function WeekView({
  currentDate,
  appointments,
  onDayClick,
  onAppointmentClick,
}: {
  currentDate: Date;
  appointments: AppointmentWithNames[];
  onDayClick: (d: Date) => void;
  onAppointmentClick?: (apt: AppointmentWithNames) => void;
}) {
  const monday = getMonday(currentDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  // Current time indicator
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine = currentMinutes >= 420 && currentMinutes <= 1260; // 7:00-21:00

  return (
    <div className="rounded-lg border bg-card overflow-x-auto">
      {/* Day headers */}
      <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b sticky top-0 bg-card z-10 min-w-[600px]">
        <div className="border-r p-2" />
        {weekDays.map((d, i) => {
          const today = isToday(d);
          return (
            <motion.div
              key={i}
              whileHover={{ backgroundColor: "hsl(var(--accent))" }}
              onClick={() => onDayClick(d)}
              className={cn(
                "cursor-pointer border-r p-2 text-center",
                today && "bg-primary/5"
              )}
            >
              <div className="text-xs text-muted-foreground">
                {TURKISH_DAYS_SHORT[i]}
              </div>
              <div
                className={cn(
                  "mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full text-sm font-medium",
                  today && "bg-primary text-primary-foreground"
                )}
              >
                {d.getDate()}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Time grid */}
      <div className="relative grid grid-cols-[60px_repeat(7,1fr)] min-w-[600px]">
        {/* Time labels */}
        <div className="border-r">
          {HOURS.map((h) => (
            <div
              key={h}
              className="flex h-16 items-start justify-end border-b pr-2 pt-0.5 text-[10px] text-muted-foreground"
            >
              {String(h).padStart(2, "0")}:00
            </div>
          ))}
        </div>

        {/* Day columns */}
        {weekDays.map((d, dayIdx) => {
          const dayApts = appointments.filter((apt) =>
            isSameDay(toSafeDate(apt.date), d) && apt.status !== "CANCELLED"
          );
          const today = isToday(d);

          return (
            <div key={dayIdx} className="relative border-r">
              {/* Hour grid lines */}
              {HOURS.map((h) => (
                <div key={h} className="h-16 border-b" />
              ))}

              {/* Current time indicator */}
              {today && showNowLine && (
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  className="absolute left-0 right-0 z-20 origin-left"
                  style={{
                    top: `${((currentMinutes - 420) / (14 * 60)) * 100}%`,
                  }}
                >
                  <div className="flex items-center">
                    <div className="h-2 w-2 rounded-full bg-red-500" />
                    <div className="h-[2px] flex-1 bg-red-500" />
                  </div>
                </motion.div>
              )}

              {/* Appointments */}
              {(() => {
                const layout = computeOverlapLayout(dayApts);
                return dayApts.map((apt) => {
                  const startMin = timeToMinutes(apt.startTime);
                  const endMin = timeToMinutes(apt.endTime);
                  const topPx = ((startMin - 420) / 60) * 64; // 64px per hour
                  const heightPx = ((endMin - startMin) / 60) * 64;
                  const { col, totalCols } = layout.get(apt.id) ?? { col: 0, totalCols: 1 };
                  const widthPct = 100 / totalCols;
                  const leftPct = col * widthPct;

                  return (
                    <motion.div
                      key={apt.id}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      whileHover={{ scale: 1.03, zIndex: 30 }}
                      onClick={() => onAppointmentClick?.(apt)}
                      className={cn(
                        "absolute z-10 cursor-pointer overflow-hidden rounded px-1 py-0.5 text-[10px] text-white shadow-sm",
                        TYPE_COLORS[apt.type],
                        apt.status === "PENDING" &&
                          "border border-dashed border-white/50 opacity-80",
                        apt.status === "COMPLETED" && "opacity-50"
                      )}
                      style={{
                        top: `${topPx}px`,
                        height: `${Math.max(heightPx, 20)}px`,
                        left: `calc(${leftPct}% + 1px)`,
                        width: `calc(${widthPct}% - 2px)`,
                      }}
                    >
                      <div className="flex items-center gap-0.5 truncate font-medium">
                        <StatusIcon status={apt.status} className="shrink-0" />
                        <span className="truncate">{safeTimeStr(apt.startTime)}</span>
                      </div>
                      {heightPx > 30 && (
                        <div className="truncate">{apt.riderName ?? "Binici"}</div>
                      )}
                      {heightPx > 46 && (
                        <div className="truncate opacity-80">
                          {apt.horseName ?? "At"}
                        </div>
                      )}
                    </motion.div>
                  );
                });
              })()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===========================================================================
// Day View
// ===========================================================================

function DayView({
  currentDate,
  appointments,
  onAppointmentClick,
}: {
  currentDate: Date;
  appointments: AppointmentWithNames[];
  onAppointmentClick?: (apt: AppointmentWithNames) => void;
}) {
  const dayApts = appointments.filter(
    (apt) =>
      isSameDay(toSafeDate(apt.date), currentDate) && apt.status !== "CANCELLED"
  );

  const now = new Date();
  const today = isToday(currentDate);
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine =
    today && currentMinutes >= 420 && currentMinutes <= 1260;

  return (
    <div className="rounded-lg border bg-card">
      {/* Time grid */}
      <div className="relative grid grid-cols-[80px_1fr]">
        {/* Time labels */}
        <div className="border-r">
          {HOURS.map((h) => (
            <div
              key={h}
              className="flex h-20 items-start justify-end border-b pr-3 pt-1 text-xs text-muted-foreground"
            >
              {String(h).padStart(2, "0")}:00
            </div>
          ))}
        </div>

        {/* Appointments area */}
        <div className="relative">
          {/* Hour rows */}
          {HOURS.map((h) => (
            <div key={h} className="h-20 border-b" />
          ))}

          {/* Current time indicator */}
          {showNowLine && (
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              className="absolute left-0 right-0 z-20 origin-left"
              style={{
                top: `${((currentMinutes - 420) / (14 * 60)) * 100}%`,
              }}
            >
              <div className="flex items-center">
                <div className="h-2.5 w-2.5 rounded-full bg-red-500" />
                <div className="h-[2px] flex-1 bg-red-500" />
              </div>
            </motion.div>
          )}

          {/* Appointments */}
          {(() => {
            const layout = computeOverlapLayout(dayApts);
            return dayApts.map((apt) => {
              const startMin = timeToMinutes(apt.startTime);
              const endMin = timeToMinutes(apt.endTime);
              const topPx = ((startMin - 420) / 60) * 80; // 80px per hour
              const heightPx = ((endMin - startMin) / 60) * 80;
              const { col, totalCols } = layout.get(apt.id) ?? { col: 0, totalCols: 1 };
              const widthPct = 100 / totalCols;
              const leftPct = col * widthPct;

              return (
                <motion.div
                  key={apt.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileHover={{ scale: 1.01, zIndex: 30 }}
                  onClick={() => onAppointmentClick?.(apt)}
                  className={cn(
                    "absolute z-10 cursor-pointer overflow-hidden rounded-md p-2 text-white shadow-md",
                    TYPE_COLORS[apt.type],
                    apt.status === "PENDING" &&
                      "border-2 border-dashed border-white/50 opacity-80",
                    apt.status === "COMPLETED" && "opacity-50"
                  )}
                  style={{
                    top: `${topPx}px`,
                    height: `${Math.max(heightPx, 32)}px`,
                    left: `calc(${leftPct}% + 4px)`,
                    width: `calc(${widthPct}% - 8px)`,
                  }}
                >
                  <div className="flex items-center justify-between flex-wrap gap-1">
                    <span className="flex items-center gap-1.5 text-xs font-bold">
                      <StatusIcon status={apt.status} className="h-3.5 w-3.5" />
                      {safeTimeStr(apt.startTime)} - {safeTimeStr(apt.endTime)}
                    </span>
                    <div className="flex items-center gap-1">
                      <Badge
                        variant="outline"
                        className={cn(
                          "text-[10px] text-white",
                          apt.status === "PENDING" && "border-yellow-300/60 bg-yellow-500/30",
                          apt.status === "CONFIRMED" && "border-emerald-300/60 bg-emerald-500/30",
                          apt.status === "COMPLETED" && "border-gray-300/60 bg-gray-500/30",
                          !["PENDING", "CONFIRMED", "COMPLETED"].includes(apt.status) && "border-white/40 bg-white/20"
                        )}
                      >
                        {STATUS_LABELS[apt.status]?.label ?? apt.status}
                      </Badge>
                      <Badge
                        variant="outline"
                        className="border-white/40 bg-white/20 text-[10px] text-white"
                      >
                        {getAppointmentDisplayLabel(apt.type, apt.subType)}
                      </Badge>
                    </div>
                  </div>
                  {heightPx > 40 && (
                    <div className="mt-1 space-y-0.5 text-xs">
                      <div className="font-medium">
                        {apt.riderName ?? "Binici"}
                      </div>
                      <div className="opacity-80">
                        {apt.horseName ?? "At"}
                        {apt.arenaName ? ` - ${apt.arenaName}` : ""}
                      </div>
                      {heightPx > 72 && apt.trainerName && (
                        <div className="opacity-70">
                          Antrenor: {apt.trainerName}
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            });
          })()}
        </div>
      </div>
    </div>
  );
}
