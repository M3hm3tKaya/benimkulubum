"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CreditCard,
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Clock,
  CheckCircle,
  ArrowDownRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/lib/auth-context";
import { usePayments } from "@/lib/hooks/use-club-data";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PaymentStatus = "PENDING" | "PAID" | "PARTIAL" | "OVERDUE" | "CANCELLED";
type PaymentCategory =
  | "lesson"
  | "boarding"
  | "membership"
  | "veterinary"
  | "farrier"
  | "guest_ride"
  | "penalty"
  | "rental"
  | "subscription"
  | "other";

interface PaymentHistory {
  id: string;
  amount: number;
  date: string;
  notes?: string;
}

interface PaymentRecord {
  id: string;
  description: string;
  category: PaymentCategory;
  amount: number;
  paidAmount: number;
  dueDate: string;
  status: PaymentStatus;
  packageName?: string;
  horseName?: string;
  createdAt: string;
  paymentHistory: PaymentHistory[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PAYMENT_CATEGORY_LABELS: Record<PaymentCategory, string> = {
  lesson: "Ders",
  boarding: "Pansiyon",
  membership: "Üyelik",
  veterinary: "Veteriner",
  farrier: "Nalbur",
  guest_ride: "Misafir Gezinti",
  penalty: "Iptal Cezasi",
  rental: "Kiralama",
  subscription: "Abonelik",
  other: "Diğer",
};

const CATEGORY_COLORS: Record<PaymentCategory, string> = {
  lesson: "bg-blue-100 text-blue-800 border-blue-200",
  boarding: "bg-green-100 text-green-800 border-green-200",
  membership: "bg-purple-100 text-purple-800 border-purple-200",
  veterinary: "bg-red-100 text-red-800 border-red-200",
  farrier: "bg-orange-100 text-orange-800 border-orange-200",
  guest_ride: "bg-teal-100 text-teal-800 border-teal-200",
  penalty: "bg-red-100 text-red-800 border-red-200",
  rental: "bg-indigo-100 text-indigo-800 border-indigo-200",
  subscription: "bg-cyan-100 text-cyan-800 border-cyan-200",
  other: "bg-gray-100 text-gray-800 border-gray-200",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDateString(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (val instanceof Date) return val.toISOString().split("T")[0];
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000).toISOString().split("T")[0];
  }
  return "";
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatDateLong(dateStr: string): string {
  if (!dateStr) return "-";
  const date = new Date(dateStr);
  return date.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function isOverdue(dateStr: string): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

const listItemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3 } },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function MemberPaymentsPage() {
  const { user } = useAuth();
  const { data: allPayments, loading } = usePayments();

  const [historyOpen, setHistoryOpen] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  // Filter for current user and map Firestore data
  const payments: PaymentRecord[] = useMemo(() => {
    if (!user?.uid) return [];
    return allPayments
      .filter((p) => p.userId === user.uid)
      .map((p) => ({
        id: p.id as string,
        description: (p.description as string) || "",
        category: ((p.category as string) || "other") as PaymentCategory,
        amount: Number(p.amount) || 0,
        paidAmount: Number(p.paidAmount) || 0,
        dueDate: toDateString(p.dueDate),
        status: ((p.status as string) || "PENDING") as PaymentStatus,
        packageName: (p.packageName as string) || undefined,
        horseName: (p.horseName as string) || undefined,
        createdAt: toDateString(p.createdAt),
        paymentHistory: Array.isArray(p.paymentHistory)
          ? (p.paymentHistory as PaymentHistory[])
          : [],
      }));
  }, [allPayments, user?.uid]);

  // ---------------------------------------------------------------------------
  // Computed
  // ---------------------------------------------------------------------------

  const activePayments = useMemo(
    () => payments.filter((p) => p.status !== "PAID" && p.status !== "CANCELLED"),
    [payments]
  );

  const completedPayments = useMemo(
    () => payments.filter((p) => p.status === "PAID"),
    [payments]
  );

  const totalDebt = useMemo(
    () =>
      activePayments.reduce((sum, p) => sum + (p.amount - p.paidAmount), 0),
    [activePayments]
  );

  const lastPayment = useMemo(() => {
    const allHistoryEntries = payments
      .flatMap((p) => p.paymentHistory)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return allHistoryEntries.length > 0 ? allHistoryEntries[0] : null;
  }, [payments]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={2} className="sm:grid-cols-2" />
        <LoadingSkeleton variant="table" count={4} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-6 space-y-6"
    >
      {/* Header */}
      <motion.h1
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4 }}
        className="text-2xl font-bold flex items-center gap-2"
      >
        <CreditCard className="h-6 w-6" />
        Ödemelerim
      </motion.h1>

