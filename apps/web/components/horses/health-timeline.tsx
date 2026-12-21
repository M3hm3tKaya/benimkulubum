"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Syringe,
  Stethoscope,
  Hammer,
  Scan,
  AlertTriangle,
  Bug,
  Plus,
  Pencil,
  Trash2,
  Paperclip,
  CalendarClock,
  Filter,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { cn } from "@/lib/utils";
import {
  HEALTH_RECORD_TYPE_LABELS,
  HEALTH_RECORD_TYPES,
  formatDate,
  formatCurrency,
} from "@benimkulubum/shared";
import type { HealthRecord, HealthRecordType } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Icon & color mappings
// ---------------------------------------------------------------------------

const TYPE_ICON_MAP: Record<HealthRecordType, LucideIcon> = {
  vaccination: Syringe,
  vet_visit: Stethoscope,
  farrier: Hammer,
  dental: Scan,
  injury: AlertTriangle,
  parasite: Bug,
};

const TYPE_COLOR_MAP: Record<HealthRecordType, string> = {
  vaccination: "bg-green-100 text-green-700 border-green-200",
  vet_visit: "bg-blue-100 text-blue-700 border-blue-200",
  farrier: "bg-orange-100 text-orange-700 border-orange-200",
  dental: "bg-purple-100 text-purple-700 border-purple-200",
  injury: "bg-red-100 text-red-700 border-red-200",
  parasite: "bg-yellow-100 text-yellow-700 border-yellow-200",
};

const TYPE_DOT_COLOR_MAP: Record<HealthRecordType, string> = {
  vaccination: "bg-green-500",
  vet_visit: "bg-blue-500",
  farrier: "bg-orange-500",
  dental: "bg-purple-500",
  injury: "bg-red-500",
  parasite: "bg-yellow-500",
};

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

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
  hidden: { opacity: 0, x: -24, scale: 0.95 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: {
      duration: 0.35,
      ease: "easeOut",
    },
  },
  exit: {
    opacity: 0,
    x: -24,
    scale: 0.95,
    transition: { duration: 0.2 },
  },
};

