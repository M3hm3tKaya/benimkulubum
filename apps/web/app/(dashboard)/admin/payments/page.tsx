"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type ColumnDef } from "@tanstack/react-table";
import {
  CreditCard,
  Banknote,
  CheckCircle,
  Clock,
  AlertTriangle,
  Plus,
  MoreHorizontal,
  Wallet,
  Pencil,
  Eye,
  XCircle,
  Calendar,
  User,
  FileText,
  CircleDollarSign,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { Separator } from "@/components/ui/separator";
import { usePayments, useClubUsers, useClubMutation } from "@/lib/hooks/use-club-data";
import { useUserMap } from "@/lib/hooks/use-entity-maps";
import { PAYMENT_CATEGORY_LABELS, PAYMENT_CATEGORIES } from "@benimkulubum/shared";
import type { PaymentCategory } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PaymentStatus = "PENDING" | "PAID" | "PARTIAL" | "OVERDUE" | "CANCELLED";

interface PaymentHistory {
  id: string;
  amount: number;
  date: string;
  notes?: string;
}

interface PaymentRecord {
  id: string;
  memberId: string;
  memberName: string;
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

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Beklemede",
  PAID: "Ödendi",
  PARTIAL: "Kısmi Ödeme",
  OVERDUE: "Gecikmiş",
  CANCELLED: "İptal",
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

// Helper: Firestore Timestamp veya string'den Date elde et
function toDateString(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return val;
  if (val instanceof Date) return val.toISOString().split("T")[0];
  // Firestore Timestamp
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate().toISOString().split("T")[0];
  }
  if (typeof val === "number") return new Date(val).toISOString().split("T")[0];
  return "";
}

function mapFirestoreToPaymentRecord(
  doc: Record<string, unknown>,
  usersMap: Map<string, string>,
  userMapHook: Record<string, string> = {}
): PaymentRecord {
  const memberId = (doc.userId as string) || (doc.memberId as string) || "";
  const memberName =
    usersMap.get(memberId) ||
    userMapHook[memberId] ||
    memberId ||
    "Bilinmeyen";

  const category = (doc.category as PaymentCategory) || "other";
  const status = (doc.status as PaymentStatus) || "PENDING";
  const amount = typeof doc.amount === "number" ? doc.amount : 0;
  const paidAmount = typeof doc.paidAmount === "number" ? doc.paidAmount : 0;

  // paymentHistory: Firestore'dan gelen dizi veya boş
  const rawHistory = doc.paymentHistory as PaymentHistory[] | undefined;
  const paymentHistory: PaymentHistory[] = Array.isArray(rawHistory)
    ? rawHistory.map((h, i) => ({
        id: h.id || `ph-${i}`,
        amount: typeof h.amount === "number" ? h.amount : 0,
        date: toDateString(h.date) || "",
        notes: h.notes || undefined,
      }))
    : [];

  return {
    id: doc.id as string,
    memberId,
    memberName,
    description: (doc.description as string) || "",
    category,
    amount,
    paidAmount,
    dueDate: toDateString(doc.dueDate),
    status,
    packageName: (doc.packageName as string) || undefined,
    horseName: (doc.horseName as string) || undefined,
    createdAt: toDateString(doc.createdAt),
    paymentHistory,
  };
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
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } },
};