      {/* Summary Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <motion.div variants={cardVariants}>
          <Card
            className={cn(
              "border-l-4",
              totalDebt > 0 ? "border-l-red-500" : "border-l-green-500"
            )}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Toplam Borcum
              </CardTitle>
              <AlertTriangle
                className={cn(
                  "h-5 w-5",
                  totalDebt > 0 ? "text-red-500" : "text-green-500"
                )}
              />
            </CardHeader>
            <CardContent>
              <motion.p
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className={cn(
                  "text-2xl font-bold",
                  totalDebt > 0 ? "text-red-700" : "text-green-700"
                )}
              >
                {formatCurrency(totalDebt)}
              </motion.p>
              {totalDebt > 0 && (
                <p className="text-xs text-muted-foreground mt-1">
                  {activePayments.length} aktif ödeme bekliyor
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Son Ödeme
              </CardTitle>
              <Calendar className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              {lastPayment ? (
                <>
                  <motion.p
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    transition={{
                      type: "spring",
                      stiffness: 300,
                      damping: 20,
                      delay: 0.1,
                    }}
                    className="text-2xl font-bold text-blue-700"
                  >
                    {formatCurrency(lastPayment.amount)}
                  </motion.p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDateLong(lastPayment.date)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Henüz ödeme yapılmamış
                </p>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Active Payments */}
      <div className="space-y-3">
        <motion.h2
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-lg font-semibold flex items-center gap-2"
        >
          <Clock className="h-5 w-5 text-muted-foreground" />
          Aktif Ödemeler
        </motion.h2>

