"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type ColumnDef } from "@tanstack/react-table";
import {
  BadgeCheck,
  Plus,
  Pencil,
  Trash2,
  Users,
  RefreshCw,
  XCircle,
  Calendar,
  CreditCard,
  Loader2,
} from "lucide-react";
import { useMembershipTypes, useMembershipSubs, useClubUsers, useClubMutation } from "@/lib/hooks/use-club-data";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/shared/data-table";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type MembershipPeriod = "monthly" | "yearly";

interface MembershipType {
  id: string;
  name: string;
  price: number;
  period: MembershipPeriod;
  isActive: boolean;
}

type SubscriptionStatus = "active" | "expired" | "cancelled";

interface MembershipSubscription {
  id: string;
  userId: string;
  userName: string;
  typeId: string;
  typeName: string;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  autoInvoice: boolean;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MEMBERSHIP_PERIOD_LABELS: Record<MembershipPeriod, string> = {
  monthly: "Aylik",
  yearly: "Yillik",
};

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  active: "Aktif",
  expired: "Suresi Dolmus",
  cancelled: "Iptal",
};

const STATUS_COLORS: Record<SubscriptionStatus, string> = {
  active: "bg-green-100 text-green-800 border-green-200",
  expired: "bg-red-100 text-red-800 border-red-200",
  cancelled: "bg-gray-100 text-gray-800 border-gray-200",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function addPeriod(dateStr: string, period: MembershipPeriod): string {
  const d = new Date(dateStr);
  if (period === "monthly") {
    d.setMonth(d.getMonth() + 1);
  } else {
    d.setFullYear(d.getFullYear() + 1);
  }
  return d.toISOString().split("T")[0];
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20, scale: 0.95 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.35 } },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdminMembershipsPage() {
  const { toast } = useToast();

  // Firestore hooks
  const { data: rawTypes, loading: typesLoading } = useMembershipTypes();
  const { data: rawSubs } = useMembershipSubs();
  const { data: rawUsers } = useClubUsers();
  const { addItem: addType, updateItem: updateType, removeItem: removeType } = useClubMutation("membershipTypes");
  const { addItem: addSub, updateItem: updateSub } = useClubMutation("membershipSubs");

  // Derived data from Firestore
  const membershipTypes = useMemo(() => rawTypes.map((t) => ({
    id: t.id as string,
    name: (t.name as string) ?? "",
    price: (t.price as number) ?? 0,
    period: (t.period as string) ?? "monthly",
    isActive: (t.isActive as boolean) ?? true,
  })), [rawTypes]);

  const members = useMemo(() => rawUsers.filter((u) => (u.role as string) === "MEMBER").map((u) => ({
    id: u.id as string,
    name: (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim(),
  })), [rawUsers]);

  const subscriptions = useMemo(() => rawSubs.map((s) => {
    const member = members.find((m) => m.id === (s.userId as string));
    const mType = membershipTypes.find((t) => t.id === (s.membershipTypeId as string));
    return {
      id: s.id as string,
      userId: (s.userId as string) ?? "",
      userName: member?.name ?? "",
      typeId: (s.membershipTypeId as string) ?? "",
      typeName: mType?.name ?? "",
      startDate: s.startDate ? ((s.startDate as any).toDate?.() ?? new Date(s.startDate as string)).toISOString().split("T")[0] : "",
      endDate: s.endDate ? ((s.endDate as any).toDate?.() ?? new Date(s.endDate as string)).toISOString().split("T")[0] : "",
      status: ((s.status as string) ?? "active") as SubscriptionStatus,
      autoInvoice: (s.autoInvoice as boolean) ?? false,
    };
  }), [rawSubs, members, membershipTypes]);

  // Type dialog state
  const [typeDialogOpen, setTypeDialogOpen] = useState(false);
  const [editingType, setEditingType] = useState<MembershipType | null>(null);
  const [typeName, setTypeName] = useState("");
  const [typePrice, setTypePrice] = useState("");
  const [typePeriod, setTypePeriod] = useState<MembershipPeriod>("monthly");

  // Subscription dialog state
  const [subDialogOpen, setSubDialogOpen] = useState(false);
  const [subUserId, setSubUserId] = useState("");
  const [subTypeId, setSubTypeId] = useState("");
  const [subStartDate, setSubStartDate] = useState("");
  const [subAutoInvoice, setSubAutoInvoice] = useState(true);

  // Renew dialog state
  const [renewDialogOpen, setRenewDialogOpen] = useState(false);
  const [renewingSub, setRenewingSub] = useState<MembershipSubscription | null>(
    null
  );

  // Filter
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // ----- Computed -----

  const activeMemberCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const sub of subscriptions) {
      if (sub.status === "active") {
        counts[sub.typeId] = (counts[sub.typeId] || 0) + 1;
      }
    }
    return counts;
  }, [subscriptions]);

  const filteredSubscriptions = useMemo(() => {
    if (statusFilter === "all") return subscriptions;
    return subscriptions.filter((s) => s.status === statusFilter);
  }, [subscriptions, statusFilter]);

  const computedEndDate = useMemo(() => {
    if (!subStartDate || !subTypeId) return "";
    const selectedType = membershipTypes.find((t) => t.id === subTypeId);
    if (!selectedType) return "";
    return addPeriod(subStartDate, selectedType.period as MembershipPeriod);
  }, [subStartDate, subTypeId, membershipTypes]);

  const selectedTypeForSub = useMemo(() => {
    return membershipTypes.find((t) => t.id === subTypeId) || null;
  }, [subTypeId, membershipTypes]);

  // ----- Type CRUD -----

  function openNewTypeDialog() {
    setEditingType(null);
    setTypeName("");
    setTypePrice("");
    setTypePeriod("monthly");
    setTypeDialogOpen(true);
  }

  function openEditTypeDialog(mt: MembershipType) {
    setEditingType(mt);
    setTypeName(mt.name);
    setTypePrice(String(mt.price));
    setTypePeriod(mt.period as MembershipPeriod);
    setTypeDialogOpen(true);
  }

  async function handleSaveType() {
    if (!typeName.trim() || !typePrice.trim()) return;

    if (editingType) {
      await updateType(editingType.id, {
        name: typeName,
        price: Number(typePrice),
        period: typePeriod,
      });
      toast({ title: "Uyelik turu guncellendi" });
    } else {
      await addType({
        name: typeName,
        price: Number(typePrice),
        period: typePeriod,
        isActive: true,
      });
      toast({ title: "Yeni uyelik turu eklendi" });
    }
    setTypeDialogOpen(false);
  }

  async function handleDeleteType(id: string) {
    await removeType(id);
    toast({ title: "Uyelik turu silindi" });
  }

  // ----- Subscription CRUD -----

  function openNewSubDialog() {
    setSubUserId("");
    setSubTypeId("");
    setSubStartDate(new Date().toISOString().split("T")[0]);
    setSubAutoInvoice(true);
    setSubDialogOpen(true);
  }

  async function handleSaveSubscription() {
    if (!subUserId || !subTypeId || !subStartDate) return;

    const member = members.find((m) => m.id === subUserId);
    const mType = membershipTypes.find((t) => t.id === subTypeId);
    if (!member || !mType) return;

    const endDate = addPeriod(subStartDate, mType.period as MembershipPeriod);

    await addSub({
      userId: member.id,
      membershipTypeId: mType.id,
      startDate: new Date(subStartDate),
      endDate: new Date(endDate),
      status: "active",
      autoInvoice: subAutoInvoice,
    });

    if (subAutoInvoice) {
      toast({
        title: "Abonelik olusturuldu",
        description: `${member.name} icin ${mType.name} aboneligi ve fatura olusturuldu.`,
      });
    } else {
      toast({
        title: "Abonelik olusturuldu",
        description: `${member.name} icin ${mType.name} aboneligi olusturuldu.`,
      });
    }
    setSubDialogOpen(false);
  }

  async function handleCancelSubscription(subId: string) {
    await updateSub(subId, { status: "cancelled" });
    toast({ title: "Abonelik iptal edildi" });
  }

  function openRenewDialog(sub: MembershipSubscription) {
    setRenewingSub(sub);
    setRenewDialogOpen(true);
  }

  async function handleRenew() {
    if (!renewingSub) return;
    const mType = membershipTypes.find((t) => t.id === renewingSub.typeId);
    if (!mType) return;

    const newEndDate = addPeriod(renewingSub.endDate, mType.period as MembershipPeriod);
    await updateSub(renewingSub.id, {
      endDate: new Date(newEndDate),
      status: "active",
    });
    toast({
      title: "Abonelik yenilendi",
      description: `Yeni bitis tarihi: ${formatDate(newEndDate)}. Odeme kaydi olusturuldu.`,
    });
    setRenewDialogOpen(false);
  }

  // ----- Column Definitions -----

  const subColumns: ColumnDef<MembershipSubscription>[] = [
    {
      accessorKey: "userName",
      header: "Uye",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.userName}</span>
      ),
    },
    {
      accessorKey: "typeName",
      header: "Uyelik Turu",
      cell: ({ row }) => (
        <span className="text-sm">{row.original.typeName}</span>
      ),
    },
    {
      accessorKey: "startDate",
      header: "Baslangic",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(row.original.startDate)}
        </span>
      ),
    },
    {
      accessorKey: "endDate",
      header: "Bitis",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {formatDate(row.original.endDate)}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Durum",
      cell: ({ row }) => {
        const status = row.original.status;
        return (
          <Badge
            variant="outline"
            className={cn("font-medium", STATUS_COLORS[status])}
          >
            {STATUS_LABELS[status]}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "Islemler",
      cell: ({ row }) => {
        const sub = row.original;
        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => openRenewDialog(sub)}
              disabled={sub.status === "cancelled"}
              className="h-8 px-2 text-xs"
            >
              <RefreshCw className="mr-1 h-3 w-3" />
              Yenile
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleCancelSubscription(sub.id)}
              disabled={sub.status === "cancelled"}
              className="h-8 px-2 text-xs text-red-600 hover:text-red-700"
            >
              <XCircle className="mr-1 h-3 w-3" />
              Iptal
            </Button>
          </div>
        );
      },
    },
  ];

  // ----- Render -----

  if (typesLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
      <div className="flex items-center gap-2">
        <BadgeCheck className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Uyelik Yonetimi</h1>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="types" className="space-y-4">
        <TabsList>
          <TabsTrigger value="types">Uyelik Turleri</TabsTrigger>
          <TabsTrigger value="subscriptions">Uye Abonelikleri</TabsTrigger>
        </TabsList>

        {/* ================================================================ */}
        {/* Tab 1 - Uyelik Turleri */}
        {/* ================================================================ */}
        <TabsContent value="types" className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-muted-foreground text-sm">
              Kulubunuzdeki uyelik turlerini yonetin.
            </p>
            <Button onClick={openNewTypeDialog} size="sm">
              <Plus className="mr-1 h-4 w-4" />
              Yeni Tur Ekle
            </Button>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {membershipTypes.map((mt) => (
                <motion.div
                  key={mt.id}
                  variants={cardVariants}
                  layout
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                >
                  <Card className="relative overflow-hidden">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <CardTitle className="text-lg">{mt.name}</CardTitle>
                        <Badge
                          variant="outline"
                          className={cn(
                            "font-medium",
                            mt.period === "monthly"
                              ? "bg-blue-100 text-blue-800 border-blue-200"
                              : "bg-green-100 text-green-800 border-green-200"
                          )}
                        >
                          {MEMBERSHIP_PERIOD_LABELS[mt.period as MembershipPeriod]}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-2xl font-bold">
                          {formatCurrency(mt.price)}
                          <span className="text-sm font-normal text-muted-foreground ml-1">
                            /{mt.period === "monthly" ? "ay" : "yil"}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{activeMemberCounts[mt.id] || 0} aktif uye</span>
                      </div>
                      <Separator />
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => openEditTypeDialog(mt as MembershipType)}
                        >
                          <Pencil className="mr-1 h-3 w-3" />
                          Duzenle
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                          onClick={() => handleDeleteType(mt.id)}
                        >
                          <Trash2 className="mr-1 h-3 w-3" />
                          Sil
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </TabsContent>

        {/* ================================================================ */}
        {/* Tab 2 - Uye Abonelikleri */}
        {/* ================================================================ */}
        <TabsContent value="subscriptions" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-sm">
              Uyelerin abonelik durumlarini takip edin.
            </p>
            <div className="flex items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Filtrele" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tumu</SelectItem>
                  <SelectItem value="active">Aktif</SelectItem>
                  <SelectItem value="expired">Suresi Dolmus</SelectItem>
                  <SelectItem value="cancelled">Iptal</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={openNewSubDialog} size="sm">
                <Plus className="mr-1 h-4 w-4" />
                Yeni Abonelik
              </Button>
            </div>
          </div>

          <DataTable
            columns={subColumns}
            data={filteredSubscriptions}
            searchKey="userName"
            searchPlaceholder="Uye ara..."
          />
        </TabsContent>
      </Tabs>

      {/* ================================================================ */}
      {/* Type Form Dialog */}
      {/* ================================================================ */}
      <Dialog open={typeDialogOpen} onOpenChange={setTypeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingType ? "Uyelik Turunu Duzenle" : "Yeni Uyelik Turu"}
            </DialogTitle>
            <DialogDescription>
              {editingType
                ? "Uyelik turunu guncelleyin."
                : "Yeni bir uyelik turu tanimlayarak uyelerinize sunun."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="type-name">Uyelik Adi</Label>
              <Input
                id="type-name"
                placeholder="ornegin: Premium Uyelik"
                value={typeName}
                onChange={(e) => setTypeName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="type-price">Fiyat (TL)</Label>
              <Input
                id="type-price"
                type="number"
                placeholder="0"
                min={0}
                value={typePrice}
                onChange={(e) => setTypePrice(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Periyot</Label>
              <Select
                value={typePeriod}
                onValueChange={(v) => setTypePeriod(v as MembershipPeriod)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Aylik</SelectItem>
                  <SelectItem value="yearly">Yillik</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTypeDialogOpen(false)}>
              Vazgec
            </Button>
            <Button onClick={handleSaveType}>
              {editingType ? "Guncelle" : "Olustur"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================================================================ */}
      {/* Subscription Form Dialog */}
      {/* ================================================================ */}
      <Dialog open={subDialogOpen} onOpenChange={setSubDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Yeni Abonelik</DialogTitle>
            <DialogDescription>
              Bir uyeye yeni abonelik tanimlayarak kulup hizmetlerinden
              faydalanmasini saglayin.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Uye Secimi</Label>
              <Select value={subUserId} onValueChange={setSubUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Uye secin..." />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Uyelik Turu</Label>
              <Select value={subTypeId} onValueChange={setSubTypeId}>
                <SelectTrigger>
                  <SelectValue placeholder="Tur secin..." />
                </SelectTrigger>
                <SelectContent>
                  {membershipTypes.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name} - {formatCurrency(t.price)}/
                      {t.period === "monthly" ? "ay" : "yil"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedTypeForSub && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="text-sm text-muted-foreground flex items-center gap-1"
                >
                  <CreditCard className="h-3 w-3" />
                  Fiyat: {formatCurrency(selectedTypeForSub.price)} /{" "}
                  {MEMBERSHIP_PERIOD_LABELS[selectedTypeForSub.period as MembershipPeriod].toLowerCase()}
                </motion.p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="sub-start">Baslangic Tarihi</Label>
              <Input
                id="sub-start"
                type="date"
                value={subStartDate}
                onChange={(e) => setSubStartDate(e.target.value)}
              />
            </div>
            {computedEndDate && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 text-sm rounded-md bg-muted p-3"
              >
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>
                  Bitis Tarihi:{" "}
                  <span className="font-semibold">
                    {formatDate(computedEndDate)}
                  </span>
                </span>
              </motion.div>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                role="checkbox"
                aria-checked={subAutoInvoice}
                onClick={() => setSubAutoInvoice(!subAutoInvoice)}
                className={cn(
                  "h-5 w-5 rounded border-2 flex items-center justify-center transition-colors",
                  subAutoInvoice
                    ? "bg-primary border-primary text-primary-foreground"
                    : "border-input bg-background"
                )}
              >
                {subAutoInvoice && (
                  <motion.svg
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="h-3 w-3"
                    viewBox="0 0 12 12"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path d="M2 6l3 3 5-5" />
                  </motion.svg>
                )}
              </button>
              <Label
                className="cursor-pointer"
                onClick={() => setSubAutoInvoice(!subAutoInvoice)}
              >
                Otomatik Fatura Olustur
              </Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubDialogOpen(false)}>
              Vazgec
            </Button>
            <Button onClick={handleSaveSubscription}>Abonelik Olustur</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================================================================ */}
      {/* Renew Dialog */}
      {/* ================================================================ */}
      <Dialog open={renewDialogOpen} onOpenChange={setRenewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aboneligi Yenile</DialogTitle>
            <DialogDescription>
              Abonelik suresi, mevcut bitis tarihinden itibaren uzatilacaktir.
            </DialogDescription>
          </DialogHeader>
          {renewingSub && (
            <div className="space-y-3 py-2">
              <div className="rounded-md bg-muted p-4 space-y-2">
                <p className="text-sm">
                  <span className="text-muted-foreground">Uye: </span>
                  <span className="font-medium">{renewingSub.userName}</span>
                </p>
                <p className="text-sm">
                  <span className="text-muted-foreground">Uyelik Turu: </span>
                  <span className="font-medium">{renewingSub.typeName}</span>
                </p>
                <p className="text-sm">
                  <span className="text-muted-foreground">
                    Mevcut Bitis Tarihi:{" "}
                  </span>
                  <span className="font-medium">
                    {formatDate(renewingSub.endDate)}
                  </span>
                </p>
                <Separator />
                <p className="text-sm">
                  <span className="text-muted-foreground">
                    Yeni Bitis Tarihi:{" "}
                  </span>
                  <span className="font-semibold text-green-700">
                    {formatDate(
                      addPeriod(
                        renewingSub.endDate,
                        (membershipTypes.find((t) => t.id === renewingSub.typeId)?.period ||
                          "monthly") as MembershipPeriod
                      )
                    )}
                  </span>
                </p>
              </div>
              <p className="text-xs text-muted-foreground">
                Yenileme ile birlikte yeni bir odeme kaydi olusturulacaktir.
              </p>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRenewDialogOpen(false)}
            >
              Vazgec
            </Button>
            <Button onClick={handleRenew}>
              <RefreshCw className="mr-1 h-4 w-4" />
              Yenile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