const fadeInUp = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdminPaymentsPage() {
  const { data: firestorePayments, loading: paymentsLoading, error: paymentsError } = usePayments();
  const { data: firestoreUsers, loading: usersLoading } = useClubUsers();
  const { addItem: addPayment, updateItem: updatePayment } = useClubMutation("payments");
  const userMapHook = useUserMap();

  const loading = paymentsLoading || usersLoading;

  // Build a map of userId -> displayName for member name resolution
  const usersMap = useMemo(() => {
    const map = new Map<string, string>();
    firestoreUsers.forEach((u) => {
      const id = u.id as string;
      const firstName = (u.firstName as string) || "";
      const lastName = (u.lastName as string) || "";
      const displayName = (u.displayName as string) || `${firstName} ${lastName}`.trim();
      if (id && displayName) {
        map.set(id, displayName);
      }
    });
    return map;
  }, [firestoreUsers]);

  // Members list for create dialog
  const membersList = useMemo(() => {
    return firestoreUsers
      .filter((u) => u.role === "MEMBER" || u.role === "ADMIN" || u.role === "TRAINER")
      .map((u) => {
        const id = u.id as string;
        const firstName = (u.firstName as string) || "";
        const lastName = (u.lastName as string) || "";
        const displayName = (u.displayName as string) || `${firstName} ${lastName}`.trim();
        return { id, name: displayName || id };
      });
  }, [firestoreUsers]);

  // Map Firestore data to PaymentRecord format
  const payments = useMemo(() => {
    return firestorePayments.map((doc) => mapFirestoreToPaymentRecord(doc, usersMap, userMapHook));
  }, [firestorePayments, usersMap, userMapHook]);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  // Create form
  const [newMemberId, setNewMemberId] = useState("");
  const [newCategory, setNewCategory] = useState<PaymentCategory>("lesson");
  const [newDescription, setNewDescription] = useState("");
  const [newAmount, setNewAmount] = useState("");
  const [newDueDate, setNewDueDate] = useState("");

  // Partial payment form
  const [partialAmount, setPartialAmount] = useState("");
  const [partialDate, setPartialDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [partialNotes, setPartialNotes] = useState("");

  // ---------------------------------------------------------------------------
  // Summary calculations
  // ---------------------------------------------------------------------------

  const summary = useMemo(() => {
    const nonCancelled = payments.filter((p) => p.status !== "CANCELLED");
    const totalAmount = nonCancelled.reduce((sum, p) => sum + p.amount, 0);
    const totalPaid = nonCancelled.reduce((sum, p) => sum + p.paidAmount, 0);
    const pending = nonCancelled
      .filter((p) => p.status === "PENDING" || p.status === "PARTIAL")
      .reduce((sum, p) => sum + (p.amount - p.paidAmount), 0);
    const overdue = nonCancelled
      .filter((p) => p.status === "OVERDUE")
      .reduce((sum, p) => sum + (p.amount - p.paidAmount), 0);
    return { totalAmount, totalPaid, pending, overdue };
  }, [payments]);

  // ---------------------------------------------------------------------------
  // Filtered data
  // ---------------------------------------------------------------------------

  const filteredPayments = useMemo(() => {
    let result = [...payments];

    if (statusFilter !== "all") {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (categoryFilter !== "all") {
      result = result.filter((p) => p.category === categoryFilter);
    }

    if (dateFilter === "this_month") {
      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      result = result.filter((p) => {
        const d = new Date(p.dueDate);
        return d >= startOfMonth && d <= endOfMonth;
      });
    } else if (dateFilter === "last_month") {
      const now = new Date();
      const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      result = result.filter((p) => {
        const d = new Date(p.dueDate);
        return d >= startOfLastMonth && d <= endOfLastMonth;
      });
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.memberName.toLowerCase().includes(query) ||
          p.description.toLowerCase().includes(query)
      );
    }

    return result;
  }, [payments, statusFilter, categoryFilter, dateFilter, searchQuery]);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  async function handleCreatePayment() {
    if (!newMemberId || !newDescription || !newAmount || !newDueDate) return;

    try {
      await addPayment({
        memberId: newMemberId,
        userId: newMemberId,
        description: newDescription,
        category: newCategory,
        amount: parseFloat(newAmount),
        paidAmount: 0,
        dueDate: new Date(newDueDate),
        status: "PENDING",
        paymentHistory: [],
      });
      setCreateDialogOpen(false);
      setNewMemberId("");
      setNewCategory("lesson");
      setNewDescription("");
      setNewAmount("");
      setNewDueDate("");
    } catch (err) {
      console.error("Payment create error:", err);
    }
  }

  async function handlePartialPayment() {
    if (!selectedPayment || !partialAmount) return;

    const amount = parseFloat(partialAmount);
    if (amount <= 0) return;

    try {
      const newPaidAmount = selectedPayment.paidAmount + amount;
      const remaining = selectedPayment.amount - newPaidAmount;
      const newStatus: PaymentStatus = remaining <= 0 ? "PAID" : "PARTIAL";

      const newHistoryEntry = {
        id: `ph-${Date.now()}`,
        amount,
        date: partialDate,
        notes: partialNotes || undefined,
      };

      const updatedHistory = [...selectedPayment.paymentHistory, newHistoryEntry];

      await updatePayment(selectedPayment.id, {
        paidAmount: newPaidAmount,
        status: newStatus,
        paymentHistory: updatedHistory,
      });

      setPaymentSuccess(true);
      setTimeout(() => {
        setPaymentSuccess(false);
        setPaymentDialogOpen(false);
        setPartialAmount("");
        setPartialDate(new Date().toISOString().split("T")[0]);
        setPartialNotes("");
        setSelectedPayment(null);
      }, 1500);
    } catch (err) {
      console.error("Payment update error:", err);
    }
  }

  async function handleCancelPayment(payment: PaymentRecord) {
    try {
      await updatePayment(payment.id, {
        status: "CANCELLED",
      });
    } catch (err) {
      console.error("Payment cancel error:", err);
    }
  }

  function openPaymentDialog(payment: PaymentRecord) {
    setSelectedPayment(payment);
    setPartialAmount("");
    setPartialDate(new Date().toISOString().split("T")[0]);
    setPartialNotes("");
    setPaymentSuccess(false);
    setPaymentDialogOpen(true);
  }

  function openDetailDialog(payment: PaymentRecord) {
    setSelectedPayment(payment);
    setDetailDialogOpen(true);
  }

  // ---------------------------------------------------------------------------
  // Table columns
  // ---------------------------------------------------------------------------

  const columns: ColumnDef<PaymentRecord, unknown>[] = [
    {
      accessorKey: "memberName",
      header: "Üye",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{row.original.memberName}</span>
        </div>
      ),
    },
    {
      accessorKey: "description",
      header: "Açıklama",
      cell: ({ row }) => (
        <span className="text-sm max-w-[200px] truncate block">
          {row.original.description}
        </span>
      ),
    },
    {
      accessorKey: "category",
      header: "Kategori",
      cell: ({ row }) => (
        <Badge
          variant="outline"
          className={cn(
            "font-medium",
            CATEGORY_COLORS[row.original.category]
          )}
        >
          {PAYMENT_CATEGORY_LABELS[row.original.category]}
        </Badge>
      ),
    },
    {
      accessorKey: "amount",
      header: "Tutar",
      cell: ({ row }) => (
        <span className="font-bold">{formatCurrency(row.original.amount)}</span>
      ),
    },
    {
      accessorKey: "paidAmount",
      header: "Ödenen",
      cell: ({ row }) => (
        <span className="text-sm">
          {formatCurrency(row.original.paidAmount)}
        </span>
      ),
    },
    {
      id: "remaining",
      header: "Kalan",
      cell: ({ row }) => {
        const remaining = row.original.amount - row.original.paidAmount;
        return (
          <span
            className={cn("text-sm font-medium", remaining > 0 && "text-red-600")}
          >
            {formatCurrency(remaining)}
          </span>
        );
      },
    },
    {
      accessorKey: "dueDate",
      header: "Vade",
      cell: ({ row }) => {
        const overdue =
          isOverdue(row.original.dueDate) &&
          row.original.status !== "PAID" &&
          row.original.status !== "CANCELLED";
        return (
          <span className={cn("text-sm", overdue && "text-red-600 font-medium")}>
            {formatDate(row.original.dueDate)}
          </span>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Durum",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "İşlemler",
      cell: ({ row }) => {
        const payment = row.original;
        const canPay =
          payment.status !== "PAID" &&
          payment.status !== "CANCELLED";
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canPay && (
                <DropdownMenuItem onClick={() => openPaymentDialog(payment)}>
                  <Wallet className="mr-2 h-4 w-4" />
                  Ödeme Al
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => openDetailDialog(payment)}>
                <Eye className="mr-2 h-4 w-4" />
                Detay
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {canPay && (
                <DropdownMenuItem
                  className="text-red-600"
                  onClick={() => handleCancelPayment(payment)}
                >
                  <XCircle className="mr-2 h-4 w-4" />
                  İptal
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={4} className="lg:grid-cols-4 sm:grid-cols-2" />
        <LoadingSkeleton variant="table" count={8} />
      </div>
    );
  }

  if (paymentsError) {
    return (
      <div className="p-6">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="h-16 w-16 text-destructive/50 mb-4" />
          <h3 className="text-lg font-semibold">Veri yüklenirken hata oluştu</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">{paymentsError}</p>
        </div>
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <motion.h1
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="text-2xl font-bold flex items-center gap-2"
        >
          <CreditCard className="h-6 w-6" />
          Ödeme Takibi
        </motion.h1>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Fatura
          </Button>
        </motion.div>
      </div>

      {/* Summary Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-blue-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Toplam Alacak
              </CardTitle>
              <Banknote className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <motion.p
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="text-2xl font-bold text-blue-700"
              >
                {formatCurrency(summary.totalAmount)}
              </motion.p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Tahsil Edilen
              </CardTitle>
              <CheckCircle className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <motion.p
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
                className="text-2xl font-bold text-green-700"
              >
                {formatCurrency(summary.totalPaid)}
              </motion.p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-yellow-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Bekleyen
              </CardTitle>
              <Clock className="h-5 w-5 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <motion.p
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.2 }}
                className="text-2xl font-bold text-yellow-700"
              >
                {formatCurrency(summary.pending)}
              </motion.p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-red-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Vadesi Geçmiş
              </CardTitle>
              <AlertTriangle className="h-5 w-5 text-red-500" />
            </CardHeader>
            <CardContent>
              <motion.p
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.3 }}
                className="text-2xl font-bold text-red-700"
              >
                {formatCurrency(summary.overdue)}
              </motion.p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Filters */}
      <motion.div
        variants={fadeInUp}
        initial="hidden"
        animate="visible"
        className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap"
      >
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Üye veya açıklama ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Durum" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tümü</SelectItem>
            <SelectItem value="PENDING">Bekleyen</SelectItem>
            <SelectItem value="PAID">Ödendi</SelectItem>
            <SelectItem value="PARTIAL">Kısmi</SelectItem>
            <SelectItem value="OVERDUE">Vadesi Geçmiş</SelectItem>
            <SelectItem value="CANCELLED">İptal</SelectItem>
          </SelectContent>
        </Select>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tümü</SelectItem>
            {PAYMENT_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category}>
                {PAYMENT_CATEGORY_LABELS[category]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={dateFilter} onValueChange={setDateFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Tarih Aralığı" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tümü</SelectItem>
            <SelectItem value="this_month">Bu Ay</SelectItem>
            <SelectItem value="last_month">Geçen Ay</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Data Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.2 }}
      >
        <DataTable
          columns={columns}
          data={filteredPayments}
          searchPlaceholder="Tabloda ara..."
        />
      </motion.div>

      {/* ================================================================= */}
      {/* Create Payment Dialog */}
      {/* ================================================================= */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Yeni Fatura Oluştur
            </DialogTitle>
            <DialogDescription>
              Üye için yeni bir fatura veya ödeme kaydı oluşturun.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Üye Seçimi</Label>
              <Select value={newMemberId} onValueChange={setNewMemberId}>
                <SelectTrigger>
                  <SelectValue placeholder="Üye seçin..." />
                </SelectTrigger>
                <SelectContent>
                  {membersList.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Kategori</Label>
              <Select
                value={newCategory}
                onValueChange={(v) => setNewCategory(v as PaymentCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {PAYMENT_CATEGORY_LABELS[category]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Açıklama</Label>
              <Input
                placeholder="Ödeme açıklaması..."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Tutar (TL)</Label>
              <Input
                type="number"
                placeholder="0"
                min="0"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Vade Tarihi</Label>
              <Input
                type="date"
                value={newDueDate}
                onChange={(e) => setNewDueDate(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateDialogOpen(false)}
            >
              Vazgeç
            </Button>
            <Button
              onClick={handleCreatePayment}
              disabled={!newMemberId || !newDescription || !newAmount || !newDueDate}
            >
              <Plus className="mr-2 h-4 w-4" />
              Oluştur
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================================================================= */}
      {/* Partial Payment Dialog */}
      {/* ================================================================= */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5" />
              Ödeme Al
            </DialogTitle>
            <DialogDescription>
              {selectedPayment?.memberName} - {selectedPayment?.description}
            </DialogDescription>
          </DialogHeader>

          <AnimatePresence mode="wait">
            {paymentSuccess ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="flex flex-col items-center justify-center py-8 gap-3"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 15, delay: 0.1 }}
                >
                  <CheckCircle className="h-16 w-16 text-green-500" />
                </motion.div>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-lg font-semibold text-green-700"
                >
                  Ödeme Başarıyla Kaydedildi
                </motion.p>
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-4 py-2"
              >
                {selectedPayment && (
                  <>
                    <div className="grid grid-cols-3 gap-3">
                      <div className="rounded-lg border p-3 text-center">
                        <p className="text-xs text-muted-foreground mb-1">
                          Toplam Tutar
                        </p>
                        <p className="font-bold text-sm">
                          {formatCurrency(selectedPayment.amount)}
                        </p>
                      </div>
                      <div className="rounded-lg border p-3 text-center">
                        <p className="text-xs text-muted-foreground mb-1">
                          Önceki Ödenen
                        </p>
                        <p className="font-bold text-sm text-green-600">
                          {formatCurrency(selectedPayment.paidAmount)}
                        </p>
                      </div>
                      <div className="rounded-lg border p-3 text-center">
                        <p className="text-xs text-muted-foreground mb-1">
                          Kalan
                        </p>
                        <p className="font-bold text-sm text-red-600">
                          {formatCurrency(
                            selectedPayment.amount - selectedPayment.paidAmount
                          )}
                        </p>
                      </div>
                    </div>

                    <Separator />

                    <div className="space-y-2">
                      <Label>Ödeme Tutarı (TL)</Label>
                      <Input
                        type="number"
                        placeholder="0"
                        min="0"
                        max={selectedPayment.amount - selectedPayment.paidAmount}
                        value={partialAmount}
                        onChange={(e) => setPartialAmount(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Maksimum:{" "}
                        {formatCurrency(
                          selectedPayment.amount - selectedPayment.paidAmount
                        )}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label>Ödeme Tarihi</Label>
                      <Input
                        type="date"
                        value={partialDate}
                        onChange={(e) => setPartialDate(e.target.value)}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Notlar</Label>
                      <Textarea
                        placeholder="Ödeme ile ilgili notlar..."
                        value={partialNotes}
                        onChange={(e) => setPartialNotes(e.target.value)}
                        rows={3}
                      />
                    </div>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {!paymentSuccess && (
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setPaymentDialogOpen(false)}
              >
                Vazgeç
              </Button>
              <Button
                onClick={handlePartialPayment}
                disabled={
                  !partialAmount ||
                  parseFloat(partialAmount) <= 0
                }
              >
                <Wallet className="mr-2 h-4 w-4" />
                Ödeme Kaydet
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* ================================================================= */}
      {/* Payment Detail Dialog */}
      {/* ================================================================= */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5" />
              Ödeme Detayı
            </DialogTitle>
            <DialogDescription>
              {selectedPayment?.description}
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="space-y-4"
            >
              {/* Summary card */}
              <div className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium">
                      {selectedPayment.memberName}
                    </span>
                  </div>
                  <StatusBadge status={selectedPayment.status} />
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground">Kategori</p>
                    <Badge
                      variant="outline"
                      className={cn(
                        "mt-1 font-medium",
                        CATEGORY_COLORS[selectedPayment.category]
                      )}
                    >
                      {PAYMENT_CATEGORY_LABELS[selectedPayment.category]}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Vade Tarihi</p>
                    <p
                      className={cn(
                        "mt-1 font-medium",
                        isOverdue(selectedPayment.dueDate) &&
                          selectedPayment.status !== "PAID" &&
                          selectedPayment.status !== "CANCELLED" &&
                          "text-red-600"
                      )}
                    >
                      {formatDate(selectedPayment.dueDate)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Toplam Tutar</p>
                    <p className="mt-1 font-bold text-lg">
                      {formatCurrency(selectedPayment.amount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Ödenen</p>
                    <p className="mt-1 font-bold text-lg text-green-600">
                      {formatCurrency(selectedPayment.paidAmount)}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Kalan</p>
                    <p
                      className={cn(
                        "mt-1 font-bold text-lg",
                        selectedPayment.amount - selectedPayment.paidAmount > 0
                          ? "text-red-600"
                          : "text-green-600"
                      )}
                    >
                      {formatCurrency(
                        selectedPayment.amount - selectedPayment.paidAmount
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Oluşturma Tarihi</p>
                    <p className="mt-1 font-medium">
                      {formatDate(selectedPayment.createdAt)}
                    </p>
                  </div>
                </div>

                {/* Progress bar */}
                {selectedPayment.amount > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Ödeme İlerleme</span>
                      <span>
                        {Math.round(
                          (selectedPayment.paidAmount / selectedPayment.amount) *
                            100
                        )}
                        %
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${
                            (selectedPayment.paidAmount /
                              selectedPayment.amount) *
                            100
                          }%`,
                        }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className={cn(
                          "h-full rounded-full",
                          selectedPayment.paidAmount >= selectedPayment.amount
                            ? "bg-green-500"
                            : "bg-blue-500"
                        )}
                      />
                    </div>
                  </div>
                )}

                {/* Related info */}
                {(selectedPayment.packageName || selectedPayment.horseName) && (
                  <>
                    <Separator />
                    <div className="text-sm space-y-1">
                      {selectedPayment.packageName && (
                        <p>
                          <span className="text-muted-foreground">Paket: </span>
                          <span className="font-medium">
                            {selectedPayment.packageName}
                          </span>
                        </p>
                      )}
                      {selectedPayment.horseName && (
                        <p>
                          <span className="text-muted-foreground">At: </span>
                          <span className="font-medium">
                            {selectedPayment.horseName}
                          </span>
                        </p>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Payment history timeline */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Ödeme Geçmişi
                </h4>
                {selectedPayment.paymentHistory.length > 0 ? (
                  <div className="space-y-3">
                    {selectedPayment.paymentHistory.map((entry, index) => (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1, duration: 0.3 }}
                        className="flex items-start gap-3"
                      >
                        <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100">
                          <ArrowDownRight className="h-3 w-3 text-green-600" />
                        </div>
                        <div className="flex-1 rounded-lg border p-3">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-green-700">
                              +{formatCurrency(entry.amount)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(entry.date)}
                            </span>
                          </div>
                          {entry.notes && (
                            <p className="text-xs text-muted-foreground mt-1">
                              {entry.notes}
                            </p>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 text-sm text-muted-foreground border rounded-lg">
                    <CircleDollarSign className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    Henüz ödeme yapılmamış
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