        {activePayments.length > 0 ? (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="space-y-3"
          >
            {activePayments.map((payment) => {
              const remaining = payment.amount - payment.paidAmount;
              const progress =
                payment.amount > 0
                  ? (payment.paidAmount / payment.amount) * 100
                  : 0;
              const overdueFlag =
                isOverdue(payment.dueDate) && payment.status !== "PAID";
              const isExpanded = expandedCardId === payment.id;

              return (
                <motion.div key={payment.id} variants={listItemVariants} layout>
                  <Card
                    className={cn(
                      "cursor-pointer transition-shadow hover:shadow-md",
                      overdueFlag && "border-red-300 bg-red-50/30",
                      payment.status === "PARTIAL" && "border-blue-200"
                    )}
                    onClick={() =>
                      setExpandedCardId(isExpanded ? null : payment.id)
                    }
                  >
                    <CardContent className="p-4 space-y-3">
                      {/* Top row */}
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-sm truncate">
                            {payment.description}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-xs font-medium",
                                CATEGORY_COLORS[payment.category]
                              )}
                            >
                              {PAYMENT_CATEGORY_LABELS[payment.category] || payment.category}
                            </Badge>
                            {payment.horseName && (
                              <span className="text-xs text-muted-foreground">
                                {payment.horseName}
                              </span>
                            )}
                          </div>
                        </div>
                        <StatusBadge status={payment.status} />
                      </div>

                      {/* Amount row */}
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex gap-4">
                          <div>
                            <span className="text-muted-foreground">Tutar: </span>
                            <span className="font-bold">
                              {formatCurrency(payment.amount)}
                            </span>
                          </div>
                          {payment.paidAmount > 0 && (
                            <div>
                              <span className="text-muted-foreground">
                                Ödenen:{" "}
                              </span>
                              <span className="font-medium text-green-600">
                                {formatCurrency(payment.paidAmount)}
                              </span>
                            </div>
                          )}
                          <div>
                            <span className="text-muted-foreground">
                              Kalan:{" "}
                            </span>
                            <span className="font-bold text-red-600">
                              {formatCurrency(remaining)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Due date */}
                      <div className="flex items-center gap-1 text-xs">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        <span
                          className={cn(
                            "text-muted-foreground",
                            overdueFlag && "text-red-600 font-medium"
                          )}
                        >
                          Vade: {formatDate(payment.dueDate)}
                          {overdueFlag && " - Vadesi geçmiş!"}
                        </span>
                      </div>

                      {/* Progress bar for partial payments */}
                      {payment.status === "PARTIAL" && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-muted-foreground">
                            <span>Ödeme İlerleme</span>
                            <span>{Math.round(progress)}%</span>
                          </div>
                          <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${progress}%` }}
                              transition={{ duration: 0.8, ease: "easeOut" }}
                              className="h-full rounded-full bg-blue-500"
                            />
                          </div>
                        </div>
                      )}

                      {/* Expanded: payment history */}
                      <AnimatePresence>
                        {isExpanded && payment.paymentHistory.length > 0 && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3 }}
                            className="overflow-hidden"
                          >
                            <Separator className="my-2" />
                            <p className="text-xs font-semibold text-muted-foreground mb-2">
                              Ödeme Geçmişi
                            </p>
                            <div className="space-y-2">
                              {payment.paymentHistory.map((entry, idx) => (
                                <motion.div
                                  key={entry.id}
                                  initial={{ opacity: 0, x: -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: idx * 0.08 }}
                                  className="flex items-center gap-2 text-xs"
                                >
                                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green-100">
                                    <ArrowDownRight className="h-3 w-3 text-green-600" />
                                  </div>
                                  <span className="font-medium text-green-700">
                                    +{formatCurrency(entry.amount)}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {formatDate(entry.date)}
                                  </span>
                                  {entry.notes && (
                                    <span className="text-muted-foreground">
                                      - {entry.notes}
                                    </span>
                                  )}
                                </motion.div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Expand toggle hint */}
                      {payment.paymentHistory.length > 0 && (
                        <div className="flex justify-center">
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8 border rounded-lg"
          >
            <CheckCircle className="h-10 w-10 mx-auto text-green-500 mb-2" />
            <p className="font-medium text-green-700">Tüm ödemeler tamamlandı</p>
            <p className="text-sm text-muted-foreground mt-1">
              Herhangi bir aktif ödeme bulunmuyor.
            </p>
          </motion.div>
        )}
      </div>

      {/* Completed Payments (Collapsible) */}
      {completedPayments.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="space-y-3"
        >
          <Button
            variant="ghost"
            className="w-full justify-between text-lg font-semibold px-0 hover:bg-transparent"
            onClick={() => setHistoryOpen((prev) => !prev)}
          >
            <span className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Ödeme Geçmişi ({completedPayments.length})
            </span>
            <motion.div
              animate={{ rotate: historyOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-5 w-5" />
            </motion.div>
          </Button>

          <AnimatePresence>
            {historyOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden space-y-3"
              >
                {completedPayments.map((payment, index) => (
                  <motion.div
                    key={payment.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.08 }}
                  >
                    <Card className="border-green-200 bg-green-50/20">
                      <CardContent className="p-4 space-y-2">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {payment.description}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "text-xs font-medium",
                                  CATEGORY_COLORS[payment.category]
                                )}
                              >
                                {PAYMENT_CATEGORY_LABELS[payment.category] || payment.category}
                              </Badge>
                              {payment.horseName && (
                                <span className="text-xs text-muted-foreground">
                                  {payment.horseName}
                                </span>
                              )}
                            </div>
                          </div>
                          <StatusBadge status={payment.status} />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                          <div>
                            <span className="text-muted-foreground">
                              Tutar:{" "}
                            </span>
                            <span className="font-bold text-green-700">
                              {formatCurrency(payment.amount)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            Vade: {formatDate(payment.dueDate)}
                          </div>
                        </div>

                        {/* Completed payment history */}
                        {payment.paymentHistory.length > 0 && (
                          <div className="space-y-1 pt-1">
                            <Separator />
                            <div className="pt-1 space-y-1">
                              {payment.paymentHistory.map((entry) => (
                                <div
                                  key={entry.id}
                                  className="flex items-center gap-2 text-xs"
                                >
                                  <div className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-green-100">
                                    <ArrowDownRight className="h-2.5 w-2.5 text-green-600" />
                                  </div>
                                  <span className="text-green-700 font-medium">
                                    +{formatCurrency(entry.amount)}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {formatDate(entry.date)}
                                  </span>
                                  {entry.notes && (
                                    <span className="text-muted-foreground">
                                      - {entry.notes}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </motion.div>
  );
}
