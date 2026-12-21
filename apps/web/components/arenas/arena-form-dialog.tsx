"use client";

import { useEffect, useMemo } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Copy, Clock, Banknote } from "lucide-react";
import type { Arena, ArenaType } from "@benimkulubum/shared";
import { ARENA_TYPE_LABELS, ARENA_TYPES } from "@benimkulubum/shared";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

// -- Day definitions --

const DAYS = [
  { key: "monday", label: "Pazartesi" },
  { key: "tuesday", label: "Sali" },
  { key: "wednesday", label: "Carsamba" },
  { key: "thursday", label: "Persembe" },
  { key: "friday", label: "Cuma" },
  { key: "saturday", label: "Cumartesi" },
  { key: "sunday", label: "Pazar" },
] as const;

// -- Form schema --

const dayScheduleSchema = z.object({
  dayKey: z.string(),
  enabled: z.boolean(),
  start: z.string(),
  end: z.string(),
});

const arenaFormSchema = z.object({
  name: z
    .string()
    .min(1, "Manej adi gereklidir")
    .max(100, "Manej adi en fazla 100 karakter olabilir"),
  type: z.enum(["indoor", "outdoor", "mini", "round_pen"] as const),
  capacity: z.coerce
    .number()
    .int()
    .min(1, "Kapasite en az 1 olmalidir")
    .max(50, "Kapasite en fazla 50 olabilir"),
  surface: z.string().max(100).optional(),
  isActive: z.boolean().default(true),
  hasLighting: z.boolean().default(false),
  hasMirrors: z.boolean().default(false),
  dimensions: z.string().max(50).optional(),
  notes: z.string().max(1000).optional(),
  schedule: z.array(dayScheduleSchema),
  isAvailableForRental: z.boolean().default(false),
  rentalPricePerHour: z.coerce.number().min(0).optional().or(z.literal("")),
});

type ArenaFormValues = z.infer<typeof arenaFormSchema>;

// -- Props --

interface ArenaFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  arena?: Arena | null;
  onSubmit: (data: ArenaFormValues) => void;
}

// -- Default schedule --

function getDefaultSchedule(): ArenaFormValues["schedule"] {
  return DAYS.map((day) => ({
    dayKey: day.key,
    enabled: day.key !== "sunday",
    start: "08:00",
    end: "18:00",
  }));
}

function arenaToSchedule(
  arena: Arena
): ArenaFormValues["schedule"] {
  // schedule array (UI format) veya workingHours object (legacy) destekle
  const raw = arena as Arena & {
    schedule?: Array<{ dayKey: string; enabled: boolean; start: string; end: string }>;
    workingHours?: Record<string, { start: string; end: string }>;
  };
  if (Array.isArray(raw.schedule) && raw.schedule.length > 0) {
    return DAYS.map((day) => {
      const entry = raw.schedule!.find((s) => s.dayKey === day.key);
      return {
        dayKey: day.key,
        enabled: entry?.enabled ?? false,
        start: entry?.start ?? "08:00",
        end: entry?.end ?? "18:00",
      };
    });
  }
  const workingHours = raw.workingHours;
  return DAYS.map((day) => {
    const hours = workingHours?.[day.key];
    return {
      dayKey: day.key,
      enabled: !!hours,
      start: hours?.start ?? "08:00",
      end: hours?.end ?? "18:00",
    };
  });
}

// -- Animations --

const formItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.3, ease: "easeOut" },
  }),
};

// -- Component --

