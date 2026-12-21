"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Footprints,
  Plus,
  Users,
  Phone,
  Clock,
  CheckCircle,
  XCircle,
  Wallet,
  Bell,
  Play,
  MessageCircle,
  CircleDollarSign,
  ListOrdered,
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
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useToast } from "@/components/ui/use-toast";
import { useGuestRides, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAppointmentSettings } from "@/lib/hooks/use-appointment-settings";
import { useAuth } from "@/lib/auth-context";
import { GUEST_RIDE_STATUS_LABELS, formatCurrency } from "@benimkulubum/shared";
import type { GuestRideStatus } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GuestRideRecord {
  id: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  date: string;
  queueNumber: number;
  status: GuestRideStatus;
  amount: number;
  isPaid: boolean;
  paymentId?: string;
  notes?: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STATUS_COLORS: Record<GuestRideStatus, string> = {
  WAITING: "bg-amber-100 text-amber-800 border-amber-200",
  CALLED: "bg-blue-100 text-blue-800 border-blue-200",
  IN_PROGRESS: "bg-green-100 text-green-800 border-green-200",
  COMPLETED: "bg-gray-100 text-gray-800 border-gray-200",
  CANCELLED: "bg-red-100 text-red-800 border-red-200",
};

const ACTIVE_STATUSES: GuestRideStatus[] = ["WAITING", "CALLED", "IN_PROGRESS"];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function todayKey(): string {
  return new Date().toISOString().split("T")[0];
}

function cleanPhoneForWhatsApp(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    digits = "90" + digits.slice(1);
  }
  if (!digits.startsWith("90")) {
    digits = "90" + digits;
  }
  return digits;
}

function buildWhatsAppLink(phone: string, message: string): string {
  return `https://wa.me/${cleanPhoneForWhatsApp(phone)}?text=${encodeURIComponent(message)}`;
}

