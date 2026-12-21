"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  ClipboardList,
  Save,
  User,
  ChevronUp,
  Clock,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface LessonInfo {
  id: string;
  riderName: string;
  riderLevel: string;
  horseName: string;
  arenaName: string;
  startTime: string;
  endTime: string;
}

export interface EvaluationData {
  performance: number;
  notes: string;
  levelUpRecommend: boolean;
  levelUpReason?: string;
}

interface EvaluationFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lesson: LessonInfo;
  onSubmit: (data: EvaluationData) => void;
  existingEvaluation?: EvaluationData;
}

// ---------------------------------------------------------------------------
// Zod schema
// ---------------------------------------------------------------------------

const evaluationFormSchema = z
  .object({
    performance: z
      .number({ required_error: "Performans puani zorunludur" })
      .min(1, "Performans puani en az 1 olmalidir")
      .max(10, "Performans puani en fazla 10 olmalidir"),
    notes: z
      .string()
      .min(10, "Degerlendirme notlari en az 10 karakter olmalidir"),
    levelUpRecommend: z.boolean(),
    levelUpReason: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.levelUpRecommend && (!data.levelUpReason || data.levelUpReason.length < 5)) {
        return false;
      }
      return true;
    },
    {
      message: "Seviye yukseltme gerekce aciklamasi en az 5 karakter olmalidir",
      path: ["levelUpReason"],
    }
  );

type EvaluationFormValues = z.infer<typeof evaluationFormSchema>;

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const fieldVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      duration: 0.3,
      ease: "easeOut",
    },
  }),
};

// ---------------------------------------------------------------------------
// Performance color helpers
// ---------------------------------------------------------------------------

function getPerformanceColor(value: number): string {
  if (value <= 3) return "bg-red-500 text-white border-red-600";
  if (value <= 5) return "bg-orange-500 text-white border-orange-600";
  if (value <= 7) return "bg-yellow-500 text-white border-yellow-600";
  if (value <= 9) return "bg-green-500 text-white border-green-600";
  return "bg-blue-500 text-white border-blue-600";
}

function getPerformanceRingColor(value: number): string {
  if (value <= 3) return "ring-red-500/40";
  if (value <= 5) return "ring-orange-500/40";
  if (value <= 7) return "ring-yellow-500/40";
  if (value <= 9) return "ring-green-500/40";
  return "ring-blue-500/40";
}

function getPerformanceLabel(value: number): string {
  if (value <= 2) return "Zayif";
  if (value <= 4) return "Gelismeli";
  if (value <= 6) return "Orta";
  if (value <= 8) return "Iyi";
  if (value === 9) return "Cok Iyi";
  return "Mukemmel";
}

function getPerformanceLabelColor(value: number): string {
  if (value <= 3) return "text-red-600";
  if (value <= 5) return "text-orange-600";
  if (value <= 7) return "text-yellow-600";
  if (value <= 9) return "text-green-600";
  return "text-blue-600";
}

