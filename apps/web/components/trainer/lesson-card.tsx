"use client";

import { motion } from "framer-motion";
import {
  MapPin,
  Play,
  Square,
  Eye,
  ClipboardList,
  Clock,
  UserX,
  XCircle,
  Timer,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type LessonStatus =
  | "PENDING"
  | "CONFIRMED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "NO_SHOW"
  | "CANCELLED";

export interface LessonData {
  id: string;
  startTime: string;
  endTime: string;
  duration: number; // minutes
  riderName: string;
  riderLevel: string;
  horseName: string;
  arenaName: string;
  status: LessonStatus;
  hasEvaluation: boolean;
  cancelReason?: string;
  cancelledBy?: string;
  riderId?: string;
}

export interface EvaluationSummary {
  performance: number;
  notes: string;
  levelUpRecommend: boolean;
}

interface LessonCardProps {
  lesson: LessonData;
  onStart: (lessonId: string) => void;
  onFinish: (lessonId: string) => void;
  onViewEvaluation: (lessonId: string) => void;
  evaluation?: EvaluationSummary;
  index?: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const LEVEL_COLORS: Record<string, string> = {
  Baslangic: "bg-green-100 text-green-800 border-green-200",
  Orta: "bg-blue-100 text-blue-800 border-blue-200",
  Ileri: "bg-purple-100 text-purple-800 border-purple-200",
};

const STATUS_CONFIG: Record<
  LessonStatus,
  { label: string; color: string; bgColor: string }
> = {
  PENDING: {
    label: "Beklemede",
    color: "text-yellow-800",
    bgColor: "bg-yellow-100 border-yellow-200",
  },
  CONFIRMED: {
    label: "Onaylandi",
    color: "text-green-800",
    bgColor: "bg-green-100 border-green-200",
  },
  IN_PROGRESS: {
    label: "Devam Ediyor",
    color: "text-blue-800",
    bgColor: "bg-blue-100 border-blue-200",
  },
  COMPLETED: {
    label: "Tamamlandi",
    color: "text-green-800",
    bgColor: "bg-green-100 border-green-200",
  },
  NO_SHOW: {
    label: "Katilmadi",
    color: "text-gray-800",
    bgColor: "bg-gray-100 border-gray-200",
  },
  CANCELLED: {
    label: "Iptal Edildi",
    color: "text-red-800",
    bgColor: "bg-red-100 border-red-200",
  },
};

function getPerformanceColor(value: number): string {
  if (value <= 3) return "text-red-600 bg-red-100";
  if (value <= 5) return "text-orange-600 bg-orange-100";
  if (value <= 7) return "text-yellow-600 bg-yellow-100";
  if (value <= 9) return "text-green-600 bg-green-100";
  return "text-blue-600 bg-blue-100";
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LessonCard({
  lesson,
  onStart,
  onFinish,
  onViewEvaluation,
  evaluation,
  index = 0,
}: LessonCardProps) {
  const statusConfig = STATUS_CONFIG[lesson.status];
  const isNoShow = lesson.status === "NO_SHOW";
  const isCancelled = lesson.status === "CANCELLED";
  const needsEvaluation =
    lesson.status === "COMPLETED" && !lesson.hasEvaluation;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.1 + index * 0.06, duration: 0.3 }}
      whileHover={{ scale: 1.01, y: -2 }}
    >
      <Card
        className={cn(
          "transition-shadow duration-200 hover:shadow-md overflow-hidden",
          isNoShow && "opacity-60",
          isCancelled && "opacity-60 border-red-200",
          lesson.status === "IN_PROGRESS" && "border-blue-300 ring-1 ring-blue-200"
        )}
      >
        <CardContent className="p-0">
          <div className="flex items-stretch">
            {/* Time column */}
            <div
              className={cn(
                "flex flex-col items-center justify-center px-4 py-4 min-w-[80px] border-r",
                lesson.status === "IN_PROGRESS"
                  ? "bg-blue-50"
                  : isCancelled
                  ? "bg-red-50"
                  : isNoShow
                  ? "bg-gray-50"
                  : "bg-muted/30"
              )}
            >
              <span
                className={cn(
                  "text-lg font-bold",
                  lesson.status === "IN_PROGRESS"
                    ? "text-blue-700"
                    : isNoShow
                    ? "text-gray-400"
                    : "text-foreground"
                )}
              >
                {lesson.startTime}
              </span>
              <div className="flex items-center gap-1 mt-1">
                <Timer className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {lesson.duration} dk
                </span>
              </div>
            </div>

            {/* Main content */}
            <div className="flex-1 p-4">
              <div className="flex items-start justify-between gap-4">
                {/* Left: rider & horse info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4
                      className={cn(
                        "text-sm font-semibold",
                        (isNoShow || isCancelled) && "line-through text-muted-foreground"
                      )}
                    >
                      {lesson.riderName}
                    </h4>
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px]",
                        LEVEL_COLORS[lesson.riderLevel] ?? ""
                      )}
                    >
                      {lesson.riderLevel}
                    </Badge>
                    {/* Pulsing orange dot if needs evaluation */}
                    {needsEvaluation && (
                      <motion.span
                        animate={{ scale: [1, 1.3, 1] }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          ease: "easeInOut",
                        }}
                        className="inline-block h-2.5 w-2.5 rounded-full bg-orange-500"
                        title="Degerlendirme bekleniyor"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-4 mt-1.5 flex-wrap">
                    <span className="text-xs text-muted-foreground">
                      At: <span className="font-medium text-foreground">{lesson.horseName}</span>
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {lesson.arenaName}
                    </span>
                    <span className="text-xs text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {lesson.startTime} - {lesson.endTime}
                    </span>
                  </div>

                  {/* Evaluation summary if available */}
                  {evaluation && lesson.hasEvaluation && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex items-center gap-2 mt-2"
                    >
                      <span
                        className={cn(
                          "inline-flex items-center justify-center h-6 w-6 rounded-full text-xs font-bold",
                          getPerformanceColor(evaluation.performance)
                        )}
                      >
                        {evaluation.performance}
                      </span>
                      <span className="text-xs text-muted-foreground truncate max-w-full sm:max-w-[200px]">
                        {evaluation.notes}
                      </span>
                    </motion.div>
                  )}
                </div>

                {/* Right: status + actions */}
                <div className="flex flex-col items-end gap-2 shrink-0">
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 20,
                    }}
                  >
                    <Badge
                      variant="outline"
                      className={cn(
                        "font-medium text-xs",
                        statusConfig.bgColor,
                        statusConfig.color
                      )}
                    >
                      {statusConfig.label}
                    </Badge>
                  </motion.div>

                  {/* Action buttons based on status */}
                  {lesson.status === "CONFIRMED" && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Button
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStart(lesson.id);
                        }}
                      >
                        <Play className="h-3 w-3 mr-1" />
                        Dersi Baslat
                      </Button>
                    </motion.div>
                  )}

                  {lesson.status === "IN_PROGRESS" && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Button
                        size="sm"
                        variant="destructive"
                        className="text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onFinish(lesson.id);
                        }}
                      >
                        <Square className="h-3 w-3 mr-1" />
                        Dersi Bitir
                      </Button>
                    </motion.div>
                  )}

                  {lesson.status === "COMPLETED" && lesson.hasEvaluation && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewEvaluation(lesson.id);
                        }}
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Degerlendirmeyi Gor
                      </Button>
                    </motion.div>
                  )}

                  {lesson.status === "COMPLETED" && !lesson.hasEvaluation && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Button
                        size="sm"
                        className="bg-orange-600 hover:bg-orange-700 text-white text-xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          onFinish(lesson.id);
                        }}
                      >
                        <ClipboardList className="h-3 w-3 mr-1" />
                        Degerlendirme Yap
                      </Button>
                    </motion.div>
                  )}

                  {lesson.status === "NO_SHOW" && (
                    <div className="flex items-center gap-1 text-gray-400">
                      <UserX className="h-3.5 w-3.5" />
                      <span className="text-xs">Katilmadi</span>
                    </div>
                  )}

                  {isCancelled && (
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1 text-red-500">
                        <XCircle className="h-3.5 w-3.5" />
                        <span className="text-xs">
                          {lesson.cancelledBy === "system"
                            ? "Sistem iptali"
                            : lesson.cancelledBy === lesson.riderId
                            ? "Uye iptali"
                            : "Yonetici iptali"}
                        </span>
                      </div>
                      {lesson.cancelReason && (
                        <span
                          className="text-xs text-muted-foreground truncate max-w-full sm:max-w-[200px] cursor-help"
                          title={lesson.cancelReason}
                        >
                          {lesson.cancelReason}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