function mapDocToGuestRide(doc: Record<string, unknown>): GuestRideRecord {
  return {
    id: doc.id as string,
    guestName: (doc.guestName as string) || "",
    guestPhone: (doc.guestPhone as string) || "",
    partySize: typeof doc.partySize === "number" ? doc.partySize : 1,
    date: (doc.date as string) || "",
    queueNumber: typeof doc.queueNumber === "number" ? doc.queueNumber : 0,
    status: (doc.status as GuestRideStatus) || "WAITING",
    amount: typeof doc.amount === "number" ? doc.amount : 0,
    isPaid: doc.isPaid === true,
    paymentId: (doc.paymentId as string) || undefined,
    notes: (doc.notes as string) || undefined,
  };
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

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdminGuestRidesPage() {
  const { data: guestRideDocs, loading, error } = useGuestRides();
  const { addItem: addGuestRide, updateItem: updateGuestRide } =
    useClubMutation("guestRides");
  const { addItem: addPayment } = useClubMutation("payments");
  const { settings } = useAppointmentSettings();
  const { userData } = useAuth();
  const { toast } = useToast();

  const [selectedDate, setSelectedDate] = useState<string>(todayKey());

  // Create dialog state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newGuestName, setNewGuestName] = useState("");
  const [newGuestPhone, setNewGuestPhone] = useState("");
  const [newPartySize, setNewPartySize] = useState("1");
  const [newAmount, setNewAmount] = useState("");
  const [amountEdited, setAmountEdited] = useState(false);
  const [newNotes, setNewNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // Confirm dialog targets
  const [cancelTarget, setCancelTarget] = useState<GuestRideRecord | null>(null);
  const [payTarget, setPayTarget] = useState<GuestRideRecord | null>(null);

  // -------------------------------------------------------------------------
  // Derived data
  // -------------------------------------------------------------------------

  const dayRides = useMemo(() => {
    return guestRideDocs
      .map(mapDocToGuestRide)
      .filter((r) => r.date === selectedDate)
      .sort((a, b) => a.queueNumber - b.queueNumber);
  }, [guestRideDocs, selectedDate]);

  const summary = useMemo(() => {
    const total = dayRides.length;
    const waiting = dayRides.filter((r) => r.status === "WAITING").length;
    const completed = dayRides.filter((r) => r.status === "COMPLETED").length;
    const revenue = dayRides
      .filter((r) => r.isPaid)
      .reduce((sum, r) => sum + r.amount, 0);
    return { total, waiting, completed, revenue };
  }, [dayRides]);

  function getEstimatedWaitMinutes(ride: GuestRideRecord): number {
    const groupsAhead = dayRides.filter(
      (r) =>
        r.queueNumber < ride.queueNumber && ACTIVE_STATUSES.includes(r.status)
    ).length;
    return groupsAhead * settings.guestRideDurationMinutes;
  }

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------

  function openCreateDialog() {
    setNewGuestName("");
    setNewGuestPhone("");
    setNewPartySize("1");
    setNewAmount(String(settings.guestRidePrice * 1));
    setAmountEdited(false);
    setNewNotes("");
    setCreateDialogOpen(true);
  }

  function handlePartySizeChange(value: string) {
    setNewPartySize(value);
    if (!amountEdited) {
      const size = Math.max(1, parseInt(value, 10) || 1);
      setNewAmount(String(settings.guestRidePrice * size));
    }
  }

  async function handleCreate() {
    const partySize = parseInt(newPartySize, 10);
    const amount = parseFloat(newAmount);
    if (!newGuestName.trim() || !partySize || partySize < 1 || isNaN(amount)) {
      return;
    }

    setSaving(true);
    try {
      const maxQueue = dayRides.reduce(
        (max, r) => Math.max(max, r.queueNumber),
        0
      );
      await addGuestRide({
        guestName: newGuestName.trim(),
        guestPhone: newGuestPhone.trim(),
        partySize,
        date: selectedDate,
        queueNumber: maxQueue + 1,
        status: "WAITING",
        amount,
        isPaid: false,
        notes: newNotes.trim() || undefined,
        createdBy: userData?.id ?? "",
      });
      toast({
        title: "Talep olusturuldu",
        description: `${newGuestName.trim()} icin sira numarasi: ${maxQueue + 1}`,
      });
      setCreateDialogOpen(false);
    } catch (err) {
      console.error("Guest ride create error:", err);
      toast({ title: "Hata", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleCall(ride: GuestRideRecord) {
    try {
      await updateGuestRide(ride.id, {
        status: "CALLED",
        calledAt: new Date(),
      });
      toast({
        title: "Sira cagrildi",
        description: `#${ride.queueNumber} - ${ride.guestName} cagrildi.`,
      });
      if (settings.whatsappEnabled && ride.guestPhone) {
        const message = `Merhaba ${ride.guestName}, gezinti siraniz geldi! Sira No: ${ride.queueNumber}. Lutfen binis alanina geliniz.`;
        window.open(buildWhatsAppLink(ride.guestPhone, message), "_blank");
      }
    } catch (err) {
      console.error("Guest ride call error:", err);
      toast({ title: "Hata", variant: "destructive" });
    }
  }

  async function handleStart(ride: GuestRideRecord) {
    try {
      await updateGuestRide(ride.id, {
        status: "IN_PROGRESS",
        startedAt: new Date(),
      });
      toast({
        title: "Binis basladi",
        description: `#${ride.queueNumber} - ${ride.guestName} binise basladi.`,
      });
    } catch (err) {
      console.error("Guest ride start error:", err);
      toast({ title: "Hata", variant: "destructive" });
    }
  }

  async function handleComplete(ride: GuestRideRecord) {
    try {
      await updateGuestRide(ride.id, {
        status: "COMPLETED",
        completedAt: new Date(),
      });
      toast({
        title: "Gezinti tamamlandi",
        description: `#${ride.queueNumber} - ${ride.guestName} gezintisi tamamlandi.`,
      });
    } catch (err) {
      console.error("Guest ride complete error:", err);
      toast({ title: "Hata", variant: "destructive" });
    }
  }

  async function handleCancelConfirm() {
    if (!cancelTarget) return;
    try {
      await updateGuestRide(cancelTarget.id, { status: "CANCELLED" });
      toast({
        title: "Talep iptal edildi",
        description: `#${cancelTarget.queueNumber} - ${cancelTarget.guestName} iptal edildi.`,
      });
    } catch (err) {
      console.error("Guest ride cancel error:", err);
      toast({ title: "Hata", variant: "destructive" });
    } finally {
      setCancelTarget(null);
    }
  }

  async function handlePayConfirm() {
    if (!payTarget) return;
    try {
      const paymentId = await addPayment({
        memberId: "",
        userId: "",
        description: `Misafir gezinti - ${payTarget.guestName} (${payTarget.partySize} kisi)`,
        category: "guest_ride",
        amount: payTarget.amount,
        paidAmount: payTarget.amount,
        status: "PAID",
        dueDate: new Date(),
        paidDate: new Date(),
        guestName: payTarget.guestName,
        guestPhone: payTarget.guestPhone,
      });
      await updateGuestRide(payTarget.id, { isPaid: true, paymentId });
      toast({
        title: "Odeme alindi",
        description: `${payTarget.guestName} - ${formatCurrency(payTarget.amount)} odeme kaydedildi.`,
      });
    } catch (err) {
      console.error("Guest ride payment error:", err);
      toast({ title: "Hata", variant: "destructive" });
    } finally {
      setPayTarget(null);
    }
  }

  function handleWhatsAppInfo(ride: GuestRideRecord) {
    if (!ride.guestPhone) return;
    let message = `Merhaba ${ride.guestName}, gezinti kaydiniz: Sira No ${ride.queueNumber}, Durum: ${GUEST_RIDE_STATUS_LABELS[ride.status]}.`;
    if (ride.status === "WAITING") {
      message += ` Tahmini bekleme: ~${getEstimatedWaitMinutes(ride)} dk.`;
    }
    window.open(buildWhatsAppLink(ride.guestPhone, message), "_blank");
  }

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={4} className="lg:grid-cols-4 sm:grid-cols-2" />
        <LoadingSkeleton variant="card" count={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="h-16 w-16 text-destructive/50 mb-4" />
          <h3 className="text-lg font-semibold">Veri yuklenirken hata olustu</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">{error}</p>
        </div>
      </div>
    );
  }

  const createDisabled =
    saving ||
    !newGuestName.trim() ||
    !newPartySize ||
    (parseInt(newPartySize, 10) || 0) < 1 ||
    !newAmount ||
    isNaN(parseFloat(newAmount));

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
          <Footprints className="h-6 w-6" />
          Misafir Gezintileri
        </motion.h1>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="flex items-center gap-3"
        >
          <Input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-[160px]"
          />
          <Button onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Gezinti Talebi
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
                Toplam Talep
              </CardTitle>
              <ListOrdered className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-blue-700">{summary.total}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-amber-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Bekleyen
              </CardTitle>
              <Clock className="h-5 w-5 text-amber-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-amber-700">{summary.waiting}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-green-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Tamamlanan
              </CardTitle>
              <CheckCircle className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-700">{summary.completed}</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card className="border-l-4 border-l-emerald-500">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Gunun Geliri
              </CardTitle>
              <CircleDollarSign className="h-5 w-5 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-emerald-700">
                {formatCurrency(summary.revenue)}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Queue board */}
      {dayRides.length === 0 ? (
        <EmptyState
          icon={Footprints}
          title="Gezinti talebi yok"
          description="Secilen gun icin henuz misafir gezinti talebi bulunmuyor."
          action={{ label: "Yeni Gezinti Talebi", onClick: openCreateDialog }}
        />
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {dayRides.map((ride) => {
            const waitMinutes = getEstimatedWaitMinutes(ride);
            return (
              <motion.div key={ride.id} variants={cardVariants}>
                <Card
                  className={cn(
                    "transition-colors",
                    ride.status === "CANCELLED" && "opacity-60"
                  )}
                >
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      {/* Queue number */}
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                        <span className="text-xl font-bold text-primary">
                          #{ride.queueNumber}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{ride.guestName}</span>
                          <Badge
                            variant="outline"
                            className={cn("font-medium", STATUS_COLORS[ride.status])}
                          >
                            {GUEST_RIDE_STATUS_LABELS[ride.status]}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-medium",
                              ride.isPaid
                                ? "bg-green-100 text-green-800 border-green-200"
                                : "bg-red-100 text-red-800 border-red-200"
                            )}
                          >
                            {ride.isPaid ? "Odendi" : "Odenmedi"}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          {ride.guestPhone && (
                            <span className="flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5" />
                              {ride.guestPhone}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {ride.partySize} kisi
                          </span>
                          <span className="font-medium text-foreground">
                            {formatCurrency(ride.amount)}
                          </span>
                          {ride.status === "WAITING" && (
                            <span className="flex items-center gap-1 text-amber-700">
                              <Clock className="h-3.5 w-3.5" />
                              Tahmini bekleme: ~{waitMinutes} dk
                            </span>
                          )}
                        </div>
                        {ride.notes && (
                          <p className="text-xs text-muted-foreground truncate">
                            {ride.notes}
                          </p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        {ride.guestPhone && (
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8 text-green-600"
                            title="WhatsApp ile bilgilendir"
                            onClick={() => handleWhatsAppInfo(ride)}
                          >
                            <MessageCircle className="h-4 w-4" />
                          </Button>
                        )}
                        {!ride.isPaid && ride.status !== "CANCELLED" && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setPayTarget(ride)}
                          >
                            <Wallet className="mr-2 h-4 w-4" />
                            Odeme Al
                          </Button>
                        )}
                        {ride.status === "WAITING" && (
                          <Button size="sm" onClick={() => handleCall(ride)}>
                            <Bell className="mr-2 h-4 w-4" />
                            Sira Geldi
                          </Button>
                        )}
                        {ride.status === "CALLED" && (
                          <Button size="sm" onClick={() => handleStart(ride)}>
                            <Play className="mr-2 h-4 w-4" />
                            Binise Basla
                          </Button>
                        )}
                        {ride.status === "IN_PROGRESS" && (
                          <Button size="sm" onClick={() => handleComplete(ride)}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Tamamla
                          </Button>
                        )}
                        {ACTIVE_STATUSES.includes(ride.status) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-700"
                            onClick={() => setCancelTarget(ride)}
                          >
                            <XCircle className="mr-2 h-4 w-4" />
                            Iptal
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* ================================================================= */}
      {/* Create Dialog */}
      {/* ================================================================= */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Footprints className="h-5 w-5" />
              Yeni Gezinti Talebi
            </DialogTitle>
            <DialogDescription>
              Misafir icin ucretli gezinti talebi olusturun. Sira numarasi
              otomatik verilir.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Misafir Adi</Label>
              <Input
                placeholder="Ad Soyad"
                value={newGuestName}
                onChange={(e) => setNewGuestName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Telefon</Label>
              <Input
                placeholder="05XX XXX XX XX"
                value={newGuestPhone}
                onChange={(e) => setNewGuestPhone(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Kisi Sayisi</Label>
                <Input
                  type="number"
                  min="1"
                  value={newPartySize}
                  onChange={(e) => handlePartySizeChange(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Tutar (TL)</Label>
                <Input
                  type="number"
                  min="0"
                  value={newAmount}
                  onChange={(e) => {
                    setNewAmount(e.target.value);
                    setAmountEdited(true);
                  }}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Not</Label>
              <Textarea
                placeholder="Talep ile ilgili notlar..."
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Vazgec
            </Button>
            <Button onClick={handleCreate} disabled={createDisabled}>
              <Plus className="mr-2 h-4 w-4" />
              Kaydet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel confirm */}
      <ConfirmDialog
        open={cancelTarget !== null}
        onOpenChange={(open) => {
          if (!open) setCancelTarget(null);
        }}
        title="Talebi iptal et"
        description={
          cancelTarget
            ? `#${cancelTarget.queueNumber} - ${cancelTarget.guestName} adli misafirin gezinti talebi iptal edilecek. Emin misiniz?`
            : ""
        }
        onConfirm={handleCancelConfirm}
        confirmText="Iptal Et"
        cancelText="Vazgec"
        variant="destructive"
      />

      {/* Payment confirm */}
      <ConfirmDialog
        open={payTarget !== null}
        onOpenChange={(open) => {
          if (!open) setPayTarget(null);
        }}
        title="Odeme al"
        description={
          payTarget
            ? `${payTarget.guestName} (${payTarget.partySize} kisi) icin ${formatCurrency(payTarget.amount)} odeme kaydedilecek. Onayliyor musunuz?`
            : ""
        }
        onConfirm={handlePayConfirm}
        confirmText="Odeme Al"
        cancelText="Vazgec"
      />
    </motion.div>
  );
}
