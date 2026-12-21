"use client";

import { useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Save, Wheat } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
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

interface FeedingItem {
  feedType: string;
  brand: string;
  amountKg: number;
  time: string;
  notes?: string;
  unitPrice?: number;
}

interface FeedingPlan {
  id: string;
  horseId: string;
  rations: FeedingItem[];
  dailyTotalKg: number;
  dailyCost: number;
  notes?: string;
  isActive: boolean;
  createdById: string;
  createdAt: Date;
}

interface FeedingPlanFormValues {
  rations: {
    feedType: string;
    brand: string;
    amountKg: number;
    time: string;
    notes: string;
    unitPrice: number;
  }[];
  generalNotes: string;
}

interface FeedingPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan?: FeedingPlan;
  onSubmit: (data: FeedingPlanFormValues) => void;
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const rowVariants = {
  hidden: { opacity: 0, x: -20, height: 0 },
  visible: {
    opacity: 1,
    x: 0,
    height: "auto",
    transition: { duration: 0.3, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    x: 20,
    height: 0,
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.04,
      duration: 0.3,
      ease: "easeOut",
    },
  }),
};

// ---------------------------------------------------------------------------
// Default ration row
// ---------------------------------------------------------------------------

const DEFAULT_RATION = {
  feedType: "",
  brand: "",
  amountKg: 0,
  time: "08:00",
  notes: "",
  unitPrice: 0,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function FeedingPlanDialog({
  open,
  onOpenChange,
  plan,
  onSubmit,
}: FeedingPlanDialogProps) {
  const isEdit = !!plan;

  const form = useForm<FeedingPlanFormValues>({
    defaultValues: {
      rations: [{ ...DEFAULT_RATION }],
      generalNotes: "",
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "rations",
  });

  // Reset form when dialog opens with plan data
  useEffect(() => {
    if (open) {
      if (plan) {
        form.reset({
          rations: plan.rations.map((r) => ({
            feedType: r.feedType,
            brand: r.brand,
            amountKg: r.amountKg,
            time: r.time,
            notes: r.notes ?? "",
            unitPrice: r.unitPrice ?? 0,
          })),
          generalNotes: plan.notes ?? "",
        });
      } else {
        form.reset({
          rations: [{ ...DEFAULT_RATION }],
          generalNotes: "",
        });
      }
    }
  }, [open, plan, form]);

  // Watch rations for live calculation
  const watchedRations = form.watch("rations");

  const totalKg = watchedRations.reduce(
    (sum, r) => sum + (Number(r.amountKg) || 0),
    0
  );

  const dailyCost = watchedRations.reduce(
    (sum, r) => sum + (Number(r.amountKg) || 0) * (Number(r.unitPrice) || 0),
    0
  );

  const monthlyCost = dailyCost * 30;

  function handleFormSubmit(data: FeedingPlanFormValues) {
    onSubmit(data);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[720px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wheat className="h-5 w-5 text-amber-600" />
            {isEdit ? "Beslenme Planini Duzenle" : "Yeni Beslenme Plani"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Mevcut beslenme planini guncelleyin."
              : "At icin yeni bir beslenme plani olusturun."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="space-y-6"
          >
            {/* Rations */}
            <motion.div
              custom={0}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Rasyonlar
                </h3>
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ ...DEFAULT_RATION })}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Rasyon Ekle
                  </Button>
                </motion.div>
              </div>

              <motion.div
                variants={staggerContainer}
                initial="hidden"
                animate="visible"
                className="space-y-3"
              >
                <AnimatePresence mode="popLayout">
                  {fields.map((field, index) => (
                    <motion.div
                      key={field.id}
                      variants={rowVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      layout
                      className="rounded-lg border bg-muted/30 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-muted-foreground uppercase">
                          Rasyon #{index + 1}
                        </span>
                        {fields.length > 1 && (
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                              onClick={() => remove(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </motion.div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                        <FormField
                          control={form.control}
                          name={`rations.${index}.feedType`}
                          rules={{ required: "Yem turu zorunlu" }}
                          render={({ field: formField }) => (
                            <FormItem>
                              <FormLabel className="text-xs">
                                Yem Turu
                              </FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Orn: Yulaf"
                                  {...formField}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`rations.${index}.brand`}
                          render={({ field: formField }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Marka</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Orn: BioYem"
                                  {...formField}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`rations.${index}.amountKg`}
                          rules={{ min: { value: 0.1, message: "Min 0.1 kg" } }}
                          render={({ field: formField }) => (
                            <FormItem>
                              <FormLabel className="text-xs">
                                Miktar (kg)
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.1"
                                  placeholder="2.0"
                                  {...formField}
                                  onChange={(e) =>
                                    formField.onChange(
                                      parseFloat(e.target.value) || 0
                                    )
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`rations.${index}.time`}
                          render={({ field: formField }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Saat</FormLabel>
                              <FormControl>
                                <Input type="time" {...formField} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`rations.${index}.unitPrice`}
                          render={({ field: formField }) => (
                            <FormItem>
                              <FormLabel className="text-xs">
                                Birim Fiyat (TL/kg)
                              </FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="15.00"
                                  {...formField}
                                  onChange={(e) =>
                                    formField.onChange(
                                      parseFloat(e.target.value) || 0
                                    )
                                  }
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name={`rations.${index}.notes`}
                          render={({ field: formField }) => (
                            <FormItem>
                              <FormLabel className="text-xs">Notlar</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="Opsiyonel not"
                                  {...formField}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            </motion.div>

            <Separator />

            {/* Summary */}
            <motion.div
              custom={1}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Ozet
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-lg border bg-muted/30 p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">
                    Toplam Kg
                  </p>
                  <p className="text-lg font-bold">{totalKg.toFixed(1)} kg</p>
                </div>
                <div className="rounded-lg border bg-muted/30 p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">
                    Gunluk Maliyet
                  </p>
                  <p className="text-lg font-bold">
                    {dailyCost.toFixed(2)} TL
                  </p>
                </div>
                <div className="rounded-lg border bg-muted/30 p-3 text-center">
                  <p className="text-xs text-muted-foreground mb-1">
                    Aylik Maliyet
                  </p>
                  <p className="text-lg font-bold">
                    {monthlyCost.toFixed(2)} TL
                  </p>
                </div>
              </div>
            </motion.div>

            <Separator />

            {/* General Notes */}
            <motion.div
              custom={2}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <FormField
                control={form.control}
                name="generalNotes"
                render={({ field: formField }) => (
                  <FormItem>
                    <FormLabel>Genel Notlar</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Beslenme plani hakkinda genel notlar..."
                        rows={3}
                        {...formField}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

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
                  {isEdit ? "Guncelle" : "Olustur"}
                </Button>
              </motion.div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