const lineVariants = {
  hidden: { scaleY: 0 },
  visible: {
    scaleY: 1,
    transition: {
      duration: 0.6,
      ease: "easeOut",
    },
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getDaysUntil(date: Date | string): number {
  const target = new Date(date);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface HealthTimelineProps {
  horseId: string;
  records: HealthRecord[];
  onAddRecord: () => void;
  onEditRecord: (record: HealthRecord) => void;
  onDeleteRecord: (id: string) => void;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HealthTimeline({
  horseId,
  records,
  onAddRecord,
  onEditRecord,
  onDeleteRecord,
}: HealthTimelineProps) {
  const [filterType, setFilterType] = useState<string>("all");

  const filteredRecords = useMemo(() => {
    const sorted = [...records].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    if (filterType === "all") return sorted;
    return sorted.filter((r) => r.type === filterType);
  }, [records, filterType]);

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-center gap-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Tur secin" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tum Kayitlar</SelectItem>
              {HEALTH_RECORD_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {HEALTH_RECORD_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={onAddRecord}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Kayit Ekle
          </Button>
        </motion.div>
      </motion.div>

      {/* Timeline */}
      {filteredRecords.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="Saglik kaydi bulunamadi"
          description="Bu at icin henuz saglik kaydi eklenmemis. Yeni bir kayit ekleyerek baslayabilirsiniz."
          action={{
            label: "Yeni Kayit Ekle",
            onClick: onAddRecord,
          }}
        />
      ) : (
        <div className="relative pl-8">
          {/* Vertical timeline line */}
          <motion.div
            variants={lineVariants}
            initial="hidden"
            animate="visible"
            className="absolute left-3 top-0 bottom-0 w-0.5 bg-border origin-top"
          />

          <AnimatePresence mode="popLayout">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-6"
            >
              {filteredRecords.map((record, index) => {
                const TypeIcon = TYPE_ICON_MAP[record.type];
                const colorClass = TYPE_COLOR_MAP[record.type];
                const dotColor = TYPE_DOT_COLOR_MAP[record.type];
                const attachmentCount = record.attachments?.length ?? 0;
                const daysUntilNext = record.nextDueDate
                  ? getDaysUntil(record.nextDueDate)
                  : null;
                const isApproaching =
                  daysUntilNext !== null && daysUntilNext >= 0 && daysUntilNext <= 30;
                const isOverdue = daysUntilNext !== null && daysUntilNext < 0;

                return (
                  <motion.div
                    key={record.id}
                    variants={cardVariants}
                    layout
                    className="relative"
                  >
                    {/* Timeline dot */}
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{
                        delay: index * 0.08 + 0.1,
                        type: "spring",
                        stiffness: 300,
                        damping: 20,
                      }}
                      className={cn(
                        "absolute -left-5 top-4 h-3 w-3 rounded-full border-2 border-background shadow-sm",
                        dotColor
                      )}
                    />

                    {/* Record Card */}
                    <motion.div
                      whileHover={{ scale: 1.01, x: 4 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className="p-4 hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            {/* Type icon */}
                            <div
                              className={cn(
                                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                                colorClass
                              )}
                            >
                              <TypeIcon className="h-5 w-5" />
                            </div>

                            <div className="flex-1 min-w-0 space-y-1">
                              {/* Title row */}
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-semibold text-sm">
                                  {record.title}
                                </h4>
                                <Badge
                                  variant="outline"
                                  className={cn("text-xs", colorClass)}
                                >
                                  {HEALTH_RECORD_TYPE_LABELS[record.type]}
                                </Badge>
                              </div>

                              {/* Date */}
                              <p className="text-xs text-muted-foreground">
                                {formatDate(record.date)}
                              </p>

                              {/* Description */}
                              {record.description && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  {record.description}
                                </p>
                              )}

                              {/* Meta row */}
                              <div className="flex items-center gap-4 flex-wrap mt-2">
                                {/* Veterinarian */}
                                {record.veterinarian && (
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Stethoscope className="h-3 w-3" />
                                    <span>{record.veterinarian}</span>
                                  </div>
                                )}

                                {/* Cost */}
                                {record.cost != null && record.cost > 0 && (
                                  <div className="text-xs font-medium text-muted-foreground">
                                    {formatCurrency(record.cost)}
                                  </div>
                                )}

                                {/* Attachments */}
                                {attachmentCount > 0 && (
                                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <Paperclip className="h-3 w-3" />
                                    <span>
                                      {attachmentCount} dosya
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Next due date warning */}
                              {record.nextDueDate && (
                                <motion.div
                                  initial={{ opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: 0.2 }}
                                  className={cn(
                                    "flex items-center gap-1.5 text-xs mt-2 px-2 py-1 rounded-md w-fit",
                                    isOverdue
                                      ? "bg-red-50 text-red-600"
                                      : isApproaching
                                        ? "bg-orange-50 text-orange-600"
                                        : "bg-muted text-muted-foreground"
                                  )}
                                >
                                  {(isApproaching || isOverdue) && (
                                    <AlertTriangle className="h-3 w-3" />
                                  )}
                                  <CalendarClock className="h-3 w-3" />
                                  <span>
                                    Sonraki: {formatDate(record.nextDueDate)}
                                    {isOverdue && " (Gecmis!)"}
                                    {isApproaching &&
                                      !isOverdue &&
                                      ` (${daysUntilNext} gun kaldi)`}
                                  </span>
                                </motion.div>
                              )}
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1 shrink-0">
                            <motion.div whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => onEditRecord(record)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            </motion.div>
                            <motion.div whileTap={{ scale: 0.9 }}>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:text-destructive"
                                onClick={() => onDeleteRecord(record.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </motion.div>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
