"use client";

import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "framer-motion";
import {
  Receipt,
  Plus,
  Calendar,
  FileText,
  Save,
} from "lucide-react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/shared/status-badge";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useClubCollection, useClubMutation } from "@/lib/hooks/use-club-data";
import { where } from "firebase/firestore";
import type { PaymentStatus } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface InvoiceData {
  id: string;
  horseId: string;
  month: string; // "2026-02" format
  baseFee: number;
  feedCost: number;
  vetCost: number;
  farrierCost: number;
  extraCost: number;
  totalAmount: number;
  notes?: string;
  status: PaymentStatus;
  createdAt: Date;
}

interface BoardingInvoiceSectionProps {
  horseId: string;
  horseName: string;
  readOnly?: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TURKISH_MONTHS: Record<string, string> = {
  "01": "Ocak",
  "02": "Subat",
  "03": "Mart",
  "04": "Nisan",
  "05": "Mayis",
  "06": "Haziran",
  "07": "Temmuz",
  "08": "Agustos",
  "09": "Eylul",
  "10": "Ekim",
  "11": "Kasim",
  "12": "Aralik",
};

function formatMonthLabel(month: string): string {
  const [year, m] = month.split("-");
  const monthName = TURKISH_MONTHS[m] ?? m;
  return `${monthName} ${year}`;
}

function generateMonthOptions(): { value: string; label: string }[] {
  const options: { value: string; label: string }[] = [];
  const now = new Date();
  // Generate 12 months: 6 past + current + 5 future
  for (let i = -6; i <= 5; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const value = `${y}-${m}`;
    options.push({ value, label: formatMonthLabel(value) });
  }
  return options;
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      duration: 0.3,
      ease: "easeOut",
    },
  }),
};

// ---------------------------------------------------------------------------
// Animated Total Counter Component
// ---------------------------------------------------------------------------

