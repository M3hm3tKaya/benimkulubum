"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  Info,
  Utensils,
  FileText,
  Receipt,
  Syringe,
  Stethoscope,
  Hammer,
  Scan,
  AlertTriangle,
  Bug,
  Paperclip,
  CalendarClock,
  Filter,
  Clock,
  Scale,
  Banknote,
  CalendarDays,
  User,
  Wheat,
  ExternalLink,
  Download,
  CheckCircle,
  XCircle,
  BookOpen,
  Plane,
  Shield,
  Calendar,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { StatusBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";
import {
  HORSE_GENDER_LABELS,
  RIDER_LEVEL_LABELS,
  HEALTH_RECORD_TYPE_LABELS,
  HEALTH_RECORD_TYPES,
} from "@benimkulubum/shared";
import type {
  HorseGender,
  RiderLevel,
  HealthRecordType,
  PaymentStatus,
} from "@benimkulubum/shared";
import { useAuth } from "@/lib/auth-context";
import {
  useHorses,
  useHealthRecords,
  useFeedingPlans,
  useHorseDocuments,
  useBoardingInvoices,
} from "@/lib/hooks/use-club-data";
import { useUserMap } from "@/lib/hooks/use-entity-maps";

// ============================================================================
// Types
// ============================================================================

interface MemberHorse {
  id: string;
  name: string;
  breed: string;
  age: number;
  gender: HorseGender;
  color: string;
  level: RiderLevel;
  photoURL?: string;
  microchipNumber?: string;
  height?: number;
  weight?: number;
  bodyCondScore?: number;
  maxDailyLessons: number;
  maxDailyWorkMinutes: number;
  paddockName?: string;
  notes?: string;
  dateOfBirth?: string;
}

interface MappedHealthRecord {
  id: string;
  type: HealthRecordType;
  date: Date;
  title: string;
  description?: string;
  veterinarian?: string;
  clinic?: string;
  cost?: number;
  nextDueDate?: Date;
  attachments: string[];
}

interface MappedFeedingItem {
  feedType: string;
  brand: string;
  amountKg: number;
  time: string;
  notes?: string;
  unitPrice?: number;
}

interface MappedFeedingPlan {
  id: string;
  rations: MappedFeedingItem[];
  notes?: string;
  createdAt: Date;
  creatorName: string;
}

type DocumentType = "passport" | "visa" | "health_cert" | "insurance";

interface MappedDocument {
  id: string;
  type: DocumentType;
  title: string;
  fileUrl: string;
  expiryDate?: Date;
  createdAt: Date;
}

interface MappedInvoice {
  id: string;
  month: string;
  baseFee: number;
  feedCost: number;
  vetCost: number;
  farrierCost: number;
  extraCost: number;
  totalAmount: number;
  notes?: string;
  status: PaymentStatus;
}

// ============================================================================
// Helpers
// ============================================================================

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000);
  }
  return null;
}

const levelBadgeColors: Record<RiderLevel, string> = {
  BEGINNER: "bg-green-100 text-green-800 border-green-200",
  INTERMEDIATE: "bg-blue-100 text-blue-800 border-blue-200",
  ADVANCED: "bg-purple-100 text-purple-800 border-purple-200",
};

const TURKISH_MONTHS: Record<string, string> = {
  "01": "Ocak",
  "02": "Şubat",
  "03": "Mart",
  "04": "Nisan",
  "05": "Mayıs",
  "06": "Haziran",
  "07": "Temmuz",
  "08": "Ağustos",
  "09": "Eylül",
  "10": "Ekim",
  "11": "Kasım",
  "12": "Aralık",
};

function formatMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  const monthName = TURKISH_MONTHS[m] ?? m;
  return `${monthName} ${year}`;
}

