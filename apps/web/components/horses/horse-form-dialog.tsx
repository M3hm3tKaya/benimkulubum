"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Save, X, Upload, Image as ImageIcon } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  HORSE_GENDER_LABELS,
  HORSE_GENDERS,
  RIDER_LEVEL_LABELS,
  RIDER_LEVELS,
} from "@benimkulubum/shared";
import type { Horse, HorseGender, RiderLevel } from "@benimkulubum/shared";

// ---- Form Schema ----

const horseFormSchema = z.object({
  name: z.string().min(2, "At adi en az 2 karakter olmalidir"),
  breed: z.string().min(2, "Irk en az 2 karakter olmalidir"),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["stallion", "mare", "gelding"] as const),
  color: z.string().optional(),
  height: z.coerce.number().min(0).optional().or(z.literal("")),
  weight: z.coerce.number().min(0).optional().or(z.literal("")),
  bodyCondScore: z.string().optional(),
  microchipNumber: z.string().optional(),
  level: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"] as const),
  isClubOwned: z.boolean(),
  maxDailyLessons: z.coerce.number().min(1).max(10).optional().or(z.literal("")),
  maxDailyWorkMinutes: z.coerce.number().min(0).optional().or(z.literal("")),
  notes: z.string().optional(),
  isAvailableForRental: z.boolean().default(false),
  rentalPricePerHour: z.coerce.number().min(0).optional().or(z.literal("")),
  rentalNotes: z.string().optional(),
});

export type HorseFormData = z.infer<typeof horseFormSchema>;

interface HorseFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  horse?: Horse;
  onSubmit: (data: HorseFormData) => void;
}

// ---- Stagger animation variants ----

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

