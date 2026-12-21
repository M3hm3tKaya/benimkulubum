"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  Droplets,
  ChevronDown,
  ChevronUp,
  Square,
  CheckSquare,
  X,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type PaddockStatus = "clean" | "attention" | "dirty";

export interface PaddockChecklistItem {
  item: string;
  done: boolean;
}

export interface PaddockInfo {
  id: string;
  name: string;
  horseName?: string;
  lastCleaned: string;
  status: PaddockStatus;
  checklist: PaddockChecklistItem[];
}

export interface PaddockGridProps {
  paddocks: PaddockInfo[];
  onPaddockUpdate?: (paddocks: PaddockInfo[]) => void;
}

// ---------------------------------------------------------------------------
// Status Config
// ---------------------------------------------------------------------------

const STATUS_CONFIG: Record<
  PaddockStatus,
  {
    label: string;
    icon: typeof CheckCircle;
    color: string;
    bgColor: string;
    borderColor: string;
    cardBg: string;
  }
> = {
  clean: {
    label: "Temiz",
    icon: CheckCircle,
    color: "text-green-600 dark:text-green-400",
    bgColor: "bg-green-100 dark:bg-green-900/30",
    borderColor: "border-green-300 dark:border-green-700",
    cardBg: "bg-green-50/50 dark:bg-green-950/10",
  },
  attention: {
    label: "Dikkat",
    icon: AlertTriangle,
    color: "text-yellow-600 dark:text-yellow-400",
    bgColor: "bg-yellow-100 dark:bg-yellow-900/30",
    borderColor: "border-yellow-300 dark:border-yellow-700",
    cardBg: "bg-yellow-50/50 dark:bg-yellow-950/10",
  },
  dirty: {
    label: "Kirli",
    icon: XCircle,
    color: "text-red-600 dark:text-red-400",
    bgColor: "bg-red-100 dark:bg-red-900/30",
    borderColor: "border-red-300 dark:border-red-700",
    cardBg: "bg-red-50/50 dark:bg-red-950/10",
  },
};

// ---------------------------------------------------------------------------
// Default Checklist Items
// ---------------------------------------------------------------------------

const DEFAULT_CLEANING_CHECKLIST: PaddockChecklistItem[] = [
  { item: "Zemin temizligi", done: false },
  { item: "Su kontrolu", done: false },
  { item: "Yem kontrolu", done: false },
  { item: "Genel temizlik", done: false },
];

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

const cardVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  visible: { opacity: 1, scale: 1 },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PaddockGrid({ paddocks: initialPaddocks, onPaddockUpdate }: PaddockGridProps) {
  const [paddocks, setPaddocks] = useState<PaddockInfo[]>(initialPaddocks);

  // Sync with parent-provided paddocks (e.g. after Firestore data changes)
  useEffect(() => {
    setPaddocks(initialPaddocks);
  }, [initialPaddocks]);
  const [collapsed, setCollapsed] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedPaddockId, setSelectedPaddockId] = useState<string | null>(
    null
  );

  const selectedPaddock = selectedPaddockId
    ? paddocks.find((p) => p.id === selectedPaddockId)
    : null;

  const updatePaddocks = useCallback(
    (updated: PaddockInfo[]) => {
      setPaddocks(updated);
      onPaddockUpdate?.(updated);
    },
    [onPaddockUpdate]
  );

  const handleQuickClean = useCallback(
    (paddockId: string) => {
      const now = new Date();
      const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(
        now.getMinutes()
      ).padStart(2, "0")}`;

      const updated = paddocks.map((p) => {
        if (p.id !== paddockId) return p;
        return {
          ...p,
          status: "clean" as PaddockStatus,
          lastCleaned: timeStr,
          checklist: p.checklist.map((c) => ({ ...c, done: true })),
        };
      });
      updatePaddocks(updated);
    },
    [paddocks, updatePaddocks]
  );

  const handleOpenChecklist = useCallback((paddockId: string) => {
    setSelectedPaddockId(paddockId);
    setDialogOpen(true);
  }, []);

  const handleChecklistToggle = useCallback(
    (itemIndex: number) => {
      if (!selectedPaddockId) return;

      const updated = paddocks.map((p) => {
        if (p.id !== selectedPaddockId) return p;
        const newChecklist = p.checklist.map((item, i) => {
          if (i !== itemIndex) return item;
          return { ...item, done: !item.done };
        });

        const allDone = newChecklist.every((c) => c.done);
        const noneDone = newChecklist.every((c) => !c.done);

        let newStatus: PaddockStatus = "attention";
        if (allDone) newStatus = "clean";
        if (noneDone) newStatus = "dirty";

        return {
          ...p,
          checklist: newChecklist,
          status: newStatus,
          lastCleaned: allDone
            ? `${String(new Date().getHours()).padStart(2, "0")}:${String(
                new Date().getMinutes()
              ).padStart(2, "0")}`
            : p.lastCleaned,
        };
      });
      updatePaddocks(updated);
    },
    [selectedPaddockId, paddocks, updatePaddocks]
  );

  const cleanCount = paddocks.filter((p) => p.status === "clean").length;
  const attentionCount = paddocks.filter(
    (p) => p.status === "attention"
  ).length;
  const dirtyCount = paddocks.filter((p) => p.status === "dirty").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.5 }}
    >
      <Card>
        <CardHeader className="pb-3">
          <motion.button
            whileTap={{ scale: 0.99 }}
            onClick={() => setCollapsed(!collapsed)}
            className="flex items-center justify-between w-full"
          >
            <CardTitle className="text-lg flex items-center gap-2">
              <LayoutGrid className="h-5 w-5" />
              Padok ve Boks Durumu
            </CardTitle>
            <div className="flex items-center gap-2">
              {/* Summary badges */}
              <Badge
                className={cn(
                  "text-[11px] border-0",
                  STATUS_CONFIG.clean.bgColor,
                  STATUS_CONFIG.clean.color
                )}
              >
                {cleanCount}
              </Badge>
              <Badge
                className={cn(
                  "text-[11px] border-0",
                  STATUS_CONFIG.attention.bgColor,
                  STATUS_CONFIG.attention.color
                )}
              >
                {attentionCount}
              </Badge>
              <Badge
                className={cn(
                  "text-[11px] border-0",
                  STATUS_CONFIG.dirty.bgColor,
                  STATUS_CONFIG.dirty.color
                )}
              >
                {dirtyCount}
              </Badge>
              {collapsed ? (
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              ) : (
                <ChevronUp className="h-5 w-5 text-muted-foreground" />
              )}
            </div>
          </motion.button>
        </CardHeader>

        <AnimatePresence>
          {!collapsed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <CardContent className="pt-0">
                <motion.div
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  className="grid grid-cols-2 sm:grid-cols-3 gap-3"
                >
                  {paddocks.map((paddock) => {
                    const config = STATUS_CONFIG[paddock.status];
                    const StatusIcon = config.icon;

                    return (
                      <motion.div
                        key={paddock.id}
                        variants={cardVariants}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 20,
                        }}
                      >
                        <div
                          className={cn(
                            "rounded-xl border-2 p-3 transition-all",
                            config.borderColor,
                            config.cardBg
                          )}
                        >
                          {/* Paddock Header */}
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-bold text-sm">
                              {paddock.name}
                            </span>
                            <motion.div
                              animate={
                                paddock.status === "dirty"
                                  ? {
                                      scale: [1, 1.15, 1],
                                    }
                                  : {}
                              }
                              transition={{
                                duration: 1.5,
                                repeat:
                                  paddock.status === "dirty"
                                    ? Infinity
                                    : 0,
                              }}
                            >
                              <StatusIcon
                                className={cn("h-5 w-5", config.color)}
                              />
                            </motion.div>
                          </div>

                          {/* Horse Name */}
                          {paddock.horseName ? (
                            <p className="text-xs font-medium truncate mb-1">
                              {paddock.horseName}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground italic mb-1">
                              Bos
                            </p>
                          )}

                          {/* Last Cleaned */}
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-3">
                            <Clock className="h-3 w-3" />
                            <span>Son: {paddock.lastCleaned}</span>
                          </div>

                          {/* Actions */}
                          <div className="space-y-2">
                            <motion.div whileTap={{ scale: 0.95 }}>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleOpenChecklist(paddock.id)
                                }
                                className="w-full h-9 text-xs"
                              >
                                <Droplets className="h-3.5 w-3.5 mr-1" />
                                Kontrol Listesi
                              </Button>
                            </motion.div>

                            {paddock.status !== "clean" && (
                              <motion.div whileTap={{ scale: 0.95 }}>
                                <Button
                                  size="sm"
                                  onClick={() =>
                                    handleQuickClean(paddock.id)
                                  }
                                  className="w-full h-9 text-xs bg-green-600 hover:bg-green-700 text-white"
                                >
                                  <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                  Temizlendi
                                </Button>
                              </motion.div>
                            )}

                            {paddock.status === "clean" && (
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex items-center justify-center gap-1 text-xs text-green-600 dark:text-green-400 py-1"
                              >
                                <CheckCircle className="h-3.5 w-3.5" />
                                <span>Temiz</span>
                              </motion.div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* Cleaning Checklist Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Droplets className="h-5 w-5" />
              {selectedPaddock?.name} - Temizlik Listesi
            </DialogTitle>
            <DialogDescription>
              {selectedPaddock?.horseName
                ? `${selectedPaddock.horseName} icin temizlik kontrol listesi`
                : "Bos alan temizlik kontrol listesi"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 mt-2">
            {selectedPaddock?.checklist.map((item, index) => (
              <motion.button
                key={index}
                whileTap={{ scale: 0.98 }}
                onClick={() => handleChecklistToggle(index)}
                className={cn(
                  "flex items-center gap-3 w-full p-4 rounded-xl border-2 transition-all text-left",
                  item.done
                    ? "bg-green-50 dark:bg-green-950/20 border-green-300 dark:border-green-700"
                    : "bg-muted/30 border-muted hover:bg-muted/50"
                )}
              >
                <motion.div
                  animate={item.done ? { scale: [1, 1.3, 1] } : {}}
                  transition={{ duration: 0.2 }}
                >
                  {item.done ? (
                    <CheckSquare className="h-6 w-6 text-green-500 flex-shrink-0" />
                  ) : (
                    <Square className="h-6 w-6 text-muted-foreground flex-shrink-0" />
                  )}
                </motion.div>
                <span
                  className={cn(
                    "text-base font-medium",
                    item.done && "line-through text-muted-foreground"
                  )}
                >
                  {item.item}
                </span>
              </motion.button>
            ))}
          </div>

          {/* Status indicator */}
          {selectedPaddock && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={cn(
                "mt-4 flex items-center justify-center gap-2 p-3 rounded-xl border",
                STATUS_CONFIG[selectedPaddock.status].borderColor,
                STATUS_CONFIG[selectedPaddock.status].bgColor
              )}
            >
              {(() => {
                const StatusIcon =
                  STATUS_CONFIG[selectedPaddock.status].icon;
                return (
                  <StatusIcon
                    className={cn(
                      "h-5 w-5",
                      STATUS_CONFIG[selectedPaddock.status].color
                    )}
                  />
                );
              })()}
              <span
                className={cn(
                  "text-sm font-medium",
                  STATUS_CONFIG[selectedPaddock.status].color
                )}
              >
                Durum: {STATUS_CONFIG[selectedPaddock.status].label}
              </span>
            </motion.div>
          )}

          {/* Quick clean all button */}
          {selectedPaddock && selectedPaddock.status !== "clean" && (
            <motion.div className="mt-2" whileTap={{ scale: 0.97 }}>
              <Button
                onClick={() => {
                  handleQuickClean(selectedPaddock.id);
                  setDialogOpen(false);
                }}
                className="w-full h-12 text-base bg-green-600 hover:bg-green-700 text-white"
              >
                <CheckCircle className="h-5 w-5 mr-2" />
                Hepsini Temizlendi Isaretle
              </Button>
            </motion.div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