const LEVEL_COLORS: Record<string, string> = {
  Baslangic: "bg-green-100 text-green-800 border-green-200",
  Orta: "bg-blue-100 text-blue-800 border-blue-200",
  Ileri: "bg-purple-100 text-purple-800 border-purple-200",
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function EvaluationFormDialog({
  open,
  onOpenChange,
  lesson,
  onSubmit,
  existingEvaluation,
}: EvaluationFormDialogProps) {
  const [hoveredScore, setHoveredScore] = useState<number | null>(null);
  const isEditing = !!existingEvaluation;

  const form = useForm<EvaluationFormValues>({
    resolver: zodResolver(evaluationFormSchema),
    defaultValues: {
      performance: 0,
      notes: "",
      levelUpRecommend: false,
      levelUpReason: "",
    },
  });

  const watchPerformance = form.watch("performance");
  const watchLevelUp = form.watch("levelUpRecommend");

  // Reset form when dialog opens — pre-fill if editing existing evaluation
  useEffect(() => {
    if (open) {
      if (existingEvaluation) {
        form.reset({
          performance: existingEvaluation.performance,
          notes: existingEvaluation.notes,
          levelUpRecommend: existingEvaluation.levelUpRecommend,
          levelUpReason: existingEvaluation.levelUpReason ?? "",
        });
      } else {
        form.reset({
          performance: 0,
          notes: "",
          levelUpRecommend: false,
          levelUpReason: "",
        });
      }
      setHoveredScore(null);
    }
  }, [open, form, existingEvaluation]);

  const handleSubmit = (data: EvaluationFormValues) => {
    onSubmit({
      performance: data.performance,
      notes: data.notes,
      levelUpRecommend: data.levelUpRecommend,
      levelUpReason: data.levelUpRecommend ? data.levelUpReason : undefined,
    });
  };

  const displayScore = hoveredScore ?? watchPerformance;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[580px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            {isEditing ? "Degerlendirmeyi Duzenle" : "Ders Degerlendirmesi"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Mevcut degerlendirmeyi guncelleyebilirsiniz."
              : "Ders sonrasi binici performansini ve notlarinizi giriniz."}
          </DialogDescription>
        </DialogHeader>

        {/* Rider info */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">{lesson.riderName}</p>
              <Badge
                variant="outline"
                className={cn(
                  "text-[10px]",
                  LEVEL_COLORS[lesson.riderLevel] ?? ""
                )}
              >
                {lesson.riderLevel}
              </Badge>
            </div>
            <div className="flex items-center gap-3 mt-0.5">
              <span className="text-xs text-muted-foreground">
                At: {lesson.horseName}
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {lesson.startTime} - {lesson.endTime}
              </span>
            </div>
          </div>
        </motion.div>

        <Separator />

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-5"
          >
            {/* Performance score selector */}
            <motion.div
              custom={0}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <FormField
                control={form.control}
                name="performance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">
                      Performans Puani *
                    </FormLabel>
                    <FormControl>
                      <div className="space-y-3">
                        <div className="flex items-center justify-center gap-2 flex-wrap">
                          {Array.from({ length: 10 }, (_, i) => i + 1).map(
                            (score) => (
                              <motion.button
                                key={score}
                                type="button"
                                whileHover={{ scale: 1.15 }}
                                whileTap={{ scale: 0.9 }}
                                onHoverStart={() => setHoveredScore(score)}
                                onHoverEnd={() => setHoveredScore(null)}
                                onClick={() => field.onChange(score)}
                                className={cn(
                                  "flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-200 cursor-pointer",
                                  field.value === score
                                    ? cn(
                                        getPerformanceColor(score),
                                        "ring-4",
                                        getPerformanceRingColor(score),
                                        "shadow-md"
                                      )
                                    : "bg-muted/50 text-muted-foreground border-muted-foreground/20 hover:border-muted-foreground/40"
                                )}
                              >
                                {score}
                              </motion.button>
                            )
                          )}
                        </div>

                        {/* Score display */}
                        <AnimatePresence mode="wait">
                          {displayScore > 0 && (
                            <motion.div
                              key={displayScore}
                              initial={{ opacity: 0, scale: 0.8 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.8 }}
                              transition={{ duration: 0.15 }}
                              className="flex items-center justify-center gap-2"
                            >
                              <span
                                className={cn(
                                  "text-2xl font-bold",
                                  getPerformanceLabelColor(displayScore)
                                )}
                              >
                                {displayScore}/10
                              </span>
                              <span
                                className={cn(
                                  "text-sm font-medium",
                                  getPerformanceLabelColor(displayScore)
                                )}
                              >
                                - {getPerformanceLabel(displayScore)}
                              </span>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            {/* Notes */}
            <motion.div
              custom={1}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Degerlendirme Notlari *</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Ders hakkinda detayli notlarinizi yaziniz... (Oturusu, dizgin kontrolu, denge, tempolu calismalar vb.)"
                        rows={4}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            <Separator />

            {/* Level up recommendation toggle */}
            <motion.div
              custom={2}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <FormField
                control={form.control}
                name="levelUpRecommend"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ChevronUp className="h-4 w-4 text-primary" />
                        <Label className="text-sm font-medium cursor-pointer">
                          Seviye Yukseltme Onerisi
                        </Label>
                      </div>
                      {/* Custom toggle switch */}
                      <motion.button
                        type="button"
                        role="switch"
                        aria-checked={field.value}
                        onClick={() => field.onChange(!field.value)}
                        className={cn(
                          "relative inline-flex h-6 w-11 items-center rounded-full border-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          field.value
                            ? "bg-primary border-primary"
                            : "bg-muted border-muted-foreground/25"
                        )}
                      >
                        <motion.span
                          layout
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 30,
                          }}
                          className={cn(
                            "inline-block h-4 w-4 rounded-full bg-white shadow-sm",
                            field.value ? "ml-[22px]" : "ml-[2px]"
                          )}
                        />
                      </motion.button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      Bu biniciyi bir ust seviyeye oneriyorum
                    </p>
                  </FormItem>
                )}
              />
            </motion.div>

            {/* Level up reason */}
            <AnimatePresence>
              {watchLevelUp && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <FormField
                    control={form.control}
                    name="levelUpReason"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Seviye Yukseltme Gerekceleri *</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Bu biniciyi neden bir ust seviyeye onerdiginizi aciklayiniz..."
                            rows={3}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Iptal
              </Button>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Button type="submit">
                  <Save className="mr-2 h-4 w-4" />
                  {isEditing ? "Guncelle" : "Kaydet"}
                </Button>
              </motion.div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
