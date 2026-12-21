"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Wheat,
  Wrench,
  Wind,
  Pill,
  Droplets,
  Search,
  Play,
  CheckCircle,
  SkipForward,
  ChevronDown,
  ChevronUp,
  Square,
  CheckSquare,
  MessageSquare,
  Clock,
  User,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TaskType =
  | "GROOMING"
  | "FEEDING"
  | "TACK_UP"
  | "COOL_DOWN"
  | "MEDICATION"
  | "CLEANING"
  | "EQUIPMENT_CHECK";

export type TaskStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "SKIPPED";

export interface TaskChecklistItem {
  item: string;
  done: boolean;
}

export interface ClubTaskData {
  id: string;
  type: TaskType;
  assigneeId: string;
  creatorId: string;
  horseId: string;
  appointmentId?: string;
  scheduledAt: Date;
  completedAt?: Date;
  status: TaskStatus;
  notes?: string;
  checklist: TaskChecklistItem[];
}

export interface TaskCardProps {
  task: ClubTaskData;
  horseName: string;
  riderName?: string;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onChecklistToggle: (taskId: string, itemIndex: number) => void;
  onNotesChange: (taskId: string, notes: string) => void;
}

// ---------------------------------------------------------------------------
// Task Type Config
// ---------------------------------------------------------------------------

const TASK_TYPE_CONFIG: Record<
  TaskType,
  {
    label: string;
    icon: typeof Sparkles;
    color: string;
    bgColor: string;
    borderColor: string;
    textColor: string;
  }
> = {
  GROOMING: {
    label: "Timarlik",
    icon: Sparkles,
    color: "text-purple-600 dark:text-purple-400",
    bgColor: "bg-purple-100 dark:bg-purple-900/30",
    borderColor: "border-purple-200 dark:border-purple-800",
    textColor: "text-purple-700 dark:text-purple-300",
  },
  FEEDING: {
    label: "Beslenme",
    icon: Wheat,
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-100 dark:bg-green-900/30",
    borderColor: "border-green-200 dark:border-green-800",
    textColor: "text-green-700 dark:text-green-300",
  },
  TACK_UP: {
    label: "Takimlama",
    icon: Wrench,
    color: "text-blue-600 dark:text-blue-400",
    bgColor: "bg-blue-100 dark:bg-blue-900/30",
    borderColor: "border-blue-200 dark:border-blue-800",
    textColor: "text-blue-700 dark:text-blue-300",
  },
  COOL_DOWN: {
    label: "Sogutma",
    icon: Wind,
    color: "text-cyan-600 dark:text-cyan-400",
    bgColor: "bg-cyan-100 dark:bg-cyan-900/30",
    borderColor: "border-cyan-200 dark:border-cyan-800",
    textColor: "text-cyan-700 dark:text-cyan-300",
  },
  MEDICATION: {
    label: "Ilac",
    icon: Pill,
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-100 dark:bg-red-900/30",
    borderColor: "border-red-200 dark:border-red-800",
    textColor: "text-red-700 dark:text-red-300",
  },
  CLEANING: {
    label: "Temizlik",
    icon: Droplets,
    color: "text-orange-600 dark:text-orange-400",
    bgColor: "bg-orange-100 dark:bg-orange-900/30",
    borderColor: "border-orange-200 dark:border-orange-800",
    textColor: "text-orange-700 dark:text-orange-300",
  },
  EQUIPMENT_CHECK: {
    label: "Ekipman Kontrol",
    icon: Search,
    color: "text-slate-600 dark:text-slate-400",
    bgColor: "bg-slate-100 dark:bg-slate-900/30",
    borderColor: "border-slate-200 dark:border-slate-800",
    textColor: "text-slate-700 dark:text-slate-300",
  },
};

// ---------------------------------------------------------------------------
// Status Config
// ---------------------------------------------------------------------------

const STATUS_CONFIG: Record<
  TaskStatus,
  {
    label: string;
    variant: "outline" | "default" | "secondary" | "destructive";
    className: string;
  }