export function HorseFormDialog({
  open,
  onOpenChange,
  horse,
  onSubmit,
}: HorseFormDialogProps) {
  const isEdit = !!horse;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  const form = useForm<HorseFormData>({
    resolver: zodResolver(horseFormSchema),
    defaultValues: {
      name: "",
      breed: "",
      dateOfBirth: "",
      gender: "gelding",
      color: "",
      height: "",
      weight: "",
      bodyCondScore: "",
      microchipNumber: "",
      level: "BEGINNER",
      isClubOwned: true,
      maxDailyLessons: "",
      maxDailyWorkMinutes: "",
      notes: "",
      isAvailableForRental: false,
      rentalPricePerHour: "",
      rentalNotes: "",
    },
  });

  const isAvailableForRental = form.watch("isAvailableForRental");

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      if (horse) {
        form.reset({
          name: horse.name,
          breed: horse.breed ?? "",
          dateOfBirth: horse.dateOfBirth
            ? new Date(horse.dateOfBirth).toISOString().split("T")[0]
            : "",
          gender: horse.gender,
          color: horse.color ?? "",
          height: horse.height ?? "",
          weight: horse.weight ?? "",
          bodyCondScore: "",
          microchipNumber: horse.microchipNumber ?? "",
          level: horse.level,
          isClubOwned: !horse.ownerId,
          maxDailyLessons: horse.maxDailyLessons ?? "",
          maxDailyWorkMinutes: horse.maxDailyWorkMinutes ?? "",
          notes: horse.notes ?? "",
          isAvailableForRental: horse.isAvailableForRental ?? false,
          rentalPricePerHour: horse.rentalPricePerHour ?? "",
          rentalNotes: horse.rentalNotes ?? "",
        });
        setPhotoPreview(horse.photoURL ?? null);
      } else {
        form.reset({
          name: "",
          breed: "",
          dateOfBirth: "",
          gender: "gelding",
          color: "",
          height: "",
          weight: "",
          bodyCondScore: "",
          microchipNumber: "",
          level: "BEGINNER",
          isClubOwned: true,
          maxDailyLessons: "",
          maxDailyWorkMinutes: "",
          notes: "",
          isAvailableForRental: false,
          rentalPricePerHour: "",
          rentalNotes: "",
        });
        setPhotoPreview(null);
      }
    }
  }, [open, horse, form]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (data: HorseFormData) => {
    onSubmit(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "At Bilgilerini Duzenle" : "Yeni At Ekle"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "At bilgilerini guncellemek icin formu duzenleyin."
              : "Yeni bir at eklemek icin asagidaki formu doldurun."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
            {/* Photo Upload */}
            <motion.div
              custom={0}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <Label className="text-sm font-medium">Fotograf</Label>
              <div
                className={cn(
                  "mt-2 flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/50",
                  photoPreview ? "border-primary/30" : "border-muted-foreground/25"
                )}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <AnimatePresence mode="wait">
                  {photoPreview ? (
                    <motion.div
                      key="preview"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="relative"
                    >
                      <img
                        src={photoPreview}
                        alt="At fotografi"
                        className="h-32 w-32 rounded-lg object-cover"
                      />
                      <button
                        type="button"
                        className="absolute -right-2 -top-2 rounded-full bg-destructive p-1 text-destructive-foreground shadow-sm hover:bg-destructive/90"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPhotoPreview(null);
                          if (fileInputRef.current) {
                            fileInputRef.current.value = "";
                          }
                        }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="placeholder"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-2 text-muted-foreground"
                    >
                      <Upload className="h-8 w-8" />
                      <p className="text-sm">
                        Fotograf yuklemek icin tiklayin
                      </p>
                      <p className="text-xs text-muted-foreground/70">
                        PNG, JPG - Maks 5MB
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>

            <Separator />

            {/* Section: Temel Bilgiler */}
            <motion.div
              custom={1}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Temel Bilgiler
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ad *</FormLabel>
                      <FormControl>
                        <Input placeholder="At adi" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="breed"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Irk *</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: Arap, Ingiliz" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <FormField
                  control={form.control}
                  name="dateOfBirth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dogum Tarihi</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gender"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cinsiyet</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Cinsiyet seciniz" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {HORSE_GENDERS.map((g) => (
                            <SelectItem key={g} value={g}>
                              {HORSE_GENDER_LABELS[g]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mt-4">
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Renk</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: Doru, Kir, Siyah" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </motion.div>

            <Separator />

            {/* Section: Fiziksel Ozellikler */}
            <motion.div
              custom={2}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Fiziksel Ozellikler
              </h3>
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="height"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Boy (cm)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="160"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="weight"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Kilo (kg)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="500"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="bodyCondScore"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>VKS (1-9)</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value ?? ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Sec" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Array.from({ length: 9 }, (_, i) => i + 1).map(
                            (score) => (
                              <SelectItem key={score} value={String(score)}>
                                {score}
                              </SelectItem>
                            )
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </motion.div>

            <Separator />

            {/* Section: Diger */}
            <motion.div
              custom={3}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Diger Bilgiler
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="microchipNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Cip Numarasi</FormLabel>
                      <FormControl>
                        <Input placeholder="Mikrochip no" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="level"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Seviye</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Seviye seciniz" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {RIDER_LEVELS.map((level) => (
                            <SelectItem key={level} value={level}>
                              {RIDER_LEVEL_LABELS[level]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4 mt-4">
                <FormField
                  control={form.control}
                  name="maxDailyLessons"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maks Gunluk Ders</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="3"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="maxDailyWorkMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Maks Gunluk Calisma (dk)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="180"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mt-4">
                <FormField
                  control={form.control}
                  name="isClubOwned"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sahiplik</FormLabel>
                      <Select
                        onValueChange={(v) => field.onChange(v === "true")}
                        value={String(field.value)}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="true">Kulup Ati</SelectItem>
                          <SelectItem value="false">Pansiyon</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="mt-4">
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notlar</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="At hakkinda ek notlar..."
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </motion.div>

            <Separator />

            {/* Section: Kiralanma Profili */}
            <motion.div
              custom={4}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                Kiralanma Profili
              </h3>
              <FormField
                control={form.control}
                name="isAvailableForRental"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kiralamaya Acik</FormLabel>
                    <Select
                      onValueChange={(v) => field.onChange(v === "true")}
                      value={String(field.value)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="true">Acik</SelectItem>
                        <SelectItem value="false">Kapali</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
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
                    <div className="mt-4">
                      <FormField
                        control={form.control}
                        name="rentalPricePerHour"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Saatlik Kiralama Ucreti (TL)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="500"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="mt-4">
                      <FormField
                        control={form.control}
                        name="rentalNotes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Kiralama Kosullari/Notlar</FormLabel>
                            <FormControl>
                              <Textarea
                                placeholder="Kiralama ile ilgili kosullar ve notlar..."
                                rows={3}
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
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
                  Kaydet
                </Button>
              </motion.div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
