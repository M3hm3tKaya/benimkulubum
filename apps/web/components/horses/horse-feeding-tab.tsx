"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Wheat,
  Plus,
  Edit,
  Clock,
  Scale,
  Banknote,
  CalendarDays,
  User,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useFeedingPlans, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { FeedingPlanDialog } from "./feeding-plan-dialog";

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

interface HorseFeedingTabProps {
  horseId: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

// ---------------------------------------------------------------------------
// Animation Variants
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

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

const tableRowVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: {
      delay: i * 0.05,
      duration: 0.25,
      ease: "easeOut",
    },
  }),
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HorseFeedingTab({ horseId }: HorseFeedingTabProps) {
  const { toast } = useToast();
  const { user, userData } = useAuth();
  const { data: rawPlans } = useFeedingPlans();
  const { addItem: addPlan, updateItem: updatePlan } = useClubMutation("feedingPlans");

  const activePlan = useMemo(() => {
    const plan = rawPlans.find((f) => (f.horseId as string) === horseId);
    if (!plan) return null;
    return {
      id: plan.id as string,
      horseId: plan.horseId as string,
      rations: ((plan.rations as any[]) ?? []).map((r: any) => ({
        feedType: r.feedType ?? "",
        brand: r.brand ?? "",
        amountKg: r.amountKg ?? 0,
        time: r.time ?? "",
        notes: r.notes,
        unitPrice: r.unitPrice,
      })),
      dailyTotalKg: (plan.dailyTotalKg as number) ?? 0,
      dailyCost: (plan.dailyCost as number) ?? 0,
      notes: (plan.notes as string) ?? undefined,
      isActive: (plan.isActive as boolean) ?? true,
      createdById: (plan.createdById as string) ?? "",
      createdAt: plan.createdAt ? ((plan.createdAt as any).toDate?.() ?? new Date(plan.createdAt as string)) : new Date(),
    } as FeedingPlan;
  }, [rawPlans, horseId]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // ---------------------------------------------------------------------------
  // Computed values from active plan
  // ---------------------------------------------------------------------------

  const totalKg =
    activePlan?.rations.reduce((sum, r) => sum + r.amountKg, 0) ?? 0;

  const dailyCost =
    activePlan?.rations.reduce(
      (sum, r) => sum + r.amountKg * (r.unitPrice ?? 0),
      0
    ) ?? 0;

  const monthlyCost = dailyCost * 30;

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  function handleOpenCreate() {
    setEditMode(false);
    setDialogOpen(true);
  }

  function handleOpenEdit() {
    setEditMode(true);
    setDialogOpen(true);
  }

  async function handleSubmit(data: {
    rations: {
      feedType: string;
      brand: string;
      amountKg: number;
      time: string;
      notes: string;
      unitPrice: number;
    }[];
    generalNotes: string;
  }) {
    const newRations: FeedingItem[] = data.rations.map((r) => ({
      feedType: r.feedType,
      brand: r.brand,
      amountKg: r.amountKg,
      time: r.time,
      notes: r.notes || undefined,
      unitPrice: r.unitPrice || undefined,
    }));

    const newTotalKg = newRations.reduce((sum, r) => sum + r.amountKg, 0);
    const newDailyCost = newRations.reduce(
      (sum, r) => sum + r.amountKg * (r.unitPrice ?? 0),
      0
    );

    setDialogOpen(false);

    toast({
      title: editMode ? "Plan guncellendi" : "Plan olusturuldu",
      description: editMode
        ? "Beslenme plani basariyla guncellendi."
        : "Yeni beslenme plani basariyla olusturuldu.",
    });

    try {
      if (editMode && activePlan) {
        await updatePlan(activePlan.id, {
          rations: newRations,
          dailyTotalKg: newTotalKg,
          dailyCost: newDailyCost,
          notes: data.generalNotes || undefined,
        });
      } else {
        await addPlan({
          horseId,
          rations: newRations,
          dailyTotalKg: newTotalKg,
          dailyCost: newDailyCost,
          notes: data.generalNotes || undefined,
          isActive: true,
          createdById: userData?.id || user?.uid,
        });
      }
    } catch (err) {
      console.error("Feeding plan save error:", err);
    }
  }

  // ---------------------------------------------------------------------------
  // Render: Empty State
  // ---------------------------------------------------------------------------

  if (!activePlan) {
    return (
      <div className="space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        >
          <Wheat className="h-14 w-14 mb-4 opacity-30" />
          <p className="text-base font-medium mb-1">
            Henuz beslenme plani olusturulmamis
          </p>
          <p className="text-sm mb-6">
            Bu at icin bir beslenme plani tanimlayarak baslayabilirsiniz.
          </p>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={handleOpenCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Yeni Plan Olustur
            </Button>
          </motion.div>
        </motion.div>

        <FeedingPlanDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onSubmit={handleSubmit}
        />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Render: Active Plan
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Plan Header Card */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <Wheat className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">
                      Aktif Beslenme Plani
                    </CardTitle>
                    <CardDescription className="flex items-center gap-3 mt-1">
                      <span className="flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(activePlan.createdAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5" />
                        {activePlan.createdById || "Bilinmiyor"}
                      </span>
                    </CardDescription>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-green-100 text-green-700 border-green-200">
                    Aktif
                  </Badge>
                  <motion.div whileTap={{ scale: 0.95 }}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleOpenEdit}
                    >
                      <Edit className="mr-1 h-4 w-4" />
                      Plani Duzenle
                    </Button>
                  </motion.div>
                  <motion.div whileTap={{ scale: 0.95 }}>
                    <Button size="sm" onClick={handleOpenCreate}>
                      <Plus className="mr-1 h-4 w-4" />
                      Yeni Plan Olustur
                    </Button>
                  </motion.div>
                </div>
              </div>
            </CardHeader>

            {/* Notes */}
            {activePlan.notes && (
              <CardContent className="pt-0 pb-4">
                <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3">
                  <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                  <p className="text-sm text-muted-foreground">
                    {activePlan.notes}
                  </p>
                </div>
              </CardContent>
            )}
          </Card>
        </motion.div>

        {/* Ration Table */}
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Rasyon Tablosu</CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Yem Turu</TableHead>
                      <TableHead>Marka</TableHead>
                      <TableHead className="text-right">Miktar (kg)</TableHead>
                      <TableHead>Saat</TableHead>
                      <TableHead>Notlar</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {activePlan.rations.map((ration, index) => (
                      <motion.tr
                        key={`${ration.feedType}-${ration.time}-${index}`}
                        custom={index}
                        variants={tableRowVariants}
                        initial="hidden"
                        animate="visible"
                        className="border-b transition-colors hover:bg-muted/50"
                      >
                        <TableCell className="font-medium">
                          {ration.feedType}
                        </TableCell>
                        <TableCell>{ration.brand}</TableCell>
                        <TableCell className="text-right font-mono">
                          {ration.amountKg.toFixed(1)}
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            {ration.time}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {ration.notes ?? "-"}
                        </TableCell>
                      </motion.tr>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Summary Cards */}
        <motion.div variants={itemVariants}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.2 }}
            >
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                      <Scale className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Gunluk Toplam
                      </p>
                      <p className="text-xl font-bold">
                        {totalKg.toFixed(1)} kg
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.2 }}
            >
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-700">
                      <Banknote className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Gunluk Maliyet
                      </p>
                      <p className="text-xl font-bold">
                        {dailyCost.toFixed(2)} TL
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              whileHover={{ scale: 1.02 }}
              transition={{ duration: 0.2 }}
            >
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
                      <Banknote className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Aylik Tahmini
                      </p>
                      <p className="text-xl font-bold">
                        {monthlyCost.toFixed(2)} TL
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>

      {/* Feeding Plan Dialog */}
      <FeedingPlanDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        plan={editMode ? activePlan : undefined}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