> = {
  PENDING: {
    label: "Bekleyen",
    variant: "outline",
    className:
      "border-blue-300 text-blue-700 dark:border-blue-700 dark:text-blue-300",
  },
  IN_PROGRESS: {
    label: "Devam Ediyor",
    variant: "default",
    className:
      "bg-yellow-500 text-yellow-950 border-yellow-500 hover:bg-yellow-500/90",
  },
  COMPLETED: {
    label: "Tamamlandi",
    variant: "default",
    className:
      "bg-green-500 text-white border-green-500 hover:bg-green-500/90",
  },
  SKIPPED: {
    label: "Atlandi",
    variant: "secondary",
    className:
      "bg-gray-200 text-gray-600 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700",
  },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function TaskCard({
  task,
  horseName,
  riderName,
  onStatusChange,
  onChecklistToggle,
  onNotesChange,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(
    task.status === "IN_PROGRESS"
  );
  const [notesExpanded, setNotesExpanded] = useState(false);
  const [localNotes, setLocalNotes] = useState(task.notes || "");
  const [showSkipConfirm, setShowSkipConfirm] = useState(false);

  const typeConfig = TASK_TYPE_CONFIG[task.type];
  const statusConfig = STATUS_CONFIG[task.status];
  const TypeIcon = typeConfig.icon;

  const allChecklistDone =
    task.checklist.length === 0 ||
    task.checklist.every((item) => item.done);

  const checklistProgress = task.checklist.length > 0
    ? task.checklist.filter((item) => item.done).length
    : 0;

  const formattedTime = new Date(task.scheduledAt).toLocaleTimeString(
    "tr-TR",
    {
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  const handleStartTask = useCallback(() => {
    if (task.status === "PENDING") {
      onStatusChange(task.id, "IN_PROGRESS");
      setExpanded(true);
    }
  }, [task.id, task.status, onStatusChange]);

  const handleCompleteTask = useCallback(() => {
    if (task.status === "IN_PROGRESS" && allChecklistDone) {
      onStatusChange(task.id, "COMPLETED");
      setExpanded(false);
    }
  }, [task.id, task.status, allChecklistDone, onStatusChange]);

  const handleSkipTask = useCallback(() => {
    setShowSkipConfirm(true);
  }, []);

  const confirmSkip = useCallback(() => {
    onStatusChange(task.id, "SKIPPED");
    setShowSkipConfirm(false);
    setExpanded(false);
  }, [task.id, onStatusChange]);

  const handleNotesBlur = useCallback(() => {
    if (localNotes !== (task.notes || "")) {
      onNotesChange(task.id, localNotes);
    }
  }, [task.id, localNotes, task.notes, onNotesChange]);

  const isCompleted = task.status === "COMPLETED";
  const isSkipped = task.status === "SKIPPED";
  const isInProgress = task.status === "IN_PROGRESS";
  const isPending = task.status === "PENDING";

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <Card
        className={cn(
          "overflow-hidden transition-all duration-300",
          isInProgress &&
            "border-yellow-400 dark:border-yellow-600 shadow-lg shadow-yellow-100 dark:shadow-yellow-900/20",
          isCompleted &&
            "border-green-300 dark:border-green-700 opacity-80",
          isSkipped &&
            "border-gray-300 dark:border-gray-700 opacity-60",
          isPending && "border-muted hover:border-muted-foreground/30"
        )}
      >
        {/* Animated border pulse for IN_PROGRESS */}
        {isInProgress && (
          <motion.div
            className="h-1 bg-gradient-to-r from-yellow-400 via-yellow-500 to-yellow-400"
            animate={{
              backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
            }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            style={{ backgroundSize: "200% 200%" }}
          />
        )}

        {/* Completed green bar */}
        {isCompleted && (
          <motion.div
            className="h-1 bg-green-500"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            style={{ transformOrigin: "left" }}
          />
        )}

        <CardContent className="p-4">
          {/* Main Row: Time + Content */}
          <div className="flex gap-4">
            {/* Time Column */}
            <div className="flex flex-col items-center pt-1 flex-shrink-0">
              <span className="text-lg font-bold tabular-nums">
                {formattedTime}
              </span>
              <div
                className={cn(
                  "mt-2 w-10 h-10 rounded-full flex items-center justify-center",
                  typeConfig.bgColor
                )}
              >
                <TypeIcon className={cn("h-5 w-5", typeConfig.color)} />
              </div>
            </div>

            {/* Content Column */}
            <div className="flex-1 min-w-0">
              {/* Header Row */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-base truncate">
                    {horseName}
                  </h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    <Badge
                      className={cn(
                        "text-[11px] border-0",
                        typeConfig.bgColor,
                        typeConfig.textColor
                      )}
                    >
                      {typeConfig.label}
                    </Badge>
                    <Badge
                      variant={statusConfig.variant}
                      className={cn("text-[11px]", statusConfig.className)}
                    >
                      {isCompleted && (
                        <CheckCircle className="h-3 w-3 mr-1" />
                      )}
                      {statusConfig.label}
                    </Badge>
                  </div>
                </div>

                {/* Expand/collapse toggle */}
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setExpanded(!expanded)}
                  className="p-2 rounded-lg hover:bg-muted transition-colors flex-shrink-0"
                >
                  {expanded ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground" />
                  )}
                </motion.button>
              </div>

              {/* Rider Info */}
              {riderName && task.appointmentId && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center gap-1.5 mt-2 text-sm text-muted-foreground"
                >
                  <User className="h-3.5 w-3.5" />
                  <span>{riderName}</span>
                  <span className="mx-1">-</span>
                  <Clock className="h-3.5 w-3.5" />
                  <span>Ders randevusu</span>
                </motion.div>
              )}

              {/* Checklist summary (when collapsed) */}
              {!expanded && task.checklist.length > 0 && (
                <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="flex-1 bg-muted rounded-full h-2 overflow-hidden">
                    <motion.div
                      className={cn(
                        "h-2 rounded-full",
                        allChecklistDone ? "bg-green-500" : "bg-primary"
                      )}
                      initial={{ width: 0 }}
                      animate={{
                        width: `${
                          task.checklist.length > 0
                            ? (checklistProgress / task.checklist.length) * 100
                            : 0
                        }%`,
                      }}
                      transition={{ duration: 0.5, ease: "easeOut" }}
                    />
                  </div>
                  <span className="text-xs tabular-nums flex-shrink-0">
                    {checklistProgress}/{task.checklist.length}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Expandable Section */}
          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-4">
                  {/* Checklist */}
                  {task.checklist.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                        Kontrol Listesi
                      </p>
                      <div className="space-y-1">
                        {task.checklist.map((item, index) => (
                          <motion.button
                            key={index}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => {
                              if (
                                task.status === "IN_PROGRESS" ||
                                task.status === "PENDING"
                              ) {
                                onChecklistToggle(task.id, index);
                              }
                            }}
                            disabled={isCompleted || isSkipped}
                            className={cn(
                              "flex items-center gap-3 w-full p-3 rounded-xl border transition-all text-left",
                              item.done
                                ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                                : "bg-muted/30 border-muted hover:bg-muted/50",
                              (isCompleted || isSkipped) &&
                                "cursor-not-allowed opacity-60"
                            )}
                          >
                            <motion.div
                              animate={
                                item.done
                                  ? { scale: [1, 1.2, 1] }
                                  : {}
                              }
                              transition={{ duration: 0.2 }}
                            >
                              {item.done ? (
                                <CheckSquare className="h-5 w-5 text-green-500 flex-shrink-0" />
                              ) : (
                                <Square className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                              )}
                            </motion.div>
                            <span
                              className={cn(
                                "text-sm",
                                item.done &&
                                  "line-through text-muted-foreground"
                              )}
                            >
                              {item.item}
                            </span>
                          </motion.button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes Section */}
                  <div>
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setNotesExpanded(!notesExpanded)}
                      className="flex items-center gap-2 text-sm font-semibold text-muted-foreground uppercase tracking-wide w-full"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Notlar
                      {localNotes && (
                        <span className="text-xs font-normal normal-case ml-1">
                          (mevcut)
                        </span>
                      )}
                      {notesExpanded ? (
                        <ChevronUp className="h-4 w-4 ml-auto" />
                      ) : (
                        <ChevronDown className="h-4 w-4 ml-auto" />
                      )}
                    </motion.button>
                    <AnimatePresence>
                      {notesExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <Textarea
                            value={localNotes}
                            onChange={(e) => setLocalNotes(e.target.value)}
                            onBlur={handleNotesBlur}
                            placeholder="Gorev ile ilgili notlarinizi girin..."
                            className="mt-2 min-h-[80px] text-base"
                            disabled={isCompleted || isSkipped}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Action Buttons */}
                  {!isCompleted && !isSkipped && (
                    <div className="flex gap-3">
                      {isPending && (
                        <motion.div className="flex-1" whileTap={{ scale: 0.97 }}>
                          <Button
                            onClick={handleStartTask}
                            className="w-full h-12 text-base font-semibold bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <Play className="h-5 w-5 mr-2" />
                            Basla
                          </Button>
                        </motion.div>
                      )}

                      {isInProgress && (
                        <motion.div className="flex-1" whileTap={{ scale: 0.97 }}>
                          <Button
                            onClick={handleCompleteTask}
                            disabled={!allChecklistDone}
                            className={cn(
                              "w-full h-12 text-base font-semibold",
                              allChecklistDone
                                ? "bg-green-600 hover:bg-green-700 text-white"
                                : "bg-green-600/50 text-white/70"
                            )}
                          >
                            <CheckCircle className="h-5 w-5 mr-2" />
                            Tamamla
                          </Button>
                        </motion.div>
                      )}

                      {(isPending || isInProgress) && (
                        <motion.div whileTap={{ scale: 0.97 }}>
                          <Button
                            variant="outline"
                            onClick={handleSkipTask}
                            className="h-12 px-4 text-base text-muted-foreground"
                          >
                            <SkipForward className="h-5 w-5 mr-1" />
                            Atla
                          </Button>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Completed info */}
                  {isCompleted && task.completedAt && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/30 rounded-xl p-3 border border-green-200 dark:border-green-800"
                    >
                      <motion.div
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 15,
                        }}
                      >
                        <CheckCircle className="h-5 w-5" />
                      </motion.div>
                      <span>
                        {new Date(task.completedAt).toLocaleTimeString(
                          "tr-TR",
                          { hour: "2-digit", minute: "2-digit" }
                        )}{" "}
                        tarihinde tamamlandi
                      </span>
                    </motion.div>
                  )}

                  {/* Skip confirmation */}
                  <AnimatePresence>
                    {showSkipConfirm && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800 rounded-xl p-4"
                      >
                        <p className="text-sm font-semibold text-orange-700 dark:text-orange-300 mb-3">
                          Bu gorevi atlamak istediginizden emin misiniz?
                        </p>
                        <div className="flex gap-3">
                          <motion.div
                            className="flex-1"
                            whileTap={{ scale: 0.97 }}
                          >
                            <Button
                              variant="outline"
                              onClick={() => setShowSkipConfirm(false)}
                              className="w-full h-12 text-base"
                            >
                              Vazgec
                            </Button>
                          </motion.div>
                          <motion.div
                            className="flex-1"
                            whileTap={{ scale: 0.97 }}
                          >
                            <Button
                              onClick={confirmSkip}
                              className="w-full h-12 text-base bg-orange-600 hover:bg-orange-700 text-white"
                            >
                              Evet, Atla
                            </Button>
                          </motion.div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}