export function ArenaFormDialog({
  open,
  onOpenChange,
  arena,
  onSubmit,
}: ArenaFormDialogProps) {
  const isEditing = !!arena;

  const defaultValues = useMemo<ArenaFormValues>(() => {
    if (arena) {
      return {
        name: arena.name,
        type: arena.type,
        capacity: arena.capacity,
        surface: arena.surface ?? "",
        isActive: arena.isActive,
        hasLighting: arena.hasLighting,
        hasMirrors: arena.hasMirrors,
        dimensions: arena.dimensions ?? "",
        notes: arena.notes ?? "",
        schedule: arenaToSchedule(arena),
        isAvailableForRental: arena.isAvailableForRental ?? false,
        rentalPricePerHour: arena.rentalPricePerHour ?? "",
      };
    }
    return {
      name: "",
      type: "indoor" as ArenaType,
      capacity: 8,
      surface: "",
      isActive: true,
      hasLighting: false,
      hasMirrors: false,
      dimensions: "",
      notes: "",
      schedule: getDefaultSchedule(),
      isAvailableForRental: false,
      rentalPricePerHour: "",
    };
  }, [arena]);

  const form = useForm<ArenaFormValues>({
    resolver: zodResolver(arenaFormSchema),
    defaultValues,
  });

  const { fields } = useFieldArray({
    control: form.control,
    name: "schedule",
  });

  const isAvailableForRental = form.watch("isAvailableForRental");

  useEffect(() => {
    if (open) {
      form.reset(defaultValues);
    }
  }, [open, defaultValues, form]);

  function handleApplyToAll() {
    const mondaySchedule = form.getValues("schedule.0");
    const currentSchedule = form.getValues("schedule");
    const updated = currentSchedule.map((item, idx) => {
      if (idx === 0) return item;
      return {
        ...item,
        enabled: mondaySchedule.enabled,
        start: mondaySchedule.start,
        end: mondaySchedule.end,
      };
    });
    form.setValue("schedule", updated, { shouldDirty: true });
  }

  function handleFormSubmit(data: ArenaFormValues) {
    onSubmit(data);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Manej Bilgilerini Duzenle" : "Yeni Manej Ekle"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Manej bilgilerini guncelleyebilirsiniz."
              : "Yeni bir manej eklemek icin asagidaki formu doldurunuz."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleFormSubmit)}
            className="space-y-6"
          >
            {/* --- Basic Info --- */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <motion.div
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
                custom={0}
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ad</FormLabel>
                      <FormControl>
                        <Input placeholder="Ornek: Ana Manej" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
                custom={1}
              >
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tur</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Tur seciniz" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {ARENA_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {ARENA_TYPE_LABELS[t]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
                custom={2}
              >
                <FormField
                  control={form.control}
                  name="capacity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kapasite</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={50}
                          placeholder="8"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
                custom={3}
              >
                <FormField
                  control={form.control}
                  name="surface"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Zemin</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Ornek: Kum, Cim, Sentetik"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                variants={formItemVariants}
                initial="hidden"
                animate="visible"
                custom={4}
              >
                <FormField
                  control={form.control}
                  name="dimensions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Boyutlar</FormLabel>
                      <FormControl>
                        <Input placeholder="Ornek: 60x20m" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>
            </div>

            {/* --- Toggles --- */}
            <motion.div
              variants={formItemVariants}
              initial="hidden"
              animate="visible"
              custom={5}
              className="flex flex-wrap gap-6"
            >
              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormControl>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={field.value}
                        onClick={() => field.onChange(!field.value)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          field.value ? "bg-primary" : "bg-muted"
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out",
                            field.value ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">
                      Aktif
                    </FormLabel>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="hasLighting"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormControl>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={field.value}
                        onClick={() => field.onChange(!field.value)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          field.value ? "bg-primary" : "bg-muted"
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out",
                            field.value ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">
                      Aydinlatma
                    </FormLabel>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="hasMirrors"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormControl>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={field.value}
                        onClick={() => field.onChange(!field.value)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          field.value ? "bg-primary" : "bg-muted"
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out",
                            field.value ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">
                      Aynalar
                    </FormLabel>
                  </FormItem>
                )}
              />
            </motion.div>

            {/* --- Working Hours --- */}
            <motion.div
              variants={formItemVariants}
              initial="hidden"
              animate="visible"
              custom={6}
              className="space-y-3"
            >
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Calisma Saatleri
                </Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleApplyToAll}
                  className="text-xs"
                >
                  <Copy className="h-3 w-3 mr-1" />
                  Tum Gunlere Uygula
                </Button>
              </div>

              <div className="rounded-lg border bg-card">
                <AnimatePresence>
                  {fields.map((field, index) => {
                    const dayInfo = DAYS[index];
                    const isEnabled = form.watch(`schedule.${index}.enabled`);

                    return (
                      <motion.div
                        key={field.id}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.03, duration: 0.2 }}
                        className={cn(
                          "flex items-center gap-3 px-4 py-2.5",
                          index !== DAYS.length - 1 && "border-b"
                        )}
                      >
                        {/* Day toggle */}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isEnabled}
                          onClick={() =>
                            form.setValue(
                              `schedule.${index}.enabled`,
                              !isEnabled,
                              { shouldDirty: true }
                            )
                          }
                          className={cn(
                            "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                            isEnabled ? "bg-primary" : "bg-muted"
                          )}
                        >
                          <span
                            className={cn(
                              "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out",
                              isEnabled ? "translate-x-4" : "translate-x-0"
                            )}
                          />
                        </button>

                        {/* Day name */}
                        <span
                          className={cn(
                            "w-24 text-sm font-medium",
                            !isEnabled && "text-muted-foreground"
                          )}
                        >
                          {dayInfo.label}
                        </span>

                        {/* Time inputs */}
                        <div
                          className={cn(
                            "flex items-center gap-2 flex-1",
                            !isEnabled && "opacity-40 pointer-events-none"
                          )}
                        >
                          <Input
                            type="time"
                            className="h-8 w-28 text-xs"
                            {...form.register(`schedule.${index}.start`)}
                          />
                          <span className="text-xs text-muted-foreground">-</span>
                          <Input
                            type="time"
                            className="h-8 w-28 text-xs"
                            {...form.register(`schedule.${index}.end`)}
                          />
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </motion.div>

            {/* --- Notes --- */}
            <motion.div
              variants={formItemVariants}
              initial="hidden"
              animate="visible"
              custom={7}
            >
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notlar</FormLabel>
                    <FormControl>
                      <textarea
                        className={cn(
                          "flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                        )}
                        placeholder="Ek bilgiler..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            {/* --- Manej Kiralama --- */}
            <motion.div
              variants={formItemVariants}
              initial="hidden"
              animate="visible"
              custom={8}
              className="space-y-3"
            >
              <Label className="text-sm font-semibold flex items-center gap-2">
                <Banknote className="h-4 w-4" />
                Manej Kiralama
              </Label>

              <FormField
                control={form.control}
                name="isAvailableForRental"
                render={({ field }) => (
                  <FormItem className="flex items-center gap-2">
                    <FormControl>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={field.value}
                        onClick={() => field.onChange(!field.value)}
                        className={cn(
                          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          field.value ? "bg-primary" : "bg-muted"
                        )}
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-background shadow-lg ring-0 transition duration-200 ease-in-out",
                            field.value ? "translate-x-5" : "translate-x-0"
                          )}
                        />
                      </button>
                    </FormControl>
                    <FormLabel className="!mt-0 cursor-pointer">
                      Kiralamaya Acik
                    </FormLabel>
                  </FormItem>
                )}
              />

              <AnimatePresence>
                {isAvailableForRental && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <FormField
                      control={form.control}
                      name="rentalPricePerHour"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Saatlik Kiralama Ucreti (TL)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min={0}
                              placeholder="1000"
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
            </motion.div>

            {/* --- Footer --- */}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Iptal
              </Button>
              <motion.div whileTap={{ scale: 0.97 }}>
                <Button type="submit">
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