function formatDateTR(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatCost(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Health record icon & color maps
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

// Document type config
const DOCUMENT_TYPE_CONFIG: Record<
  DocumentType,
  { label: string; icon: LucideIcon; badgeClass: string }
> = {
  passport: { label: "Pasaport", icon: BookOpen, badgeClass: "bg-blue-100 text-blue-700 border-blue-200" },
  visa: { label: "Vize", icon: Plane, badgeClass: "bg-green-100 text-green-700 border-green-200" },
  health_cert: { label: "Sağlık Belgesi", icon: Heart, badgeClass: "bg-orange-100 text-orange-700 border-orange-200" },
  insurance: { label: "Sigorta", icon: Shield, badgeClass: "bg-purple-100 text-purple-700 border-purple-200" },
};

function getExpiryStatus(expiryDate?: Date): {
  label: string;
  color: string;
  icon: LucideIcon;
} {
  if (!expiryDate) {
    return { label: "Geçerli", color: "text-green-600", icon: CheckCircle };
  }
  const now = new Date();
  const diffMs = expiryDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { label: "Süresi dolmuş", color: "text-red-600", icon: XCircle };
  }
  if (diffDays <= 30) {
    return { label: "Yakında sona erecek", color: "text-orange-600", icon: AlertTriangle };
  }
  return { label: "Geçerli", color: "text-green-600", icon: CheckCircle };
}

function getDaysUntil(date: Date): number {
  const target = new Date(date);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

// ============================================================================
// Animation Variants
// ============================================================================

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: "easeOut" },
  },
};

