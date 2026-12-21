"use client";

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Pencil,
  Heart,
  Utensils,
  FileText,
  Info,
  Receipt,
  Loader2,
} from "lucide-react";
import { useClubDocument, useHealthRecords, useHorseDocuments, useBoardingInvoices, useFeedingPlans, useClubMutation } from "@/lib/hooks/use-club-data";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { HorseHealthTab } from "@/components/horses/horse-health-tab";
import { HorseFeedingTab } from "@/components/horses/horse-feeding-tab";
import { HorseDocumentsTab } from "@/components/horses/horse-documents-tab";
import { HorseBoardingTab } from "@/components/horses/horse-boarding-tab";
import { useToast } from "@/components/ui/use-toast";
import { HorseFormDialog, type HorseFormData } from "@/components/horses/horse-form-dialog";
import { cn } from "@/lib/utils";
import {
  HORSE_GENDER_LABELS,
  RIDER_LEVEL_LABELS,
  DEFAULT_APPOINTMENT_SETTINGS,
} from "@benimkulubum/shared";
import type { Horse, HorseGender, RiderLevel } from "@benimkulubum/shared";

// ---- Level Badge Color Map ----

const levelBadgeColors: Record<RiderLevel, string> = {
  BEGINNER: "bg-green-100 text-green-800 border-green-200",
  INTERMEDIATE: "bg-blue-100 text-blue-800 border-blue-200",
  ADVANCED: "bg-purple-100 text-purple-800 border-purple-200",
};

// ---- Info Row Component ----

function InfoRow({
  label,
  value,
  className,
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        {label}
      </span>
      <span className="text-sm font-medium">{value || "-"}</span>
    </div>
  );
}

// ---- Tab keys and labels ----

const TAB_ITEMS = [
  { key: "general", label: "Genel Bilgiler", icon: Info },
  { key: "health", label: "Saglik", icon: Heart },
  { key: "nutrition", label: "Beslenme", icon: Utensils },
  { key: "documents", label: "Belgeler", icon: FileText },
  { key: "boarding", label: "Pansiyon", icon: Receipt },
] as const;

