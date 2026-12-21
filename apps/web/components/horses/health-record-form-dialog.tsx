"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { Save, Upload, X, FileText } from "lucide-react";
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
import { cn } from "@/lib/utils";
import {
  HEALTH_RECORD_TYPE_LABELS,
  HEALTH_RECORD_TYPES,
} from "@benimkulubum/shared";
import type { HealthRecord, HealthRecordType } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Zod schema
// ---------------------------------------------------------------------------

const healthRecordFormSchema = z.object({
  type: z.enum([
    "vaccination",
    "vet_visit",
    "farrier",
    "dental",
    "injury",
    "parasite",
  ] as const, {
    required_error: "Tur secimi zorunludur",
  }),
  date: z.string().min(1, "Tarih zorunludur"),
  title: z.string().min(2, "Baslik en az 2 karakter olmalidir"),
  description: z.string().optional(),
  veterinarian: z.string().optional(),
  clinic: z.string().optional(),
  cost: z.coerce.number().min(0).optional().or(z.literal("")),
  nextDueDate: z.string().optional(),
});

export type HealthRecordFormData = z.infer<typeof healthRecordFormSchema>;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface HealthRecordFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  horseId: string;
  record?: HealthRecord;
  onSubmit: (data: HealthRecordFormData) => void;
}

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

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
// Component
// ---------------------------------------------------------------------------

export function HealthRecordFormDialog({
  open,
  onOpenChange,
  horseId,
  record,
  onSubmit,
}: HealthRecordFormDialogProps) {
  const isEdit = !!record;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const form = useForm<HealthRecordFormData>({
    resolver: zodResolver(healthRecordFormSchema),
    defaultValues: {
      type: "vaccination",
      date: "",
      title: "",
      description: "",
      veterinarian: "",
      clinic: "",
      cost: "",
      nextDueDate: "",
    },
  });

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      if (record) {
        form.reset({
          type: record.type,
          date: record.date
            ? new Date(record.date).toISOString().split("T")[0]
            : "",
          title: record.title ?? "",
          description: record.description ?? "",
          veterinarian: record.veterinarian ?? "",
          clinic: record.clinic ?? "",
          cost: record.cost ?? "",
          nextDueDate: record.nextDueDate
            ? new Date(record.nextDueDate).toISOString().split("T")[0]
            : "",
        });
        setSelectedFiles([]);
      } else {
        form.reset({
          type: "vaccination",
          date: new Date().toISOString().split("T")[0],
          title: "",
          description: "",
          veterinarian: "",
          clinic: "",
          cost: "",
          nextDueDate: "",
        });
        setSelectedFiles([]);
      }
    }
  }, [open, record, form]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    setSelectedFiles((prev) => [...prev, ...files]);
    // Reset input so the same file can be picked again
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (data: HealthRecordFormData) => {
    onSubmit(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Saglik Kaydini Duzenle" : "Yeni Saglik Kaydi"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Saglik kaydini guncellemek icin formu duzenleyin."
              : "Yeni bir saglik kaydi eklemek icin asagidaki formu doldurun."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="space-y-5"
          >
            {/* Type & Date Row */}
            <motion.div
              custom={0}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-4"
            >
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tur *</FormLabel>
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
                        {HEALTH_RECORD_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {HEALTH_RECORD_TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tarih *</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            {/* Title */}
            <motion.div
              custom={1}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Baslik *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Orn: Yillik asi, Genel kontrol"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            {/* Description */}
            <motion.div
              custom={2}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Aciklama</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Detayli aciklama yaziniz..."
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            <Separator />

            {/* Veterinarian & Clinic */}
            <motion.div
              custom={3}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-4"
            >
              <FormField
                control={form.control}
                name="veterinarian"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Veteriner</FormLabel>
                    <FormControl>
                      <Input placeholder="Veteriner adi" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="clinic"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Klinik</FormLabel>
                    <FormControl>
                      <Input placeholder="Klinik adi" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            {/* Cost & Next Due Date */}
            <motion.div
              custom={4}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-4"
            >
              <FormField
                control={form.control}
                name="cost"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Maliyet (TRY)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="nextDueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sonraki Randevu Tarihi</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </motion.div>

            <Separator />

            {/* File Upload */}
            <motion.div
              custom={5}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <FormLabel className="text-sm font-medium">
                Dosya Yukleme
              </FormLabel>
              <div
                className={cn(
                  "mt-2 flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/50",
                  selectedFiles.length > 0
                    ? "border-primary/30"
                    : "border-muted-foreground/25"
                )}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <Upload className="h-8 w-8 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  Dosya yuklemek icin tiklayin
                </p>
                <p className="text-xs text-muted-foreground/70">
                  PDF, JPG, PNG, DOC - Birden fazla dosya secebilirsiniz
                </p>
              </div>

              {/* File list */}
              <AnimatePresence>
                {selectedFiles.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mt-3 space-y-2"
                  >
                    {selectedFiles.map((file, index) => (
                      <motion.div
                        key={`${file.name}-${index}`}
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -12 }}
                        transition={{ delay: index * 0.05 }}
                        className="flex items-center justify-between rounded-md border px-3 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="text-sm truncate">
                            {file.name}
                          </span>
                          <span className="text-xs text-muted-foreground shrink-0">
                            ({(file.size / 1024).toFixed(0)} KB)
                          </span>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 shrink-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeFile(index);
                          }}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Show existing attachments in edit mode */}
              {isEdit &&
                record?.attachments &&
                record.attachments.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs text-muted-foreground mb-1">
                      Mevcut dosyalar:
                    </p>
                    <div className="space-y-1">
                      {record.attachments.map((url, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 text-xs text-muted-foreground"
                        >
                          <FileText className="h-3 w-3" />
                          <span className="truncate">
                            Dosya {index + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
