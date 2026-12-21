"use client";

import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { type ColumnDef } from "@tanstack/react-table";
import {
  Wrench,
  Plus,
  AlertTriangle,
  Link,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowRightLeft,
  RefreshCw,
  Save,
  ChevronDown,
  CheckCircle2,
  Clock,
  X as XIcon,
  Calendar,
  DollarSign,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { DataTable } from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import { useEquipment, useEquipmentAssignments, useHorses, useClubUsers, useClubMutation } from "@/lib/hooks/use-club-data";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type EquipmentType =
  | "saddle"
  | "bridle"
  | "martingale"
  | "boots"
  | "blanket"
  | "other";

type EquipmentStatus = "ACTIVE" | "MAINTENANCE" | "RETIRED";

interface EquipmentRow {
  id: string;
  name: string;
  type: EquipmentType;
  status: EquipmentStatus;
  purchaseDate?: string;
  purchaseCost?: number;
  nextMaintenanceDate?: string;
  notes?: string;
  warrantyEndDate?: string;
  warrantyProvider?: string;
}

interface EquipmentAssignment {
  id: string;
  equipmentId: string;
  horseId: string;
  assignedAt: string;
  removedAt?: string;
}

interface HorseInfo {
  id: string;
  name: string;
  avatarColor: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const EQUIPMENT_TYPE_LABELS: Record<EquipmentType, string> = {
  saddle: "Eyer",
  bridle: "Baslik",
  martingale: "Martingal",
  boots: "Bot",
  blanket: "Camasir/Cul",
  other: "Diger",
};

const EQUIPMENT_STATUS_LABELS: Record<EquipmentStatus, string> = {
  ACTIVE: "Aktif",
  MAINTENANCE: "Bakimda",
  RETIRED: "Kaldirildi",
};

const EQUIPMENT_TYPE_COLORS: Record<EquipmentType, string> = {
  saddle: "bg-amber-100 text-amber-800 border-amber-200",
  bridle: "bg-blue-100 text-blue-800 border-blue-200",
  martingale: "bg-indigo-100 text-indigo-800 border-indigo-200",
  boots: "bg-green-100 text-green-800 border-green-200",
  blanket: "bg-purple-100 text-purple-800 border-purple-200",
  other: "bg-gray-100 text-gray-800 border-gray-200",
};

const EQUIPMENT_STATUS_COLORS: Record<EquipmentStatus, string> = {
  ACTIVE: "bg-green-100 text-green-700 border-green-200",
  MAINTENANCE: "bg-yellow-100 text-yellow-700 border-yellow-200",
  RETIRED: "bg-red-100 text-red-700 border-red-200",
};

const EQUIPMENT_TYPES: EquipmentType[] = [
  "saddle",
  "bridle",
  "martingale",
  "boots",
  "blanket",
  "other",
];

const EQUIPMENT_STATUSES: EquipmentStatus[] = [
  "ACTIVE",
  "MAINTENANCE",
  "RETIRED",
];

// Avatar colors for horses (cycled deterministically)
const HORSE_AVATAR_COLORS = [
  "bg-amber-500",
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-teal-500",
  "bg-orange-500",
  "bg-indigo-500",
  "bg-pink-500",
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(dateStr?: string): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatCurrency(amount?: number): string {
  if (amount == null) return "-";
  return amount.toLocaleString("tr-TR") + " TL";
}

function daysUntil(dateStr: string): number {
  const d = new Date(dateStr);
  const now = new Date();
  return Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function isMaintenanceWarning(dateStr?: string): boolean {
  if (!dateStr) return false;
  const days = daysUntil(dateStr);
  return days <= 7;
}

function isMaintenanceOverdue(dateStr?: string): boolean {
  if (!dateStr) return false;
  return daysUntil(dateStr) < 0;
}

function getWarrantyStatus(dateStr?: string): "active" | "expiring" | "expired" | null {
  if (!dateStr) return null;
  const days = daysUntil(dateStr);
  if (days < 0) return "expired";
  if (days <= 30) return "expiring";
  return "active";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.3, ease: "easeOut" },
  }),
};

// ---------------------------------------------------------------------------
// Zod Form Schemas
// ---------------------------------------------------------------------------

const equipmentFormSchema = z.object({
  name: z.string().min(2, "Ekipman adi en az 2 karakter olmalidir"),
  type: z.enum(["saddle", "bridle", "martingale", "boots", "blanket", "other"] as const),
  status: z.enum(["ACTIVE", "MAINTENANCE", "RETIRED"] as const),
  purchaseDate: z.string().optional(),
  purchaseCost: z.coerce.number().min(0).optional().or(z.literal("")),
  nextMaintenanceDate: z.string().optional(),
  warrantyEndDate: z.string().optional(),
  warrantyProvider: z.string().optional(),
  notes: z.string().optional(),
});

type EquipmentFormData = z.infer<typeof equipmentFormSchema>;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdminEquipmentPage() {
  const { toast } = useToast();

  // Firestore hooks
  const { data: rawEquipment, loading: equipmentLoading } = useEquipment();
  const { data: rawAssignments } = useEquipmentAssignments();
  const { data: rawHorses } = useHorses();
  const { data: rawUsers } = useClubUsers();
  const { addItem: addEquip, updateItem: updateEquip, removeItem: removeEquip } = useClubMutation("equipment");
  const { addItem: addAssignment, updateItem: updateAssignment, removeItem: removeAssignment } = useClubMutation("equipmentAssignments");

  // Convert raw Firestore data to typed objects
  const equipment: EquipmentRow[] = useMemo(
    () =>
      rawEquipment.map((r) => ({
        id: r.id as string,
        name: (r.name as string) ?? "",
        type: (r.type as EquipmentType) ?? "other",
        status: (r.status as EquipmentStatus) ?? "ACTIVE",
        purchaseDate: r.purchaseDate as string | undefined,
        purchaseCost: r.purchaseCost as number | undefined,
        nextMaintenanceDate: r.nextMaintenanceDate as string | undefined,
        notes: r.notes as string | undefined,
        warrantyEndDate: r.warrantyEndDate as string | undefined,
        warrantyProvider: r.warrantyProvider as string | undefined,
      })),
    [rawEquipment]
  );

  const assignments: EquipmentAssignment[] = useMemo(
    () =>
      rawAssignments.map((r) => ({
        id: r.id as string,
        equipmentId: (r.equipmentId as string) ?? "",
        horseId: (r.horseId as string) ?? "",
        assignedAt: (r.assignedAt as string) ?? "",
        removedAt: r.removedAt as string | undefined,
      })),
    [rawAssignments]
  );

  // Horse lookup from Firestore
  const horses: HorseInfo[] = useMemo(
    () =>
      rawHorses.map((r, i) => ({
        id: r.id as string,
        name: (r.name as string) ?? "",
        avatarColor: HORSE_AVATAR_COLORS[i % HORSE_AVATAR_COLORS.length],
      })),
    [rawHorses]
  );

  const [activeTab, setActiveTab] = useState("equipment");

  // Filters
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Dialog states
  const [equipmentDialogOpen, setEquipmentDialogOpen] = useState(false);
  const [editingEquipment, setEditingEquipment] = useState<EquipmentRow | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingEquipment, setDeletingEquipment] = useState<EquipmentRow | null>(null);
  const [assignmentDialogOpen, setAssignmentDialogOpen] = useState(false);
  const [assignmentHorseId, setAssignmentHorseId] = useState<string>("");
  const [assignmentEquipmentId, setAssignmentEquipmentId] = useState<string>("");
  const [statusChangeDialogOpen, setStatusChangeDialogOpen] = useState(false);
  const [statusChangeEquipment, setStatusChangeEquipment] = useState<EquipmentRow | null>(null);
  const [newStatus, setNewStatus] = useState<EquipmentStatus>("ACTIVE");
  const [statusChangeReason, setStatusChangeReason] = useState("");

  // Maintenance alerts section
  const [maintenanceAlertsOpen, setMaintenanceAlertsOpen] = useState(false);

  // ---------------------------------------------------------------------------
  // Computed
  // ---------------------------------------------------------------------------

  const activeAssignments = useMemo(
    () => assignments.filter((a) => !a.removedAt),
    [assignments]
  );

  const totalCount = equipment.length;
  const maintenanceCount = equipment.filter((eq) => eq.status === "MAINTENANCE").length;
  const assignedCount = useMemo(() => {
    const assignedIds = new Set(activeAssignments.map((a) => a.equipmentId));
    return assignedIds.size;
  }, [activeAssignments]);

  const filteredEquipment = useMemo(() => {
    let result = equipment;
    if (typeFilter !== "ALL") {
      result = result.filter((eq) => eq.type === typeFilter);
    }
    if (statusFilter !== "ALL") {
      result = result.filter((eq) => eq.status === statusFilter);
    }
    return result;
  }, [equipment, typeFilter, statusFilter]);

  const getAssignedHorse = (equipmentId: string): HorseInfo | null => {
    const assignment = activeAssignments.find((a) => a.equipmentId === equipmentId);
    if (!assignment) return null;
    return horses.find((h) => h.id === assignment.horseId) ?? null;
  };

  const unassignedEquipment = useMemo(() => {
    const assignedIds = new Set(activeAssignments.map((a) => a.equipmentId));
    return equipment.filter(
      (eq) => !assignedIds.has(eq.id) && eq.status === "ACTIVE"
    );
  }, [equipment, activeAssignments]);

  const maintenanceDueEquipment = useMemo(() => {
    return equipment.filter(
      (eq) =>
        eq.status !== "RETIRED" &&
        eq.nextMaintenanceDate &&
        isMaintenanceWarning(eq.nextMaintenanceDate)
    );
  }, [equipment]);

  // Group equipment by horse
  const horseEquipmentGroups = useMemo(() => {
    const groups: { horse: HorseInfo; equipmentList: EquipmentRow[]; assignmentList: EquipmentAssignment[] }[] = [];
    for (const horse of horses) {
      const horseAssignments = activeAssignments.filter((a) => a.horseId === horse.id);
      const eqList = horseAssignments
        .map((a) => equipment.find((eq) => eq.id === a.equipmentId))
        .filter(Boolean) as EquipmentRow[];
      groups.push({ horse, equipmentList: eqList, assignmentList: horseAssignments });
    }
    return groups;
  }, [equipment, activeAssignments, horses]);

  const unassignedForTab2 = useMemo(() => {
    const assignedIds = new Set(activeAssignments.map((a) => a.equipmentId));
    return equipment.filter((eq) => !assignedIds.has(eq.id) && eq.status !== "RETIRED");
  }, [equipment, activeAssignments]);

  // ---------------------------------------------------------------------------
  // Equipment Form
  // ---------------------------------------------------------------------------

  const form = useForm<EquipmentFormData>({
    resolver: zodResolver(equipmentFormSchema),
    defaultValues: {
      name: "",
      type: "saddle",
      status: "ACTIVE",
      purchaseDate: "",
      purchaseCost: "",
      nextMaintenanceDate: "",
      notes: "",
    },
  });

  useEffect(() => {
    if (equipmentDialogOpen) {
      if (editingEquipment) {
        form.reset({
          name: editingEquipment.name,
          type: editingEquipment.type,
          status: editingEquipment.status,
          purchaseDate: editingEquipment.purchaseDate ?? "",
          purchaseCost: editingEquipment.purchaseCost ?? "",
          nextMaintenanceDate: editingEquipment.nextMaintenanceDate ?? "",
          warrantyEndDate: editingEquipment.warrantyEndDate ?? "",
          warrantyProvider: editingEquipment.warrantyProvider ?? "",
          notes: editingEquipment.notes ?? "",
        });
      } else {
        form.reset({
          name: "",
          type: "saddle",
          status: "ACTIVE",
          purchaseDate: "",
          purchaseCost: "",
          nextMaintenanceDate: "",
          warrantyEndDate: "",
          warrantyProvider: "",
          notes: "",
        });
      }
    }
  }, [equipmentDialogOpen, editingEquipment, form]);

  const handleCreate = () => {
    setEditingEquipment(null);
    setEquipmentDialogOpen(true);
  };

  const handleEdit = (eq: EquipmentRow) => {
    setEditingEquipment(eq);
    setEquipmentDialogOpen(true);
  };

  const handleFormSubmit = async (data: EquipmentFormData) => {
    try {
      const payload: Record<string, unknown> = {
        name: data.name,
        type: data.type,
        status: data.status,
        purchaseDate: data.purchaseDate || null,
        purchaseCost: typeof data.purchaseCost === "number" ? data.purchaseCost : null,
        nextMaintenanceDate: data.nextMaintenanceDate || null,
        warrantyEndDate: data.warrantyEndDate || null,
        warrantyProvider: data.warrantyProvider || null,
        notes: data.notes || null,
      };

      if (editingEquipment) {
        await updateEquip(editingEquipment.id, payload);
        toast({
          title: "Ekipman guncellendi",
          description: `${data.name} basariyla guncellendi.`,
        });
      } else {
        await addEquip(payload);
        toast({
          title: "Ekipman eklendi",
          description: `${data.name} basariyla eklendi.`,
        });
      }
      setEquipmentDialogOpen(false);
      setEditingEquipment(null);
    } catch (err) {
      console.error("Ekipman kaydetme hatasi:", err);
      toast({ title: "Hata", description: "Ekipman kaydedilemedi.", variant: "destructive" });
    }
  };

  // ---------------------------------------------------------------------------
  // Delete
  // ---------------------------------------------------------------------------

  const handleDeleteClick = (eq: EquipmentRow) => {
    setDeletingEquipment(eq);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingEquipment) return;
    try {
      // Remove related assignments first
      const relatedAssignments = assignments.filter((a) => a.equipmentId === deletingEquipment.id);
      for (const a of relatedAssignments) {
        await removeAssignment(a.id);
      }
      await removeEquip(deletingEquipment.id);
      toast({
        title: "Ekipman silindi",
        description: `${deletingEquipment.name} basariyla silindi.`,
      });
    } catch (err) {
      console.error("Ekipman silme hatasi:", err);
      toast({ title: "Hata", description: "Ekipman silinemedi.", variant: "destructive" });
    }
    setDeleteDialogOpen(false);
    setDeletingEquipment(null);
  };

  // ---------------------------------------------------------------------------
  // Assignment
  // ---------------------------------------------------------------------------

  const handleOpenAssignDialog = (horseId?: string) => {
    setAssignmentHorseId(horseId ?? "");
    setAssignmentEquipmentId("");
    setAssignmentDialogOpen(true);
  };

  const handleAssign = async () => {
    if (!assignmentHorseId || !assignmentEquipmentId) return;
    try {
      await addAssignment({
        equipmentId: assignmentEquipmentId,
        horseId: assignmentHorseId,
        assignedAt: new Date().toISOString().split("T")[0],
      });
      const eqName = equipment.find((eq) => eq.id === assignmentEquipmentId)?.name ?? "";
      const horseName = horses.find((h) => h.id === assignmentHorseId)?.name ?? "";
      toast({
        title: "Ekipman atandi",
        description: `${eqName}, ${horseName} atina atandi.`,
      });
      setAssignmentDialogOpen(false);
      setAssignmentHorseId("");
      setAssignmentEquipmentId("");
    } catch (err) {
      console.error("Atama hatasi:", err);
      toast({ title: "Hata", description: "Ekipman atanamadi.", variant: "destructive" });
    }
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    try {
      await updateAssignment(assignmentId, {
        removedAt: new Date().toISOString().split("T")[0],
      });
      toast({
        title: "Atama kaldirildi",
        description: "Ekipman atamasidan kaldirildi.",
      });
    } catch (err) {
      console.error("Atama kaldirma hatasi:", err);
      toast({ title: "Hata", description: "Atama kaldirilamadi.", variant: "destructive" });
    }
  };

  const handleAssignFromTable = (eq: EquipmentRow) => {
    setAssignmentEquipmentId(eq.id);
    setAssignmentHorseId("");
    setAssignmentDialogOpen(true);
  };

  // ---------------------------------------------------------------------------
  // Status Change
  // ---------------------------------------------------------------------------

  const handleOpenStatusChange = (eq: EquipmentRow) => {
    setStatusChangeEquipment(eq);
    setNewStatus(eq.status === "ACTIVE" ? "MAINTENANCE" : "ACTIVE");
    setStatusChangeReason("");
    setStatusChangeDialogOpen(true);
  };

  const handleStatusChangeConfirm = async () => {
    if (!statusChangeEquipment) return;
    try {
      const payload: Record<string, unknown> = { status: newStatus };
      if (newStatus === "MAINTENANCE" && statusChangeReason) {
        payload.notes = statusChangeReason;
      }
      await updateEquip(statusChangeEquipment.id, payload);
      toast({
        title: "Durum guncellendi",
        description: `${statusChangeEquipment.name} durumu ${EQUIPMENT_STATUS_LABELS[newStatus]} olarak guncellendi.`,
      });
    } catch (err) {
      console.error("Durum guncelleme hatasi:", err);
      toast({ title: "Hata", description: "Durum guncellenemedi.", variant: "destructive" });
    }
    setStatusChangeDialogOpen(false);
    setStatusChangeEquipment(null);
  };

  // ---------------------------------------------------------------------------
  // Maintenance Done
  // ---------------------------------------------------------------------------

  const handleMaintenanceDone = async (eq: EquipmentRow) => {
    try {
      const nextDate = new Date();
      nextDate.setMonth(nextDate.getMonth() + 3);
      await updateEquip(eq.id, {
        status: "ACTIVE",
        nextMaintenanceDate: nextDate.toISOString().split("T")[0],
      });
      toast({
        title: "Bakim tamamlandi",
        description: `${eq.name} icin bakim yapildi olarak isaretlendi. Sonraki bakim 3 ay sonraya ayarlandi.`,
      });
    } catch (err) {
      console.error("Bakim guncelleme hatasi:", err);
      toast({ title: "Hata", description: "Bakim durumu guncellenemedi.", variant: "destructive" });
    }
  };

  // ---------------------------------------------------------------------------
  // Table Columns
  // ---------------------------------------------------------------------------

  const columns: ColumnDef<EquipmentRow>[] = [
    {
      accessorKey: "name",
      header: "Ekipman Adi",
      cell: ({ row }) => (
        <span className="font-semibold">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "type",
      header: "Tur",
      cell: ({ row }) => {
        const t = row.original.type;
        return (
          <Badge
            variant="outline"
            className={cn("font-medium", EQUIPMENT_TYPE_COLORS[t])}
          >
            {EQUIPMENT_TYPE_LABELS[t]}
          </Badge>
        );
      },
    },
    {
      accessorKey: "status",
      header: "Durum",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "assignedHorse",
      header: "Atanan At",
      cell: ({ row }) => {
        const horse = getAssignedHorse(row.original.id);
        if (!horse) {
          return <span className="text-muted-foreground">-</span>;
        }
        return (
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-bold",
                horse.avatarColor
              )}
            >
              {getInitials(horse.name)}
            </div>
            <span className="text-sm">{horse.name}</span>
          </div>
        );
      },
    },
    {
      accessorKey: "purchaseDate",
      header: "Alis Tarihi",
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">
          {formatDate(row.original.purchaseDate)}
        </span>
      ),
    },
    {
      accessorKey: "purchaseCost",
      header: "Alis Fiyati",
      cell: ({ row }) => (
        <span className="text-muted-foreground text-sm">
          {formatCurrency(row.original.purchaseCost)}
        </span>
      ),
    },
    {
      accessorKey: "nextMaintenanceDate",
      header: "Sonraki Bakim",
      cell: ({ row }) => {
        const dateStr = row.original.nextMaintenanceDate;
        if (!dateStr) {
          return <span className="text-muted-foreground text-sm">-</span>;
        }
        const overdue = isMaintenanceOverdue(dateStr);
        const warning = isMaintenanceWarning(dateStr);
        const days = daysUntil(dateStr);
        return (
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                "text-sm",
                overdue
                  ? "text-red-600 font-semibold"
                  : warning
                    ? "text-orange-600 font-medium"
                    : "text-muted-foreground"
              )}
            >
              {formatDate(dateStr)}
            </span>
            {overdue && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                {Math.abs(days)} gun gecikti
              </Badge>
            )}
            {!overdue && warning && (
              <Badge className="text-[10px] px-1.5 py-0 bg-orange-100 text-orange-700 border-orange-200">
                {days} gun
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      id: "warranty",
      header: "Garanti",
      cell: ({ row }) => {
        const dateStr = row.original.warrantyEndDate;
        const provider = row.original.warrantyProvider;
        const status = getWarrantyStatus(dateStr);
        if (!status) {
          return <span className="text-muted-foreground text-sm">-</span>;
        }
        const days = dateStr ? daysUntil(dateStr) : 0;
        return (
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-1.5">
              {status === "active" && (
                <Badge className="text-[10px] px-1.5 py-0 bg-green-100 text-green-700 border-green-200">
                  <ShieldCheck className="h-3 w-3 mr-0.5" />
                  Garantili
                </Badge>
              )}
              {status === "expiring" && (
                <Badge className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-700 border-amber-200">
                  <ShieldAlert className="h-3 w-3 mr-0.5" />
                  {days} gun kaldi
                </Badge>
              )}
              {status === "expired" && (
                <Badge className="text-[10px] px-1.5 py-0 bg-red-100 text-red-700 border-red-200">
                  <ShieldX className="h-3 w-3 mr-0.5" />
                  Suresi dolmus
                </Badge>
              )}
            </div>
            {dateStr && (
              <span className="text-[11px] text-muted-foreground">
                {formatDate(dateStr)}
              </span>
            )}
            {provider && (
              <span className="text-[11px] text-muted-foreground truncate max-w-[120px]">
                {provider}
              </span>
            )}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "Islemler",
      cell: ({ row }) => {
        const eq = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleAssignFromTable(eq)}>
                <Link className="mr-2 h-4 w-4" />
                Ata
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleOpenStatusChange(eq)}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Durumu Degistir
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleEdit(eq)}>
                <Pencil className="mr-2 h-4 w-4" />
                Duzenle
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleDeleteClick(eq)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Sil
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (equipmentLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wrench className="h-6 w-6" />
            Ekipman Yonetimi
          </h1>
          <p className="text-muted-foreground mt-1">
            Kulup ekipmanlarini yonetin, atlara atayin ve bakimlarini takip edin
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Ekipman
          </Button>
        </motion.div>
      </div>

      {/* Summary Cards */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <motion.div variants={staggerItem}>
          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <Wrench className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Toplam Ekipman
                </p>
                <p className="text-2xl font-bold">{totalCount}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem}>
          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-yellow-100 text-yellow-600">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Bakimda
                </p>
                <p className="text-2xl font-bold">{maintenanceCount}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={staggerItem}>
          <Card>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-600">
                <Link className="h-6 w-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">
                  Atanmis
                </p>
                <p className="text-2xl font-bold">{assignedCount}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Maintenance Alerts (Collapsible) */}
      {maintenanceDueEquipment.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => setMaintenanceAlertsOpen(!maintenanceAlertsOpen)}
            className="w-full flex items-center justify-between p-4 rounded-xl border bg-orange-50 border-orange-200 hover:bg-orange-100 transition-colors"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <span className="font-semibold text-orange-800">
                Bakim Uyarilari
              </span>
              <Badge className="bg-orange-200 text-orange-800 border-0">
                {maintenanceDueEquipment.length}
              </Badge>
            </div>
            <motion.div
              animate={{ rotate: maintenanceAlertsOpen ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-5 w-5 text-orange-600" />
            </motion.div>
          </motion.button>

          <AnimatePresence>
            {maintenanceAlertsOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="mt-3 space-y-2">
                  {maintenanceDueEquipment.map((eq) => {
                    const days = eq.nextMaintenanceDate
                      ? daysUntil(eq.nextMaintenanceDate)
                      : 0;
                    const overdue = days < 0;

                    return (
                      <motion.div
                        key={eq.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={cn(
                          "flex items-center justify-between p-4 rounded-lg border",
                          overdue
                            ? "bg-red-50 border-red-200"
                            : "bg-orange-50 border-orange-200"
                        )}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm truncate">
                            {eq.name}
                          </p>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px]",
                                EQUIPMENT_TYPE_COLORS[eq.type]
                              )}
                            >
                              {EQUIPMENT_TYPE_LABELS[eq.type]}
                            </Badge>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Sonraki bakim: {formatDate(eq.nextMaintenanceDate)}
                            </span>
                            {overdue && (
                              <Badge variant="destructive" className="text-[10px]">
                                {Math.abs(days)} gun gecikti
                              </Badge>
                            )}
                            {!overdue && (
                              <Badge className="text-[10px] bg-orange-100 text-orange-700 border-0">
                                {days} gun kaldi
                              </Badge>
                            )}
                          </div>
                        </div>
                        <motion.div whileTap={{ scale: 0.95 }}>
                          <Button
                            size="sm"
                            variant="outline"
                            className="ml-3 text-green-700 border-green-300 hover:bg-green-50"
                            onClick={() => handleMaintenanceDone(eq)}
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Bakim Yapildi
                          </Button>
                        </motion.div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="equipment">Tum Ekipmanlar</TabsTrigger>
          <TabsTrigger value="assignments">At Atamalari</TabsTrigger>
        </TabsList>

        {/* Tab 1: Tum Ekipmanlar */}
        <TabsContent value="equipment">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            {filteredEquipment.length === 0 &&
            (typeFilter !== "ALL" || statusFilter !== "ALL") ? (
              <EmptyState
                icon={Wrench}
                title="Ekipman Bulunamadi"
                description="Secilen filtrelere uygun ekipman bulunamadi."
                action={{
                  label: "Filtreleri Temizle",
                  onClick: () => {
                    setTypeFilter("ALL");
                    setStatusFilter("ALL");
                  },
                }}
              />
            ) : (
              <DataTable
                columns={columns}
                data={filteredEquipment}
                searchKey="name"
                searchPlaceholder="Ekipman adi ile ara..."
                filterComponent={
                  <div className="flex items-center gap-2">
                    <Select value={typeFilter} onValueChange={setTypeFilter}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Tur" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Tum Turler</SelectItem>
                        {EQUIPMENT_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {EQUIPMENT_TYPE_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                      <SelectTrigger className="w-[150px]">
                        <SelectValue placeholder="Durum" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Tum Durumlar</SelectItem>
                        {EQUIPMENT_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {EQUIPMENT_STATUS_LABELS[s]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                }
              />
            )}
          </motion.div>
        </TabsContent>

        {/* Tab 2: At Atamalari */}
        <TabsContent value="assignments">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
              className="space-y-6"
            >
              {horseEquipmentGroups.map(({ horse, equipmentList, assignmentList }) => (
                <motion.div key={horse.id} variants={staggerItem}>
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg flex items-center gap-3">
                          <Avatar className="h-10 w-10">
                            <AvatarFallback
                              className={cn(
                                "text-white font-bold text-sm",
                                horse.avatarColor
                              )}
                            >
                              {getInitials(horse.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <span>{horse.name}</span>
                            <p className="text-sm font-normal text-muted-foreground">
                              {equipmentList.length} ekipman atanmis
                            </p>
                          </div>
                        </CardTitle>
                        <motion.div whileTap={{ scale: 0.95 }}>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenAssignDialog(horse.id)}
                          >
                            <Plus className="h-4 w-4 mr-1" />
                            Ekipman Ata
                          </Button>
                        </motion.div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {equipmentList.length === 0 ? (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="text-center py-8"
                        >
                          <Wrench className="h-10 w-10 mx-auto mb-2 opacity-30 text-muted-foreground" />
                          <p className="text-sm text-muted-foreground">
                            Bu ata henuz ekipman atanmamis.
                          </p>
                        </motion.div>
                      ) : (
                        <motion.div
                          variants={staggerContainer}
                          initial="hidden"
                          animate="visible"
                          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                        >
                          {equipmentList.map((eq) => {
                            const assignment = assignmentList.find(
                              (a) => a.equipmentId === eq.id
                            );

                            return (
                              <motion.div
                                key={eq.id}
                                variants={staggerItem}
                                className={cn(
                                  "rounded-lg border p-4 transition-all",
                                  eq.status === "MAINTENANCE"
                                    ? "border-yellow-300 bg-yellow-50/50"
                                    : "border-muted"
                                )}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-sm truncate">
                                      {eq.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[10px]",
                                          EQUIPMENT_TYPE_COLORS[eq.type]
                                        )}
                                      >
                                        {EQUIPMENT_TYPE_LABELS[eq.type]}
                                      </Badge>
                                      <Badge
                                        variant="outline"
                                        className={cn(
                                          "text-[10px]",
                                          EQUIPMENT_STATUS_COLORS[eq.status]
                                        )}
                                      >
                                        {EQUIPMENT_STATUS_LABELS[eq.status]}
                                      </Badge>
                                    </div>
                                  </div>
                                  {assignment && (
                                    <motion.div whileTap={{ scale: 0.95 }}>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                                        onClick={() =>
                                          handleRemoveAssignment(assignment.id)
                                        }
                                      >
                                        <XIcon className="h-4 w-4" />
                                      </Button>
                                    </motion.div>
                                  )}
                                </div>
                                {assignment && (
                                  <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    Atanma: {formatDate(assignment.assignedAt)}
                                  </p>
                                )}
                              </motion.div>
                            );
                          })}
                        </motion.div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>

            {/* Unassigned Equipment */}
            {unassignedForTab2.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Wrench className="h-5 w-5 text-muted-foreground" />
                      Atanmamis Ekipmanlar
                      <Badge variant="secondary">{unassignedForTab2.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <motion.div
                      variants={staggerContainer}
                      initial="hidden"
                      animate="visible"
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
                    >
                      {unassignedForTab2.map((eq) => (
                        <motion.div
                          key={eq.id}
                          variants={staggerItem}
                          className="rounded-lg border border-dashed border-muted-foreground/30 p-4"
                        >
                          <p className="font-semibold text-sm truncate">
                            {eq.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px]",
                                EQUIPMENT_TYPE_COLORS[eq.type]
                              )}
                            >
                              {EQUIPMENT_TYPE_LABELS[eq.type]}
                            </Badge>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px]",
                                EQUIPMENT_STATUS_COLORS[eq.status]
                              )}
                            >
                              {EQUIPMENT_STATUS_LABELS[eq.status]}
                            </Badge>
                          </div>
                          <motion.div whileTap={{ scale: 0.95 }} className="mt-3">
                            <Button
                              size="sm"
                              variant="outline"
                              className="w-full"
                              onClick={() => {
                                setAssignmentEquipmentId(eq.id);
                                setAssignmentHorseId("");
                                setAssignmentDialogOpen(true);
                              }}
                            >
                              <Link className="h-3.5 w-3.5 mr-1" />
                              Ata Ata
                            </Button>
                          </motion.div>
                        </motion.div>
                      ))}
                    </motion.div>
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </motion.div>
        </TabsContent>
      </Tabs>

      {/* ================================================================= */}
      {/* DIALOGS                                                           */}
      {/* ================================================================= */}

      {/* Equipment Form Dialog (Create / Edit) */}
      <Dialog open={equipmentDialogOpen} onOpenChange={setEquipmentDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingEquipment ? "Ekipman Duzenle" : "Yeni Ekipman Ekle"}
            </DialogTitle>
            <DialogDescription>
              {editingEquipment
                ? "Ekipman bilgilerini guncellemek icin formu duzenleyin."
                : "Yeni bir ekipman eklemek icin asagidaki formu doldurun."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(handleFormSubmit)}
              className="space-y-5"
            >
              <motion.div
                custom={0}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Ekipman Adi *</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: Wintec 500 Eyer" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={1}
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
                      <FormLabel>Tur</FormLabel>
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
                          {EQUIPMENT_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {EQUIPMENT_TYPE_LABELS[t]}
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
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Durum</FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        value={field.value}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Durum seciniz" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {EQUIPMENT_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {EQUIPMENT_STATUS_LABELS[s]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={2}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 gap-4"
              >
                <FormField
                  control={form.control}
                  name="purchaseDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alis Tarihi</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="purchaseCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alis Fiyati (TL)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          inputMode="numeric"
                          placeholder="0"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={3}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
              >
                <FormField
                  control={form.control}
                  name="nextMaintenanceDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sonraki Bakim Tarihi</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={4}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 gap-4"
              >
                <FormField
                  control={form.control}
                  name="warrantyEndDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Garanti Bitis Tarihi</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="warrantyProvider"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Garanti Saglayici</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: Wintec Turkiye" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={5}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
              >
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notlar</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Ekipman hakkinda ek notlar..."
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEquipmentDialogOpen(false)}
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

      {/* Assignment Dialog */}
      <Dialog open={assignmentDialogOpen} onOpenChange={setAssignmentDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5" />
              Ekipman Ata
            </DialogTitle>
            <DialogDescription>
              Bir ata ekipman atamak icin asagidaki secenekleri doldurun.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div>
              <label className="block text-sm font-medium mb-2">
                At Secimi
              </label>
              <Select
                value={assignmentHorseId}
                onValueChange={setAssignmentHorseId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="At seciniz" />
                </SelectTrigger>
                <SelectContent>
                  {horses.map((h) => (
                    <SelectItem key={h.id} value={h.id}>
                      {h.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Ekipman Secimi
              </label>
              <Select
                value={assignmentEquipmentId}
                onValueChange={setAssignmentEquipmentId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Ekipman seciniz" />
                </SelectTrigger>
                <SelectContent>
                  {unassignedEquipment.map((eq) => (
                    <SelectItem key={eq.id} value={eq.id}>
                      {eq.name} ({EQUIPMENT_TYPE_LABELS[eq.type]})
                    </SelectItem>
                  ))}
                  {unassignedEquipment.length === 0 && (
                    <SelectItem value="__none" disabled>
                      Atanabilecek ekipman yok
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Show current assignments for selected horse */}
            {assignmentHorseId && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3"
              >
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  Mevcut Atamalar:
                </p>
                {(() => {
                  const currentAssignments = activeAssignments.filter(
                    (a) => a.horseId === assignmentHorseId
                  );
                  if (currentAssignments.length === 0) {
                    return (
                      <p className="text-sm text-muted-foreground italic">
                        Bu ata henuz ekipman atanmamis.
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-1.5">
                      {currentAssignments.map((a) => {
                        const eq = equipment.find(
                          (e) => e.id === a.equipmentId
                        );
                        if (!eq) return null;
                        return (
                          <div
                            key={a.id}
                            className="flex items-center gap-2 text-sm p-2 rounded-md bg-muted/50"
                          >
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-[10px]",
                                EQUIPMENT_TYPE_COLORS[eq.type]
                              )}
                            >
                              {EQUIPMENT_TYPE_LABELS[eq.type]}
                            </Badge>
                            <span>{eq.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </motion.div>
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setAssignmentDialogOpen(false)}
            >
              Iptal
            </Button>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                onClick={handleAssign}
                disabled={!assignmentHorseId || !assignmentEquipmentId}
              >
                <Link className="mr-2 h-4 w-4" />
                Ata
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Change Dialog */}
      <Dialog
        open={statusChangeDialogOpen}
        onOpenChange={setStatusChangeDialogOpen}
      >
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              Durumu Degistir
            </DialogTitle>
            <DialogDescription>
              {statusChangeEquipment?.name} icin yeni durumu secin.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            <div>
              <label className="block text-sm font-medium mb-2">
                Mevcut Durum
              </label>
              <div className="flex items-center">
                {statusChangeEquipment && (
                  <StatusBadge status={statusChangeEquipment.status} />
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Yeni Durum
              </label>
              <Select
                value={newStatus}
                onValueChange={(v) => setNewStatus(v as EquipmentStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EQUIPMENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {EQUIPMENT_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {newStatus === "MAINTENANCE" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <label className="block text-sm font-medium mb-2">
                  Neden
                </label>
                <Textarea
                  value={statusChangeReason}
                  onChange={(e) => setStatusChangeReason(e.target.value)}
                  placeholder="Bakima alinma nedenini aciklayiniz..."
                  rows={3}
                />
              </motion.div>
            )}
          </div>

          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => setStatusChangeDialogOpen(false)}
            >
              Iptal
            </Button>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button onClick={handleStatusChangeConfirm}>
                <RefreshCw className="mr-2 h-4 w-4" />
                Guncelle
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Ekipmani Sil"
        description={`${deletingEquipment?.name} adli ekipmani silmek istediginizden emin misiniz? Bu islem geri alinamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="Iptal"
        variant="destructive"
      />
    </motion.div>
  );
}