export default function AdminHorseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("general");
  const [editDialogOpen, setEditDialogOpen] = useState(false);

  const horseId = params.id as string;

  const { data: rawHorse, loading: horseLoading } = useClubDocument<Record<string, unknown>>("horses", horseId);
  const { data: rawHealthRecords } = useHealthRecords();
  const { data: rawDocuments } = useHorseDocuments();
  const { data: rawInvoices } = useBoardingInvoices();
  const { data: rawFeeding } = useFeedingPlans();
  const { updateItem: updateHorse } = useClubMutation("horses");

  const horse = useMemo(() => {
    if (!rawHorse) return null;
    return {
      id: rawHorse.id as string,
      name: (rawHorse.name as string) ?? "",
      breed: (rawHorse.breed as string) ?? "",
      age: (rawHorse.age as number) ?? 0,
      gender: (rawHorse.gender as string) ?? "",
      color: (rawHorse.color as string) ?? "",
      dateOfBirth: rawHorse.dateOfBirth ? ((rawHorse.dateOfBirth as any).toDate?.() ?? new Date(rawHorse.dateOfBirth as string)) : null,
      microchipId: (rawHorse.microchipId as string) ?? "",
      height: (rawHorse.height as number) ?? 0,
      weight: (rawHorse.weight as number) ?? 0,
      level: (rawHorse.level as string) ?? "",
      ownership: (rawHorse.ownership as string) ?? "CLUB",
      ownerId: (rawHorse.ownerId as string) ?? "",
      notes: (rawHorse.notes as string) ?? "",
      isActive: (rawHorse.isActive as boolean) ?? true,
      photoUrl: (rawHorse.photoUrl as string) ?? "",
      bodyConditionScore: (rawHorse.bodyConditionScore as number) ?? 0,
      maxWorkloadHours: (rawHorse.maxWorkloadHours as number) ?? 0,
    };
  }, [rawHorse]);

  const healthRecords = useMemo(() =>
    rawHealthRecords.filter((r) => (r.horseId as string) === horseId).map((r) => ({
      id: r.id as string,
      type: (r.type as string) ?? "",
      date: r.date ? ((r.date as any).toDate?.() ?? new Date(r.date as string)) : new Date(),
      description: (r.description as string) ?? "",
      vetName: (r.vetName as string) ?? "",
      cost: (r.cost as number) ?? 0,
      nextDueDate: r.nextDueDate ? ((r.nextDueDate as any).toDate?.() ?? new Date(r.nextDueDate as string)) : null,
    })),
  [rawHealthRecords, horseId]);

  const documents = useMemo(() =>
    rawDocuments.filter((d) => (d.horseId as string) === horseId).map((d) => ({
      id: d.id as string,
      name: (d.name as string) ?? "",
      type: (d.type as string) ?? "",
      url: (d.url as string) ?? "",
      uploadedAt: d.uploadedAt ? ((d.uploadedAt as any).toDate?.() ?? new Date(d.uploadedAt as string)) : new Date(),
    })),
  [rawDocuments, horseId]);

  const invoices = useMemo(() =>
    rawInvoices.filter((i) => (i.horseId as string) === horseId).map((i) => ({
      id: i.id as string,
      month: (i.month as string) ?? "",
      totalAmount: (i.totalAmount as number) ?? 0,
      status: (i.status as string) ?? "PENDING",
      items: (i.items as any[]) ?? [],
    })),
  [rawInvoices, horseId]);

  const feedingPlan = useMemo(() => {
    const plan = rawFeeding.find((f) => (f.horseId as string) === horseId);
    if (!plan) return null;
    return {
      id: plan.id as string,
      meals: (plan.meals as any[]) ?? [],
      supplements: (plan.supplements as any[]) ?? [],
      specialInstructions: (plan.specialInstructions as string) ?? "",
    };
  }, [rawFeeding, horseId]);

  if (horseLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!horse) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h2 className="text-xl font-semibold">At bulunamadi</h2>
        <p className="text-muted-foreground">Bu ID ile kayitli at yok.</p>
      </div>
    );
  }

  const initials = horse.name.substring(0, 2).toUpperCase();

  const handleEditSubmit = async (data: HorseFormData) => {
    try {
      await updateHorse(horseId, {
        name: data.name,
        breed: data.breed,
        gender: data.gender,
        color: data.color || undefined,
        dateOfBirth: data.dateOfBirth || undefined,
        microchipNumber: data.microchipNumber || undefined,
        height: data.height || undefined,
        weight: data.weight || undefined,
        level: data.level,
        isClubOwned: data.isClubOwned,
        bodyCondScore: data.bodyCondScore || undefined,
        notes: data.notes || undefined,
        maxDailyWorkMinutes: data.maxDailyWorkMinutes || undefined,
        maxDailyLessons: data.maxDailyLessons || undefined,
      });
      toast({
        title: "At guncellendi",
        description: `${data.name} bilgileri basariyla guncellendi.`,
      });
    } catch (err) {
      console.error("Horse update error:", err);
      toast({
        title: "Hata",
        description: "At bilgileri guncellenirken hata olustu.",
        variant: "destructive",
      });
    }
    setEditDialogOpen(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Back button + Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <motion.div whileTap={{ scale: 0.9 }}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push("/admin/horses")}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </motion.div>

          <div className="flex items-center gap-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <Avatar className="h-20 w-20">
                {horse.photoUrl && (
                  <AvatarImage src={horse.photoUrl} alt={horse.name} />
                )}
                <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </motion.div>

            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold">{horse.name}</h1>
                <Badge
                  variant="outline"
                  className={cn("font-medium", levelBadgeColors[horse.level as RiderLevel])}
                >
                  {RIDER_LEVEL_LABELS[horse.level as RiderLevel]}
                </Badge>
              </div>
              <p className="text-muted-foreground mt-1">
                {horse.breed} - {HORSE_GENDER_LABELS[horse.gender as HorseGender]} -{" "}
                {horse.age} yas
              </p>
            </div>
          </div>
        </div>

        <motion.div whileTap={{ scale: 0.95 }}>
          <Button variant="outline" onClick={() => setEditDialogOpen(true)}>
            <Pencil className="mr-2 h-4 w-4" />
            Duzenle
          </Button>
        </motion.div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="relative">
          {TAB_ITEMS.map((tab) => (
            <TabsTrigger
              key={tab.key}
              value={tab.key}
              className="relative z-10 flex items-center gap-1.5"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {activeTab === tab.key && (
                <motion.div
                  layoutId="horse-tab-indicator"
                  className="absolute inset-0 rounded-sm bg-background shadow-sm"
                  style={{ zIndex: -1 }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 30,
                  }}
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Genel Bilgiler Tab */}
        <TabsContent value="general">
          <AnimatePresence mode="wait">
            <motion.div
              key="general"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="grid gap-4 md:grid-cols-2 mt-4"
            >
              {/* Temel Bilgiler Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Temel Bilgiler</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <InfoRow label="Ad" value={horse.name} />
                    <InfoRow label="Irk" value={horse.breed} />
                    <InfoRow label="Yas" value={`${horse.age} yas`} />
                    <InfoRow
                      label="Cinsiyet"
                      value={HORSE_GENDER_LABELS[horse.gender as HorseGender]}
                    />
                    <InfoRow label="Renk" value={horse.color} />
                    <InfoRow
                      label="Dogum Tarihi"
                      value={
                        horse.dateOfBirth
                          ? horse.dateOfBirth.toLocaleDateString("tr-TR")
                          : undefined
                      }
                    />
                    <InfoRow
                      label="Cip Numarasi"
                      value={horse.microchipId}
                    />
                    <InfoRow
                      label="Seviye"
                      value={
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-medium w-fit",
                            levelBadgeColors[horse.level as RiderLevel]
                          )}
                        >
                          {RIDER_LEVEL_LABELS[horse.level as RiderLevel]}
                        </Badge>
                      }
                    />
                  </CardContent>
                </Card>
              </motion.div>

              {/* Fiziksel Ozellikler Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Fiziksel Ozellikler
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <InfoRow
                      label="Boy"
                      value={horse.height ? `${horse.height} cm` : undefined}
                    />
                    <InfoRow
                      label="Kilo"
                      value={horse.weight ? `${horse.weight} kg` : undefined}
                    />
                    <InfoRow
                      label="Vucut Kondisyon Skoru"
                      value={
                        horse.bodyConditionScore
                          ? `${horse.bodyConditionScore} / 9`
                          : undefined
                      }
                    />
                  </CardContent>
                </Card>
              </motion.div>

              {/* Sahiplik & Calisma Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">
                      Sahiplik ve Calisma
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <InfoRow
                      label="Sahiplik"
                      value={
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-medium w-fit",
                            horse.ownership === "CLUB"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                              : "bg-orange-100 text-orange-800 border-orange-200"
                          )}
                        >
                          {horse.ownership === "CLUB" ? "Kulup Ati" : "Pansiyon"}
                        </Badge>
                      }
                    />
                    {horse.ownership !== "CLUB" && horse.ownerId && (
                      <InfoRow label="Sahip ID" value={horse.ownerId} />
                    )}
                    <InfoRow
                      label="Maks Calisma"
                      value={horse.maxWorkloadHours ? `${horse.maxWorkloadHours} saat` : undefined}
                    />
                  </CardContent>
                </Card>
              </motion.div>

              {/* Notlar Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Notlar</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {horse.notes || "Not bulunmamaktadir."}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </TabsContent>

        {/* Saglik Tab */}
        <TabsContent value="health">
          <motion.div
            key="health"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4"
          >
            <HorseHealthTab horseId={horse.id} />
          </motion.div>
        </TabsContent>

        {/* Beslenme Tab */}
        <TabsContent value="nutrition">
          <motion.div
            key="nutrition"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4"
          >
            <HorseFeedingTab horseId={horse.id} />
          </motion.div>
        </TabsContent>

        {/* Belgeler Tab */}
        <TabsContent value="documents">
          <motion.div
            key="documents"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4"
          >
            <HorseDocumentsTab horseId={horse.id} />
          </motion.div>
        </TabsContent>

        {/* Pansiyon Tab */}
        <TabsContent value="boarding">
          <motion.div
            key="boarding"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4"
          >
            <HorseBoardingTab
              horseId={horse.id}
              horseName={horse.name}
              isBoarder={horse.ownership !== "CLUB"}
            />
          </motion.div>
        </TabsContent>
      </Tabs>

      {/* Edit Dialog */}
      <HorseFormDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        horse={
          {
            ...horse,
            clubId: "club1",
            createdAt: new Date(),
            dateOfBirth: horse.dateOfBirth ?? undefined,
            maxDailyWorkMinutes: horse.maxWorkloadHours ? horse.maxWorkloadHours * 60 : DEFAULT_APPOINTMENT_SETTINGS.defaultMaxDailyWorkMinutes,
            maxDailyLessons: DEFAULT_APPOINTMENT_SETTINGS.defaultMaxDailyLessons,
          } as unknown as Horse
        }
        onSubmit={handleEditSubmit}
      />
    </motion.div>
  );
}