function AnimatedTotal({ value }: { value: number }) {
  const motionValue = useMotionValue(0);
  const displayed = useTransform(motionValue, (v) =>
    new Intl.NumberFormat("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(v)
  );

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: 0.8,
      ease: "easeOut",
    });
    return controls.stop;
  }, [value, motionValue]);

  return <motion.span>{displayed}</motion.span>;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function BoardingInvoiceSection({
  horseId,
  horseName,
  readOnly = false,
}: BoardingInvoiceSectionProps) {
  const { toast } = useToast();
  const horseIdConstraints = useMemo(() => [where("horseId", "==", horseId)], [horseId]);
  const { data: rawInvoices, loading: invoicesLoading } = useClubCollection<Record<string, unknown>>(
    "boardingInvoices",
    horseIdConstraints
  );
  const { addItem: addInvoice } = useClubMutation("boardingInvoices");

  const invoices: InvoiceData[] = useMemo(
    () =>
      rawInvoices.map((inv) => ({
        id: inv.id as string,
        horseId: (inv.horseId as string) ?? horseId,
        month: (inv.month as string) ?? "",
        baseFee: (inv.baseFee as number) ?? 0,
        feedCost: (inv.feedCost as number) ?? 0,
        vetCost: (inv.vetCost as number) ?? 0,
        farrierCost: (inv.farrierCost as number) ?? 0,
        extraCost: (inv.extraCost as number) ?? 0,
        totalAmount: (inv.totalAmount as number) ?? 0,
        notes: (inv.notes as string) ?? undefined,
        status: (inv.status as PaymentStatus) ?? "PENDING",
        createdAt: inv.createdAt
          ? ((inv.createdAt as any).toDate?.() ?? new Date(inv.createdAt as string))
          : new Date(),
      })),
    [rawInvoices, horseId]
  );

  const [dialogOpen, setDialogOpen] = useState(false);

  // Form state
  const [formMonth, setFormMonth] = useState("");
  const [formBaseFee, setFormBaseFee] = useState<number>(8000);
  const [formFeedCost, setFormFeedCost] = useState<number>(3500);
  const [formVetCost, setFormVetCost] = useState<number>(0);
  const [formFarrierCost, setFormFarrierCost] = useState<number>(0);
  const [formExtraCost, setFormExtraCost] = useState<number>(0);
  const [formNotes, setFormNotes] = useState("");

  const formTotal = useMemo(
    () =>
      (Number(formBaseFee) || 0) +
      (Number(formFeedCost) || 0) +
      (Number(formVetCost) || 0) +
      (Number(formFarrierCost) || 0) +
      (Number(formExtraCost) || 0),
    [formBaseFee, formFeedCost, formVetCost, formFarrierCost, formExtraCost]
  );

  const monthOptions = useMemo(() => generateMonthOptions(), []);

  // Sort invoices by month descending (newest first)
  const sortedInvoices = useMemo(
    () => [...invoices].sort((a, b) => b.month.localeCompare(a.month)),
    [invoices]
  );

  function resetForm() {
    setFormMonth("");
    setFormBaseFee(8000);
    setFormFeedCost(3500);
    setFormVetCost(0);
    setFormFarrierCost(0);
    setFormExtraCost(0);
    setFormNotes("");
  }

  async function handleSubmit() {
    if (!formMonth) {
      toast({
        title: "Eksik bilgi",
        description: "Lutfen fatura ayi seciniz.",
        variant: "destructive",
      });
      return;
    }

    // Check if month already exists
    if (invoices.some((inv) => inv.month === formMonth)) {
      toast({
        title: "Ay mevcut",
        description: "Bu ay icin zaten bir fatura bulunmaktadir.",
        variant: "destructive",
      });
      return;
    }

    try {
      await addInvoice({
        horseId,
        month: formMonth,
        baseFee: Number(formBaseFee) || 0,
        feedCost: Number(formFeedCost) || 0,
        vetCost: Number(formVetCost) || 0,
        farrierCost: Number(formFarrierCost) || 0,
        extraCost: Number(formExtraCost) || 0,
        totalAmount: formTotal,
        notes: formNotes || undefined,
        status: "PENDING",
      });

      setDialogOpen(false);
      resetForm();

      toast({
        title: "Fatura olusturuldu",
        description: `${formatMonthLabel(formMonth)} faturasi basariyla olusturuldu.`,
      });
    } catch (err) {
      console.error("Fatura olusturulurken hata:", err);
      toast({
        title: "Hata",
        description: "Fatura olusturulurken bir hata olustu.",
        variant: "destructive",
      });
    }
  }

  function formatCost(amount: number): string {
    return new Intl.NumberFormat("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Pansiyon Faturalari</h3>
          <Badge variant="secondary" className="ml-1">
            {invoices.length}
          </Badge>
        </div>
        {!readOnly && (
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={() => setDialogOpen(true)} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Yeni Fatura Olustur
            </Button>
          </motion.div>
        )}
      </motion.div>

      {/* Invoice Cards */}
      {sortedInvoices.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-muted-foreground"
        >
          <Receipt className="h-12 w-12 mb-4 opacity-40" />
          <p className="text-sm font-medium">Henuz fatura bulunmamaktadir</p>
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-4"
        >
          <AnimatePresence mode="popLayout">
            {sortedInvoices.map((invoice) => (
              <motion.div
                key={invoice.id}
                variants={cardVariants}
                layout
              >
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
                    {/* Cost Breakdown Table */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Temel Ucret</span>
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
                          <AnimatedTotal value={invoice.totalAmount} /> TL
                        </span>
                      </motion.div>
                    </div>

                    {/* Notes */}
                    {invoice.notes && (
                      <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="mt-3 flex items-start gap-2 rounded-lg bg-muted/50 p-3"
                      >
                        <FileText className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
                        <p className="text-sm text-muted-foreground">
                          {invoice.notes}
                        </p>
                      </motion.div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Create Invoice Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-blue-600" />
              Yeni Pansiyon Faturasi
            </DialogTitle>
            <DialogDescription>
              {horseName} icin yeni bir aylik pansiyon faturasi olusturun.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Month Picker */}
            <motion.div
              custom={0}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              <Label htmlFor="invoice-month">Ay *</Label>
              <Select value={formMonth} onValueChange={setFormMonth}>
                <SelectTrigger id="invoice-month">
                  <SelectValue placeholder="Fatura ayi seciniz" />
                </SelectTrigger>
                <SelectContent>
                  {monthOptions.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </motion.div>

            {/* Cost Inputs */}
            <motion.div
              custom={1}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <Label htmlFor="base-fee">Temel Ucret (TL)</Label>
                <Input
                  id="base-fee"
                  type="number"
                  step="0.01"
                  value={formBaseFee}
                  onChange={(e) => setFormBaseFee(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="feed-cost">Yem Maliyeti (TL)</Label>
                <Input
                  id="feed-cost"
                  type="number"
                  step="0.01"
                  value={formFeedCost}
                  onChange={(e) => setFormFeedCost(parseFloat(e.target.value) || 0)}
                />
              </div>
            </motion.div>

            <motion.div
              custom={2}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-2 gap-4"
            >
              <div className="space-y-2">
                <Label htmlFor="vet-cost">Veteriner (TL)</Label>
                <Input
                  id="vet-cost"
                  type="number"
                  step="0.01"
                  value={formVetCost}
                  onChange={(e) => setFormVetCost(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="farrier-cost">Nalbur (TL)</Label>
                <Input
                  id="farrier-cost"
                  type="number"
                  step="0.01"
                  value={formFarrierCost}
                  onChange={(e) => setFormFarrierCost(parseFloat(e.target.value) || 0)}
                />
              </div>
            </motion.div>

            <motion.div
              custom={3}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              <Label htmlFor="extra-cost">Ekstra (TL)</Label>
              <Input
                id="extra-cost"
                type="number"
                step="0.01"
                value={formExtraCost}
                onChange={(e) => setFormExtraCost(parseFloat(e.target.value) || 0)}
              />
            </motion.div>

            {/* Auto-calculated Total */}
            <motion.div
              custom={4}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
            >
              <Separator />
              <div className="flex items-center justify-between py-3">
                <span className="text-sm font-bold">Toplam</span>
                <span className="text-lg font-bold font-mono text-primary">
                  <AnimatedTotal value={formTotal} /> TL
                </span>
              </div>
              <Separator />
            </motion.div>

            {/* Notes */}
            <motion.div
              custom={5}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              <Label htmlFor="invoice-notes">Notlar</Label>
              <Textarea
                id="invoice-notes"
                placeholder="Fatura hakkinda ek notlar..."
                rows={3}
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
              />
            </motion.div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
                resetForm();
              }}
            >
              Iptal
            </Button>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button onClick={handleSubmit}>
                <Save className="mr-2 h-4 w-4" />
                Olustur
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