const lineVariants = {
  hidden: { scaleY: 0 },
  visible: {
    scaleY: 1,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

const timelineCardVariants = {
  hidden: { opacity: 0, x: -24, scale: 0.95 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.35, ease: "easeOut" },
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

// ============================================================================
// Info Row Helper
// ============================================================================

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

// ============================================================================
// Tab Config
// ============================================================================

const MEMBER_TAB_ITEMS = [
  { key: "general", label: "Genel Bilgiler", icon: Info },
  { key: "health", label: "Sağlık", icon: Heart },
  { key: "nutrition", label: "Beslenme", icon: Utensils },
  { key: "documents", label: "Belgeler", icon: FileText },
  { key: "boarding", label: "Pansiyon Faturaları", icon: Receipt },
] as const;

// ============================================================================
// Sub-components: Read-only tabs
// ============================================================================

// -- Read-only Health Timeline --
function ReadOnlyHealthTimeline({ records }: { records: MappedHealthRecord[] }) {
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
      {/* Filter Only (no add button) */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center gap-3"
      >
        <Filter className="h-4 w-4 text-muted-foreground" />
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Tür seçin" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm Kayıtlar</SelectItem>
            {HEALTH_RECORD_TYPES.map((type) => (
              <SelectItem key={type} value={type}>
                {HEALTH_RECORD_TYPE_LABELS[type]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </motion.div>

      {/* Timeline */}
      {filteredRecords.length === 0 ? (
        <EmptyState
          icon={Stethoscope}
          title="Sağlık kaydı bulunamadı"
          description="Bu at için henüz sağlık kaydı eklenmemiş."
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
                  variants={timelineCardVariants}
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

                  {/* Record Card - Read Only (no edit/delete buttons) */}
                  <Card className="p-4">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                          colorClass
                        )}
                      >
                        <TypeIcon className="h-5 w-5" />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-sm">{record.title}</h4>
                          <Badge
                            variant="outline"
                            className={cn("text-xs", colorClass)}
                          >
                            {HEALTH_RECORD_TYPE_LABELS[record.type]}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTR(record.date)}
                        </p>
                        {record.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {record.description}
                          </p>
                        )}
                        <div className="flex items-center gap-4 flex-wrap mt-2">
                          {record.veterinarian && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Stethoscope className="h-3 w-3" />
                              <span>{record.veterinarian}</span>
                            </div>
                          )}
                          {record.cost != null && record.cost > 0 && (
                            <div className="text-xs font-medium text-muted-foreground">
                              {formatCost(record.cost)} TL
                            </div>
                          )}
                          {attachmentCount > 0 && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Paperclip className="h-3 w-3" />
                              <span>{attachmentCount} dosya</span>
                            </div>
                          )}
                        </div>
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
                              Sonraki: {formatDateTR(record.nextDueDate)}
                              {isOverdue && " (Geçmiş!)"}
                              {isApproaching && !isOverdue && ` (${daysUntilNext} gün kaldı)`}
                            </span>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      )}
    </div>
  );
}

// -- Read-only Feeding Plan --
function ReadOnlyFeedingPlan({ plan }: { plan: MappedFeedingPlan | null }) {
  if (!plan) {
    return (
      <EmptyState
        icon={Utensils}
        title="Beslenme planı bulunamadı"
        description="Bu at için henüz beslenme planı oluşturulmamış."
      />
    );
  }

  const totalKg = plan.rations.reduce((sum, r) => sum + r.amountKg, 0);
  const dailyCost = plan.rations.reduce(
    (sum, r) => sum + r.amountKg * (r.unitPrice ?? 0),
    0
  );
  const monthlyCost = dailyCost * 30;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Plan Header */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Wheat className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-lg">Aktif Beslenme Planı</CardTitle>
                <CardDescription className="flex items-center gap-3 mt-1">
                  <span className="flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDateTR(plan.createdAt)}
                  </span>
                  <span className="flex items-center gap-1">
                    <User className="h-3.5 w-3.5" />
                    {plan.creatorName}
                  </span>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          {plan.notes && (
            <CardContent className="pt-0 pb-4">
              <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3">
                <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                <p className="text-sm text-muted-foreground">{plan.notes}</p>
              </div>
            </CardContent>
          )}
        </Card>
      </motion.div>

      {/* Ration Table */}
      <motion.div variants={cardVariants}>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Rasyon Tablosu</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Yem Türü</TableHead>
                    <TableHead>Marka</TableHead>
                    <TableHead className="text-right">Miktar (kg)</TableHead>
                    <TableHead>Saat</TableHead>
                    <TableHead>Notlar</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plan.rations.map((ration, index) => (
                    <motion.tr
                      key={`${ration.feedType}-${ration.time}-${index}`}
                      custom={index}
                      variants={tableRowVariants}
                      initial="hidden"
                      animate="visible"
                      className="border-b transition-colors hover:bg-muted/50"
                    >
                      <TableCell className="font-medium">{ration.feedType}</TableCell>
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
      <motion.div variants={cardVariants}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <motion.div whileHover={{ scale: 1.02 }} transition={{ duration: 0.2 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                    <Scale className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Günlük Toplam</p>
                    <p className="text-xl font-bold">{totalKg.toFixed(1)} kg</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }} transition={{ duration: 0.2 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-700">
                    <Banknote className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Günlük Maliyet</p>
                    <p className="text-xl font-bold">{formatCost(dailyCost)} TL</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }} transition={{ duration: 0.2 }}>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 text-purple-700">
                    <Banknote className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Aylık Tahmini</p>
                    <p className="text-xl font-bold">{formatCost(monthlyCost)} TL</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// -- Read-only Documents --
function ReadOnlyDocuments({ documents }: { documents: MappedDocument[] }) {
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center gap-2"
      >
        <FileText className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Belgeler</h3>
        <Badge variant="secondary" className="ml-1">{documents.length}</Badge>
      </motion.div>

      {documents.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        >
          <FileText className="h-12 w-12 mb-4 opacity-40" />
          <p className="text-sm font-medium">Henüz belge eklenmemiş</p>
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {documents.map((doc) => {
            const typeConfig = DOCUMENT_TYPE_CONFIG[doc.type] || DOCUMENT_TYPE_CONFIG.passport;
            const expiryStatus = getExpiryStatus(doc.expiryDate);
            const TypeIcon = typeConfig.icon;
            const StatusIcon = expiryStatus.icon;

            return (
              <motion.div key={doc.id} variants={cardVariants}>
                <Card className="overflow-hidden hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                          typeConfig.badgeClass
                        )}
                      >
                        <TypeIcon className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold truncate">{doc.title}</h4>
                          <Badge
                            variant="outline"
                            className={cn("mt-1 text-xs", typeConfig.badgeClass)}
                          >
                            {typeConfig.label}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-4 text-xs">
                          {doc.expiryDate && (
                            <span className="text-muted-foreground">
                              Son geçerlilik:{" "}
                              {doc.expiryDate.toLocaleDateString("tr-TR", {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              })}
                            </span>
                          )}
                          <span
                            className={cn(
                              "flex items-center gap-1 font-medium",
                              expiryStatus.color
                            )}
                          >
                            <StatusIcon className="h-3.5 w-3.5" />
                            {expiryStatus.label}
                          </span>
                        </div>
                        <Separator />
                        {/* Only view button, no delete */}
                        <div className="flex items-center gap-1">
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() => window.open(doc.fileUrl, "_blank")}
                            >
                              <ExternalLink className="mr-1 h-3.5 w-3.5" />
                              Görüntüle
                            </Button>
                          </motion.div>
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-xs"
                            >
                              <Download className="mr-1 h-3.5 w-3.5" />
                              İndir
                            </Button>
                          </motion.div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}

// -- Read-only Boarding Invoices --
function ReadOnlyBoardingInvoices({ invoices }: { invoices: MappedInvoice[] }) {
  const sortedInvoices = useMemo(
    () => [...invoices].sort((a, b) => String(b.month || "").localeCompare(String(a.month || ""))),
    [invoices]
  );

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center gap-2"
      >
        <Receipt className="h-5 w-5 text-muted-foreground" />
        <h3 className="text-lg font-semibold">Pansiyon Faturaları</h3>
        <Badge variant="secondary" className="ml-1">{invoices.length}</Badge>
      </motion.div>

      {sortedInvoices.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        >
          <Receipt className="h-12 w-12 mb-4 opacity-40" />
          <p className="text-sm font-medium">Henüz fatura bulunmamaktadır</p>
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-4"
        >
          {sortedInvoices.map((invoice) => (
            <motion.div key={invoice.id} variants={cardVariants}>
              <Card className="overflow-hidden hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                        <Calendar className="h-5 w-5" />
                      </div>
                      <CardTitle className="text-base">
                        {formatMonthLabel(invoice.month)}
                      </CardTitle>
                    </div>
                    <StatusBadge status={invoice.status} />
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Temel Üçret</span>
                      <span className="font-mono">{formatCost(invoice.baseFee)} TL</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Yem Maliyeti</span>
                      <span className="font-mono">{formatCost(invoice.feedCost)} TL</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Veteriner</span>
                      <span className="font-mono">{formatCost(invoice.vetCost)} TL</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Nalbur</span>
                      <span className="font-mono">{formatCost(invoice.farrierCost)} TL</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Ekstra</span>
                      <span className="font-mono">{formatCost(invoice.extraCost)} TL</span>
                    </div>

                    <Separator className="my-2" />

                    <motion.div
                      className="flex items-center justify-between"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <span className="text-sm font-bold">Toplam</span>
                      <span className="text-base font-bold font-mono text-primary">
                        {formatCost(invoice.totalAmount)} TL
                      </span>
                    </motion.div>
                  </div>

                  {invoice.notes && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className="mt-3 flex items-start gap-2 rounded-lg bg-muted/50 p-3"
                    >
                      <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                      <p className="text-sm text-muted-foreground">{invoice.notes}</p>
                    </motion.div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

// ============================================================================
// Main Page Component
// ============================================================================

export default function MemberMyHorsePage() {
  const { user, userData } = useAuth();
  const userMap = useUserMap();
  const { data: allHorses, loading: loadingHorses } = useHorses();
  const { data: allHealthRecords, loading: loadingHealth } = useHealthRecords();
  const { data: allFeedingPlans, loading: loadingFeeding } = useFeedingPlans();
  const { data: allDocuments, loading: loadingDocs } = useHorseDocuments();
  const { data: allInvoices, loading: loadingInvoices } = useBoardingInvoices();

  const [activeTab, setActiveTab] = useState("general");
  const [selectedHorseIndex, setSelectedHorseIndex] = useState(0);

  const loading = loadingHorses || loadingHealth || loadingFeeding || loadingDocs || loadingInvoices;

  // Find ALL horses owned by current user
  const myHorses: MemberHorse[] = useMemo(() => {
    if (!user?.uid) return [];
    return allHorses
      .filter((h) => {
        const oid = h.ownerId as string | undefined;
        return oid && (oid === user.uid || oid === userData?.id);
      })
      .map((found) => {
        let age = Number(found.age) || 0;
        if (found.dateOfBirth) {
          const dob = toDate(found.dateOfBirth);
          if (dob) {
            const now = new Date();
            age = now.getFullYear() - dob.getFullYear();
          }
        }
        return {
          id: found.id as string,
          name: (found.name as string) || "",
          breed: (found.breed as string) || "",
          age,
          gender: ((found.gender as string) || "stallion") as HorseGender,
          color: (found.color as string) || "",
          level: ((found.level as string) || "BEGINNER") as RiderLevel,
          photoURL: (found.photoURL as string) || undefined,
          microchipNumber: (found.microchipNumber as string) || undefined,
          height: found.height ? Number(found.height) : undefined,
          weight: found.weight ? Number(found.weight) : undefined,
          bodyCondScore: found.bodyCondScore ? Number(found.bodyCondScore) : undefined,
          maxDailyLessons: Number(found.maxDailyLessons) || 0,
          maxDailyWorkMinutes: Number(found.maxDailyWorkMinutes) || 0,
          paddockName: (found.paddockName as string) || undefined,
          notes: (found.notes as string) || undefined,
          dateOfBirth: (found.dateOfBirth as string) || undefined,
        };
      });
  }, [allHorses, user?.uid, userData?.id]);

  const myHorse = myHorses[selectedHorseIndex] ?? null;

  // Health records for the horse
  const healthRecords: MappedHealthRecord[] = useMemo(() => {
    if (!myHorse) return [];
    return allHealthRecords
      .filter((r) => r.horseId === myHorse.id)
      .map((r) => ({
        id: r.id as string,
        type: ((r.type as string) || "vet_visit") as HealthRecordType,
        date: toDate(r.date) || new Date(),
        title: (r.title as string) || "",
        description: (r.description as string) || undefined,
        veterinarian: (r.veterinarian as string) || undefined,
        clinic: (r.clinic as string) || undefined,
        cost: r.cost ? Number(r.cost) : undefined,
        nextDueDate: toDate(r.nextDueDate) || undefined,
        attachments: Array.isArray(r.attachments) ? (r.attachments as string[]) : [],
      }));
  }, [allHealthRecords, myHorse]);

  // Feeding plan for the horse (most recent)
  const feedingPlan: MappedFeedingPlan | null = useMemo(() => {
    if (!myHorse) return null;
    const plans = allFeedingPlans
      .filter((p) => p.horseId === myHorse.id)
      .sort((a, b) => {
        const da = toDate(a.createdAt)?.getTime() ?? 0;
        const db = toDate(b.createdAt)?.getTime() ?? 0;
        return db - da;
      });
    const plan = plans[0];
    if (!plan) return null;

    const rations = Array.isArray(plan.rations)
      ? (plan.rations as Record<string, unknown>[]).map((r) => ({
          feedType: (r.feedType as string) || "",
          brand: (r.brand as string) || "",
          amountKg: Number(r.amountKg) || 0,
          time: (r.time as string) || "",
          notes: (r.notes as string) || undefined,
          unitPrice: r.unitPrice ? Number(r.unitPrice) : undefined,
        }))
      : [];

    return {
      id: plan.id as string,
      rations,
      notes: (plan.notes as string) || undefined,
      createdAt: toDate(plan.createdAt) || new Date(),
      creatorName: userMap[(plan.createdBy as string) || (plan.createdById as string) || ""] || "-",
    };
  }, [allFeedingPlans, myHorse, userMap]);

  // Documents for the horse
  const documents: MappedDocument[] = useMemo(() => {
    if (!myHorse) return [];
    return allDocuments
      .filter((d) => d.horseId === myHorse.id)
      .map((d) => ({
        id: d.id as string,
        type: ((d.type as string) || "passport") as DocumentType,
        title: (d.title as string) || "",
        fileUrl: (d.fileUrl as string) || "",
        expiryDate: toDate(d.expiryDate) || undefined,
        createdAt: toDate(d.createdAt) || new Date(),
      }));
  }, [allDocuments, myHorse]);

  // Boarding invoices for the horse
  const invoices: MappedInvoice[] = useMemo(() => {
    if (!myHorse) return [];
    return allInvoices
      .filter((inv) => inv.horseId === myHorse.id)
      .map((inv) => ({
        id: inv.id as string,
        month: String(inv.month ?? ""),
        baseFee: Number(inv.baseFee) || 0,
        feedCost: Number(inv.feedCost) || 0,
        vetCost: Number(inv.vetCost) || 0,
        farrierCost: Number(inv.farrierCost) || 0,
        extraCost: Number(inv.extraCost) || 0,
        totalAmount: Number(inv.totalAmount) || 0,
        notes: (inv.notes as string) || undefined,
        status: ((inv.status as string) || "PENDING") as PaymentStatus,
      }));
  }, [allInvoices, myHorse]);

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={1} />
        <LoadingSkeleton variant="table" count={3} />
      </div>
    );
  }

  // If member has no horse
  if (myHorses.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6"
      >
        <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <Heart className="h-6 w-6" />
          Atlarım
        </h1>
        <EmptyState
          icon={Heart}
          title="Henüz kayıtlı atınız bulunmamaktadır"
          description="Kulüpte kayıtlı bir atınız bulunmamaktadır. Eğer bir at kaydettirmek istiyorsanız lütfen yönetimle iletişime geçiniz."
        />
      </motion.div>
    );
  }

  const horse = myHorse!;
  const initials = horse.name.substring(0, 2).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Heart className="h-6 w-6" />
          {myHorses.length > 1 ? "Atlarım" : "Atım"}
        </h1>
        {myHorses.length > 1 && (
          <div className="flex gap-2">
            {myHorses.map((h, i) => (
              <Button
                key={h.id}
                variant={i === selectedHorseIndex ? "default" : "outline"}
                size="sm"
                onClick={() => { setSelectedHorseIndex(i); setActiveTab("general"); }}
              >
                {h.name}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Horse Profile Header */}
      <div className="flex items-center gap-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <Avatar className="h-24 w-24">
            {horse.photoURL && (
              <AvatarImage src={horse.photoURL} alt={horse.name} />
            )}
            <AvatarFallback className="bg-primary/10 text-primary text-2xl font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>
        </motion.div>

        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-bold">{horse.name}</h2>
            <Badge
              variant="outline"
              className={cn("font-medium", levelBadgeColors[horse.level])}
            >
              {RIDER_LEVEL_LABELS[horse.level]}
            </Badge>
          </div>
          <p className="text-muted-foreground mt-1">
            {horse.breed} - {HORSE_GENDER_LABELS[horse.gender]} - {horse.age} yaş
          </p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {horse.color}{horse.paddockName ? ` - ${horse.paddockName}` : ""}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="relative flex-wrap h-auto gap-1">
          {MEMBER_TAB_ITEMS.map((tab) => (
            <TabsTrigger
              key={tab.key}
              value={tab.key}
              className="relative z-10 flex items-center gap-1.5"
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
              {activeTab === tab.key && (
                <motion.div
                  layoutId="member-horse-tab-indicator"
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
                    <InfoRow label="Yaş" value={`${horse.age} yaş`} />
                    <InfoRow
                      label="Cinsiyet"
                      value={HORSE_GENDER_LABELS[horse.gender]}
                    />
                    <InfoRow label="Renk" value={horse.color} />
                    <InfoRow
                      label="Doğum Tarihi"
                      value={
                        horse.dateOfBirth
                          ? new Date(horse.dateOfBirth).toLocaleDateString("tr-TR")
                          : undefined
                      }
                    />
                    <InfoRow label="Çip Numarası" value={horse.microchipNumber} />
                    <InfoRow
                      label="Seviye"
                      value={
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-medium w-fit",
                            levelBadgeColors[horse.level]
                          )}
                        >
                          {RIDER_LEVEL_LABELS[horse.level]}
                        </Badge>
                      }
                    />
                  </CardContent>
                </Card>
              </motion.div>

              {/* Fiziksel Özellikler Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Fiziksel Özellikler</CardTitle>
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
                      label="Vücut Kondisyon Skoru"
                      value={
                        horse.bodyCondScore
                          ? `${horse.bodyCondScore} / 9`
                          : undefined
                      }
                    />
                  </CardContent>
                </Card>
              </motion.div>

              {/* Çalışma Bilgileri Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Çalışma Bilgileri</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <InfoRow label="Padok" value={horse.paddockName} />
                    <InfoRow
                      label="Maks Günlük Ders"
                      value={horse.maxDailyLessons ? `${horse.maxDailyLessons} ders` : undefined}
                    />
                    <InfoRow
                      label="Maks Günlük Çalışma"
                      value={horse.maxDailyWorkMinutes ? `${horse.maxDailyWorkMinutes} dakika` : undefined}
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
                      {horse.notes || "Not bulunmamaktadır."}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </TabsContent>

        {/* Sağlık Tab */}
        <TabsContent value="health">
          <motion.div
            key="health"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4"
          >
            <ReadOnlyHealthTimeline records={healthRecords} />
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
            <ReadOnlyFeedingPlan plan={feedingPlan} />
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
            <ReadOnlyDocuments documents={documents} />
          </motion.div>
        </TabsContent>

        {/* Pansiyon Faturaları Tab */}
        <TabsContent value="boarding">
          <motion.div
            key="boarding"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4"
          >
            <ReadOnlyBoardingInvoices invoices={invoices} />
          </motion.div>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
