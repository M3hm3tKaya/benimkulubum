"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Ticket,
  AlertTriangle,
  CalendarDays,
  Banknote,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Package,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { ProgressRing } from "@/components/member/progress-ring";
import { cn } from "@/lib/utils";
import { formatCurrency, LESSON_CATEGORY_LABELS } from "@benimkulubum/shared";
import type { LessonCategory } from "@benimkulubum/shared";
import { useAuth } from "@/lib/auth-context";
import { useLessonPackages, usePackageTemplates } from "@/lib/hooks/use-club-data";
import { useAppointmentSettings } from "@/lib/hooks/use-appointment-settings";
import { useUserMap } from "@/lib/hooks/use-entity-maps";

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000);
  }
  return null;
}

function formatDate(date: Date | null): string {
  if (!date) return "-";
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getDaysUntil(date: Date): number {
  const now = new Date();
  const diff = date.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

interface MappedPackage {
  id: string;
  totalLessons: number;
  usedLessons: number;
  remainingLessons: number;
  totalPrice: number;
  pricePerLesson: number;
  startDate: Date | null;
  expiryDate: Date | null;
  isActive: boolean;
  trainerName?: string;
  name?: string;
  notes?: string;
}

function getPackageStatus(
  pkg: MappedPackage
): { label: string; color: string } {
  if (pkg.isActive) return { label: "Aktif", color: "bg-green-100 text-green-800 border-green-200" };
  if (pkg.remainingLessons === 0)
    return { label: "Tamamlandı", color: "bg-blue-100 text-blue-800 border-blue-200" };
  return { label: "Süresi Dolmuş", color: "bg-red-100 text-red-800 border-red-200" };
}

function getProgressColor(remaining: number, total: number): string {
  const pct = total > 0 ? (remaining / total) * 100 : 0;
  if (pct > 50) return "bg-green-500";
  if (pct > 25) return "bg-yellow-500";
  return "bg-red-500";
}

function getProgressBgColor(remaining: number, total: number): string {
  const pct = total > 0 ? (remaining / total) * 100 : 0;
  if (pct > 50) return "bg-green-100";
  if (pct > 25) return "bg-yellow-100";
  return "bg-red-100";
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function MemberPackagesPage() {
  const { user, userData } = useAuth();
  const { data: allPackages, loading } = useLessonPackages();
  const { data: allTemplates } = usePackageTemplates();
  const { settings } = useAppointmentSettings();
  const userMap = useUserMap();

  const [historyExpanded, setHistoryExpanded] = useState(true);

  // Map Firestore data to our structure
  const myPackages: MappedPackage[] = useMemo(() => {
    if (!user?.uid && !userData?.id) return [];
    return allPackages
      .filter((p) => p.userId === user?.uid || p.userId === userData?.id)
      .map((p) => {
        const total = Number(p.totalLessons) || 0;
        const used = Number(p.usedLessons) || 0;
        return {
          id: p.id as string,
          totalLessons: total,
          usedLessons: used,
          remainingLessons: total - used,
          totalPrice: Number(p.price || p.totalPrice) || 0,
          pricePerLesson: total > 0 ? (Number(p.price || p.totalPrice) || 0) / total : 0,
          startDate: toDate(p.startDate),
          expiryDate: toDate(p.expiryDate),
          isActive: p.isActive === true,
          trainerName: userMap[(p.trainerId as string) || ""] || undefined,
          name: (p.name as string) || undefined,
          notes: (p.notes as string) || undefined,
        };
      });
  }, [allPackages, user?.uid, userData?.id, userMap]);

  // Aktif paket sablonlari (vitrin)
  const activeTemplates = useMemo(() => {
    return allTemplates
      .filter((t) => t.isActive === true)
      .map((t) => ({
        id: t.id as string,
        name: (t.name as string) || "",
        description: (t.description as string) || undefined,
        totalLessons: Number(t.totalLessons) || 0,
        price: Number(t.price) || 0,
        lessonCategory: (t.lessonCategory as LessonCategory) || undefined,
        validityDays: t.validityDays ? Number(t.validityDays) : undefined,
        sortOrder: Number(t.sortOrder) || 0,
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [allTemplates]);

  const activePackage = myPackages.find((p) => p.isActive);
  const pastPackages = myPackages
    .filter((p) => !p.isActive)
    .sort((a, b) => {
      const da = a.startDate?.getTime() ?? 0;
      const db = b.startDate?.getTime() ?? 0;
      return db - da;
    });

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={1} />
        <LoadingSkeleton variant="table" count={3} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-8"
    >
      {/* Page Title */}
      <motion.h1
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="text-2xl font-bold flex items-center gap-2"
      >
        <Ticket className="h-6 w-6" />
        Ders Paketlerim
      </motion.h1>

      {/* Active Package */}
      {activePackage ? (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.div variants={cardVariants}>
            <Card className="border-2 border-primary/30 shadow-lg">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <div className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
                    Aktif Paket
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    {activePackage.remainingLessons > 0 &&
                      activePackage.remainingLessons <= settings.packageLowThreshold && (
                        <Badge
                          variant="outline"
                          className="bg-amber-100 text-amber-800 border-amber-200"
                        >
                          <AlertTriangle className="mr-1 h-3 w-3" />
                          Dersleriniz azaliyor
                        </Badge>
                      )}
                    <Badge
                      variant="outline"
                      className="bg-green-100 text-green-800 border-green-200"
                    >
                      Aktif
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
                  {/* Progress Ring */}
                  <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2, type: "spring" }}
                    className="shrink-0"
                  >
                    <ProgressRing
                      used={activePackage.usedLessons}
                      total={activePackage.totalLessons}
                      size={140}
                      strokeWidth={12}
                    />
                  </motion.div>

                  {/* Package Details */}
                  <div className="flex-1 space-y-4 w-full">
                    <div>
                      <h3 className="text-xl font-bold">
                        {activePackage.name || `${activePackage.totalLessons} Ders Paketi`}
                      </h3>
                      {activePackage.trainerName && (
                        <p className="text-sm text-muted-foreground mt-0.5">
                          Antrenör: {activePackage.trainerName}
                        </p>
                      )}
                    </div>

                    {/* Stats Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="rounded-lg border p-3"
                      >
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          Kullanılan
                        </p>
                        <p className="text-lg font-bold mt-1">
                          {activePackage.usedLessons} / {activePackage.totalLessons}
                        </p>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                        className="rounded-lg border p-3"
                      >
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Kalan
                        </p>
                        <p className="text-lg font-bold mt-1">
                          {activePackage.remainingLessons} ders
                        </p>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="rounded-lg border p-3"
                      >
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Banknote className="h-3 w-3" />
                          Fiyat
                        </p>
                        <p className="text-lg font-bold mt-1">
                          {activePackage.totalPrice.toLocaleString("tr-TR")} TL
                        </p>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.6 }}
                        className="rounded-lg border p-3"
                      >
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          Başlangıç
                        </p>
                        <p className="text-sm font-bold mt-1">
                          {formatDate(activePackage.startDate)}
                        </p>
                      </motion.div>
                    </div>

                    {/* Progress Bar */}
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.7 }}
                    >
                      <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                        <span>İlerleme</span>
                        <span>
                          %{activePackage.totalLessons > 0 ? Math.round(
                            (activePackage.usedLessons / activePackage.totalLessons) * 100
                          ) : 0}
                        </span>
                      </div>
                      <div
                        className={cn(
                          "h-3 rounded-full overflow-hidden",
                          getProgressBgColor(
                            activePackage.remainingLessons,
                            activePackage.totalLessons
                          )
                        )}
                      >
                        <motion.div
                          className={cn(
                            "h-full rounded-full",
                            getProgressColor(
                              activePackage.remainingLessons,
                              activePackage.totalLessons
                            )
                          )}
                          initial={{ width: 0 }}
                          animate={{
                            width: `${activePackage.totalLessons > 0 ? (activePackage.usedLessons / activePackage.totalLessons) * 100 : 0}%`,
                          }}
                          transition={{ duration: 1, ease: "easeOut", delay: 0.8 }}
                        />
                      </div>
                    </motion.div>

                    {/* Expiry Warning */}
                    {activePackage.expiryDate && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.9 }}
                        className="flex items-center gap-2 text-sm"
                      >
                        <CalendarDays className="h-4 w-4 text-muted-foreground" />
                        <span className="text-muted-foreground">
                          Bitiş Tarihi: {formatDate(activePackage.expiryDate)}
                        </span>
                        {getDaysUntil(activePackage.expiryDate) <= 30 &&
                          getDaysUntil(activePackage.expiryDate) > 0 && (
                            <Badge
                              variant="outline"
                              className="bg-orange-100 text-orange-800 border-orange-200 text-xs"
                            >
                              {getDaysUntil(activePackage.expiryDate)} gün kaldı
                            </Badge>
                          )}
                      </motion.div>
                    )}
                  </div>
                </div>

                {/* Remaining Lessons Warning */}
                {activePackage.remainingLessons > 0 &&
                  activePackage.remainingLessons <= settings.packageLowThreshold && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 1 }}
                      className="mt-4 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3"
                    >
                      <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
                      <p className="text-sm font-medium text-amber-800">
                        Dersleriniz azaliyor! Son {activePackage.remainingLessons} dersiniz
                        kaldi. Yeni paket almak icin kulup yonetimi ile iletisime geciniz.
                      </p>
                    </motion.div>
                  )}

                {/* Package Finished Banner */}
                {activePackage.remainingLessons === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1 }}
                    className="mt-4 flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-3"
                  >
                    <XCircle className="h-5 w-5 text-red-600 shrink-0" />
                    <p className="text-sm font-medium text-red-800">
                      Paketiniz bitti - yenilemek icin kulup ile iletisime gecin.
                    </p>
                  </motion.div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      ) : (
        <EmptyState
          icon={Ticket}
          title="Aktif Paket Yok"
          description="Aktif ders paketiniz bulunmamaktadır. Yeni paket almak için yönetim ile iletişime geçiniz."
        />
      )}

      {/* Package History */}
      {pastPackages.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <button
            onClick={() => setHistoryExpanded(!historyExpanded)}
            className="flex items-center gap-2 mb-4 text-lg font-semibold hover:text-primary transition-colors"
          >
            Paket Geçmişi
            {historyExpanded ? (
              <ChevronUp className="h-5 w-5" />
            ) : (
              <ChevronDown className="h-5 w-5" />
            )}
          </button>

          <AnimatePresence>
            {historyExpanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-3 overflow-hidden"
              >
                {pastPackages.map((pkg, index) => {
                  const status = getPackageStatus(pkg);
                  return (
                    <motion.div
                      key={pkg.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Card className="border-muted">
                        <CardContent className="p-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-4">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted/50">
                                {pkg.remainingLessons === 0 ? (
                                  <CheckCircle2 className="h-5 w-5 text-blue-500" />
                                ) : (
                                  <XCircle className="h-5 w-5 text-red-500" />
                                )}
                              </div>
                              <div>
                                <p className="font-medium">
                                  {pkg.name || `${pkg.totalLessons} Ders Paketi`}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatDate(pkg.startDate)} - {formatDate(pkg.expiryDate)}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-4 text-sm">
                              <div className="text-right">
                                <p className="text-muted-foreground text-xs">Kullanılan</p>
                                <p className="font-medium">
                                  {pkg.usedLessons} / {pkg.totalLessons}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-muted-foreground text-xs">Fiyat</p>
                                <p className="font-medium">
                                  {pkg.totalPrice.toLocaleString("tr-TR")} TL
                                </p>
                              </div>
                              <Badge
                                variant="outline"
                                className={cn("font-medium", status.color)}
                              >
                                {status.label}
                              </Badge>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Package Templates Showcase */}
      {activeTemplates.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="space-y-4"
        >
          <div>
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Package className="h-5 w-5" />
              Paket Secenekleri
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Yeni paket satin almak icin kulup yonetimi ile iletisime geciniz.
            </p>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {activeTemplates.map((template) => (
              <motion.div key={template.id} variants={cardVariants}>
                <Card className="h-full hover:shadow-md transition-shadow">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">{template.name}</CardTitle>
                      {template.lessonCategory && (
                        <Badge
                          variant="outline"
                          className="bg-blue-100 text-blue-800 border-blue-200 text-xs shrink-0"
                        >
                          {LESSON_CATEGORY_LABELS[template.lessonCategory]}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {template.description && (
                      <p className="text-xs text-muted-foreground">
                        {template.description}
                      </p>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Ticket className="h-4 w-4" />
                        {template.totalLessons} ders
                      </span>
                      <span className="text-lg font-bold text-primary">
                        {formatCurrency(template.price)}
                      </span>
                    </div>
                    {template.validityDays && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {template.validityDays} gun gecerli
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      )}
    </motion.div>
  );
}
