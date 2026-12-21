"use client";

import { motion } from "framer-motion";
import { Pencil, Coffee, Clock, Dumbbell } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ActivityType =
  | "Duzluk"
  | "Engel"
  | "Dresaj"
  | "Lonj"
  | "Teorik"
  | "Serbest";

export interface DayPlan {
  active: boolean;
  activityType?: ActivityType;
  duration?: number;
  horse?: string;
  focusNotes?: string;
}

export interface WeeklyPlan {
  id: string;
  riderId: string;
  riderName: string;
  weekStart: string;
  days: {
    Pzt: DayPlan;
    Sal: DayPlan;
    Car: DayPlan;
    Per: DayPlan;
    Cum: DayPlan;
    Cmt: DayPlan;
    Paz: DayPlan;
  };
  completionPercent?: number;
}

export type DayKey = keyof WeeklyPlan["days"];

interface WeeklyPlanViewProps {
  plan: WeeklyPlan;
  onEdit?: () => void;
  className?: string;
  horseMap?: Record<string, string>;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ACTIVITY_COLORS: Record<ActivityType, string> = {
  Duzluk: "bg-blue-100 text-blue-800 border-blue-200",
  Engel: "bg-orange-100 text-orange-800 border-orange-200",
  Dresaj: "bg-purple-100 text-purple-800 border-purple-200",
  Lonj: "bg-green-100 text-green-800 border-green-200",
  Teorik: "bg-slate-100 text-slate-800 border-slate-200",
  Serbest: "bg-cyan-100 text-cyan-800 border-cyan-200",
};

const ACTIVITY_BG: Record<ActivityType, string> = {
  Duzluk: "border-blue-200 bg-blue-50/50",
  Engel: "border-orange-200 bg-orange-50/50",
  Dresaj: "border-purple-200 bg-purple-50/50",
  Lonj: "border-green-200 bg-green-50/50",
  Teorik: "border-slate-200 bg-slate-50/50",
  Serbest: "border-cyan-200 bg-cyan-50/50",
};

const DAY_LABELS: Record<DayKey, string> = {
  Pzt: "Pazartesi",
  Sal: "Sali",
  Car: "Carsamba",
  Per: "Persembe",
  Cum: "Cuma",
  Cmt: "Cumartesi",
  Paz: "Pazar",
};

const DAY_ORDER: DayKey[] = ["Pzt", "Sal", "Car", "Per", "Cum", "Cmt", "Paz"];

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const columnVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function WeeklyPlanView({ plan, onEdit, className, horseMap }: WeeklyPlanViewProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("space-y-4", className)}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            Hafta: {plan.weekStart}
          </p>
          {plan.completionPercent !== undefined && (
            <p className="text-xs text-muted-foreground mt-0.5">
              Tamamlanma: %{plan.completionPercent}
            </p>
          )}
        </div>
        {onEdit && (
          <Button variant="outline" size="sm" onClick={onEdit}>
            <Pencil className="h-4 w-4 mr-1" />
            Duzenle
          </Button>
        )}
      </div>

      {/* Day Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3"
      >
        {DAY_ORDER.map((dayKey) => {
          const day = plan.days[dayKey];
          const isRest = !day.active;

          return (
            <motion.div key={dayKey} variants={columnVariants}>
              <Card
                className={cn(
                  "h-full transition-shadow hover:shadow-md",
                  isRest
                    ? "border-dashed border-muted-foreground/30"
                    : day.activityType
                    ? ACTIVITY_BG[day.activityType]
                    : ""
                )}
              >
                <CardContent className="p-3">
                  {/* Day Header */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wide">
                      {dayKey}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {DAY_LABELS[dayKey]}
                    </span>
                  </div>

                  {isRest ? (
                    <div className="flex flex-col items-center justify-center py-4 text-muted-foreground">
                      <Coffee className="h-5 w-5 mb-1 opacity-50" />
                      <span className="text-xs">Dinlenme</span>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {/* Activity Badge */}
                      {day.activityType && (
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-medium w-full justify-center",
                            ACTIVITY_COLORS[day.activityType]
                          )}
                        >
                          {day.activityType}
                        </Badge>
                      )}

                      {/* Duration */}
                      {day.duration && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {day.duration} dk
                        </div>
                      )}

                      {/* Horse */}
                      {day.horse && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Dumbbell className="h-3 w-3" />
                          {horseMap?.[day.horse] || day.horse}
                        </div>
                      )}

                      {/* Focus Notes */}
                      {day.focusNotes && (
                        <p className="text-[10px] text-muted-foreground leading-tight mt-1 border-t pt-1">
                          {day.focusNotes}
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
