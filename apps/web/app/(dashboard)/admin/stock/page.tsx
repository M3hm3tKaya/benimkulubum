"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { type ColumnDef } from "@tanstack/react-table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Package,
  Plus,
  ArrowDownCircle,
  ArrowUpCircle,
  AlertTriangle,
  Banknote,
  MoreHorizontal,
  Pencil,
  Trash2,
  ArrowDown,
  ArrowUp,
  RefreshCw,
  History,
  Trash,
  Ban,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Clock,
} from "lucide-react";
import { useStockItems, useClubMutation, useClubCollection, useStockCategories, useClubUsers, useHorses } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { useUserMap, useHorseMap } from "@/lib/hooks/use-entity-maps";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useToast } from "@/components/ui/use-toast";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  STOCK_CATEGORY_LABELS,
  STOCK_UNIT_LABELS,
  STOCK_CATEGORIES,
  STOCK_UNITS,
  SYSTEM_STOCK_CATEGORIES,
  STOCK_OWNERSHIP_LABELS,
  STOCK_OWNERSHIPS,
} from "@benimkulubum/shared";
import type { StockCategory, StockUnit, StockOwnership } from "@benimkulubum/shared";
import { StockCategoryManager, type StockCategoryItem } from "@/components/stock/stock-category-manager";

// ---------------------------------------------------------------------------
// Local Types
// ---------------------------------------------------------------------------

interface StockItemRow {
  id: string;
  name: string;
  category: string;
  unit: StockUnit;
  currentQuantity: number;
  minimumQuantity: number;
  unitPrice: number;
  supplierName?: string;
  createdAt: string;
  ownership: string;
  ownerId?: string;
  vendorName?: string;
  vendorContact?: string;
  assignedHorseId?: string;
  expiryDate?: string;
}

interface StockMovementRow {
  id: string;
  stockItemId: string;
  stockItemName: string;
  type: string;
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason?: string;
  userId: string;
  userName: string;
  date: string;
}

// ---------------------------------------------------------------------------
// Category Badge Colors
// ---------------------------------------------------------------------------

const CATEGORY_BADGE_COLORS: Record<string, string> = {
  feed_hay: "bg-amber-100 text-amber-800 border-amber-200",
  feed_grain: "bg-yellow-100 text-yellow-800 border-yellow-200",
  supplement: "bg-green-100 text-green-800 border-green-200",
  medicine: "bg-red-100 text-red-800 border-red-200",
  grooming: "bg-blue-100 text-blue-800 border-blue-200",
  other: "bg-gray-100 text-gray-800 border-gray-200",
};

const DEFAULT_BADGE_COLOR = "bg-gray-100 text-gray-800 border-gray-200";

const OWNERSHIP_BADGE_COLORS: Record<string, string> = {
  CLUB: "bg-blue-100 text-blue-800 border-blue-200",
  OWNER: "bg-purple-100 text-purple-800 border-purple-200",
  POOL: "bg-teal-100 text-teal-800 border-teal-200",
  CONSIGNMENT: "bg-orange-100 text-orange-800 border-orange-200",
};

// ---------------------------------------------------------------------------
// Unit short labels (for table display)
// ---------------------------------------------------------------------------

const UNIT_SHORT: Record<StockUnit, string> = {
  kg: "kg",
  litre: "lt",
  piece: "adet",
};


// ---------------------------------------------------------------------------
// Zod Schemas
// ---------------------------------------------------------------------------

const stockItemSchema = z.object({
  name: z.string().min(1, "Urun adi zorunludur"),
  category: z.string().min(1, "Kategori secimi zorunludur"),
  unit: z.enum(["kg", "litre", "piece"] as const),
  currentQuantity: z.coerce.number().min(0, "Miktar negatif olamaz"),
  minimumQuantity: z.coerce.number().min(0, "Minimum miktar negatif olamaz"),
  unitPrice: z.coerce.number().min(0, "Fiyat negatif olamaz"),
  supplierName: z.string().optional(),
  ownership: z.string().default("CLUB"),
  ownerId: z.string().optional(),
  vendorName: z.string().optional(),
  vendorContact: z.string().optional(),
  assignedHorseId: z.string().optional(),
  expiryDate: z.string().optional(),
});

type StockItemFormValues = z.infer<typeof stockItemSchema>;

const stockMovementSchema = z.object({
  stockItemId: z.string().min(1, "Urun secimi zorunludur"),
  type: z.enum(["in", "out", "adjustment", "spoiled", "expired", "waste", "ratio_problem", "disposal"] as const),
  quantity: z.coerce.number().min(0.01, "Miktar sifirdan buyuk olmalidir"),
  reason: z.string().optional(),
  targetHorseId: z.string().optional(),
});

type StockMovementFormValues = z.infer<typeof stockMovementSchema>;

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const cardVariant = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ---------------------------------------------------------------------------
// Helper: format currency
// ---------------------------------------------------------------------------

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

// ============================================================================
// Page Component
// ============================================================================

export default function AdminStockPage() {
  const { toast } = useToast();
  const { user, userData } = useAuth();
  const userMap = useUserMap();
  const horseMap = useHorseMap();
  const { data: clubUsers } = useClubUsers();
  const { data: horses } = useHorses();

  // Member users for OWNER ownership picker
  const memberUsers = useMemo(() => {
    return clubUsers.filter((u) => (u.role as string) === "MEMBER");
  }, [clubUsers]);

  // ---- Firestore Data ----
  const { data: rawStockItems, loading: stockLoading } = useStockItems();
  const { data: rawMovements } = useClubCollection<Record<string, unknown>>("stockMovements");
  const { data: rawStockCategories } = useStockCategories();
  const { addItem: addStockItem, updateItem: updateStockItem, removeItem: removeStockItem } = useClubMutation("stockItems");
  const { addItem: addMovement } = useClubMutation("stockMovements");
  const { addItem: addNotification } = useClubMutation("notifications");
  const { addItem: addCategory, updateItem: updateCategory, removeItem: removeCategory } = useClubMutation("stockCategories");

  // ---- Dynamic Category Map ----
  const categoryMap: Record<string, string> = useMemo(() => {
    // Start with system defaults
    const map: Record<string, string> = {};
    for (const sys of SYSTEM_STOCK_CATEGORIES) {
      map[sys.slug] = sys.name;
    }
    // Merge Firestore categories (may override system names or add new)
    for (const cat of rawStockCategories) {
      const slug = (cat.slug as string) || "";
      const name = (cat.name as string) || "";
      if (slug && name) {
        map[slug] = name;
      }
    }
    return map;
  }, [rawStockCategories]);

  // Combined category list for dropdowns (system + Firestore custom)
  const allCategorySlugs: { slug: string; name: string; sortOrder: number; isSystem: boolean }[] = useMemo(() => {
    const systemSlugs = new Set(SYSTEM_STOCK_CATEGORIES.map((s) => s.slug));
    const result = SYSTEM_STOCK_CATEGORIES.map((s) => ({
      slug: s.slug,
      name: s.name,
      sortOrder: s.sortOrder,
      isSystem: true,
    }));
    for (const cat of rawStockCategories) {
      const slug = (cat.slug as string) || "";
      const name = (cat.name as string) || "";
      const sortOrder = (cat.sortOrder as number) ?? 100;
      const isSystem = (cat.isSystem as boolean) ?? false;
      if (slug && !systemSlugs.has(slug)) {
        result.push({ slug, name, sortOrder, isSystem });
      }
    }
    return result.sort((a, b) => a.sortOrder - b.sortOrder);
  }, [rawStockCategories]);

  // Category items for StockCategoryManager
  const categoryItems: StockCategoryItem[] = useMemo(() => {
    const systemSlugs = new Set(SYSTEM_STOCK_CATEGORIES.map((s) => s.slug));
    const items: StockCategoryItem[] = SYSTEM_STOCK_CATEGORIES.map((s) => ({
      id: `system_${s.slug}`,
      slug: s.slug,
      name: s.name,
      sortOrder: s.sortOrder,
      isSystem: true,
    }));
    for (const cat of rawStockCategories) {
      const slug = (cat.slug as string) || "";
      const id = (cat.id as string) || "";
      if (slug && !systemSlugs.has(slug)) {
        items.push({
          id,
          slug,
          name: (cat.name as string) || "",
          sortOrder: (cat.sortOrder as number) ?? 100,
          isSystem: false,
        });
      }
    }
    return items.sort((a, b) => a.sortOrder - b.sortOrder);
  }, [rawStockCategories]);

  // ---- Category Manager state ----
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  const handleAddCategory = async (name: string, slug: string) => {
    const maxSort = Math.max(...categoryItems.map((c) => c.sortOrder), 0);
    await addCategory({
      name,
      slug,
      sortOrder: maxSort + 1,
      isSystem: false,
    });
    toast({
      title: "Kategori eklendi",
      description: `${name} basariyla eklendi.`,
    });
  };

  const handleUpdateCategory = async (id: string, data: Partial<StockCategoryItem>) => {
    if (id.startsWith("system_")) return;
    await updateCategory(id, data);
  };

  const handleRemoveCategory = async (id: string) => {
    if (id.startsWith("system_")) return;
    await removeCategory(id);
    toast({
      title: "Kategori silindi",
      description: "Kategori basariyla silindi.",
    });
  };

  const stockItems: StockItemRow[] = useMemo(() => {
    return rawStockItems.map((s) => ({
      id: s.id as string,
      name: (s.name as string) ?? "",
      category: (s.category as string) ?? "other",
      unit: (s.unit as StockUnit) ?? "kg",
      currentQuantity: (s.currentQuantity as number) ?? 0,
      minimumQuantity: (s.minimumQuantity as number) ?? 0,
      unitPrice: (s.unitPrice as number) ?? 0,
      supplierName: (s.supplierName as string) ?? undefined,
      createdAt: s.createdAt ? ((s.createdAt as any).toDate?.()?.toISOString?.()?.slice(0, 10) ?? String(s.createdAt)) : "",
      ownership: (s.ownership as string) ?? "CLUB",
      ownerId: (s.ownerId as string) ?? undefined,
      vendorName: (s.vendorName as string) ?? undefined,
      vendorContact: (s.vendorContact as string) ?? undefined,
      assignedHorseId: (s.assignedHorseId as string) ?? undefined,
      expiryDate: s.expiryDate ? ((s.expiryDate as any).toDate?.()?.toISOString?.()?.slice(0, 10) ?? String(s.expiryDate)) : undefined,
    }));
  }, [rawStockItems]);

  const movements: StockMovementRow[] = useMemo(() => {
    return rawMovements.map((m) => ({
      id: m.id as string,
      stockItemId: (m.stockItemId as string) ?? "",
      stockItemName: stockItems.find((s) => s.id === (m.stockItemId as string))?.name || "",
      type: (m.type as string) ?? "in",
      quantity: (m.quantity as number) ?? 0,
      previousQuantity: (m.previousQuantity as number) ?? 0,
      newQuantity: (m.newQuantity as number) ?? 0,
      reason: (m.reason as string) ?? undefined,
      userId: (m.userId as string) ?? "",
      userName: userMap[(m.userId as string) || (m.performedBy as string) || ""] || "",
      date: m.date ? ((m.date as any).toDate?.()?.toISOString?.()?.slice(0, 10) ?? String(m.date)) : "",
    }));
  }, [rawMovements, stockItems, userMap]);

  // Dialogs
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItemRow | null>(null);
  const [movementDialogOpen, setMovementDialogOpen] = useState(false);
  const [movementPreselectedId, setMovementPreselectedId] = useState<string | null>(null);
  const [movementPreselectedType, setMovementPreselectedType] = useState<StockMovementFormValues["type"]>("in");
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [historyItem, setHistoryItem] = useState<StockItemRow | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingItem, setDeletingItem] = useState<StockItemRow | null>(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [stockStatusFilter, setStockStatusFilter] = useState<string>("ALL");
  const [ownershipFilter, setOwnershipFilter] = useState<string>("ALL");

  // Cost report
  const [costReportOpen, setCostReportOpen] = useState(false);

  // ---- Computed ----
  const lowStockItems = useMemo(
    () => stockItems.filter((item) => item.currentQuantity < item.minimumQuantity),
    [stockItems]
  );

  const totalItemCount = stockItems.length;
  const lowStockCount = lowStockItems.length;
  const totalValue = useMemo(
    () => stockItems.reduce((sum, item) => sum + item.currentQuantity * item.unitPrice, 0),
    [stockItems]
  );

  const filteredItems = useMemo(() => {
    let result = stockItems;
    if (categoryFilter !== "ALL") {
      result = result.filter((item) => item.category === categoryFilter);
    }
    if (stockStatusFilter === "LOW") {
      result = result.filter((item) => item.currentQuantity < item.minimumQuantity);
    } else if (stockStatusFilter === "NORMAL") {
      result = result.filter((item) => item.currentQuantity >= item.minimumQuantity);
    }
    if (ownershipFilter !== "ALL") {
      result = result.filter((item) => item.ownership === ownershipFilter);
    }
    return result;
  }, [stockItems, categoryFilter, stockStatusFilter, ownershipFilter]);

  const categoryTotals = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const cat of allCategorySlugs) {
      totals[cat.slug] = stockItems
        .filter((item) => item.category === cat.slug)
        .reduce((sum, item) => sum + item.currentQuantity * item.unitPrice, 0);
    }
    return totals;
  }, [stockItems, allCategorySlugs]);

  const maxCategoryValue = useMemo(
    () => Math.max(...Object.values(categoryTotals), 1),
    [categoryTotals]
  );

  // ---- Handlers ----
  const handleCreateItem = () => {
    setEditingItem(null);
    setItemDialogOpen(true);
  };

  const handleEditItem = (item: StockItemRow) => {
    setEditingItem(item);
    setItemDialogOpen(true);
  };

  const handleDeleteClick = (item: StockItemRow) => {
    setDeletingItem(item);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingItem) return;
    await removeStockItem(deletingItem.id);
    toast({
      title: "Urun silindi",
      description: `${deletingItem.name} basariyla silindi.`,
    });
    setDeleteDialogOpen(false);
    setDeletingItem(null);
  };

  const handleOpenMovement = (itemId?: string, type?: StockMovementFormValues["type"]) => {
    setMovementPreselectedId(itemId ?? null);
    setMovementPreselectedType(type ?? "in");
    setMovementDialogOpen(true);
  };

  const handleOpenHistory = (item: StockItemRow) => {
    setHistoryItem(item);
    setHistoryDialogOpen(true);
  };

  const handleItemFormSubmit = async (data: StockItemFormValues) => {
    if (editingItem) {
      await updateStockItem(editingItem.id, {
        name: data.name,
        category: data.category,
        unit: data.unit,
        currentQuantity: data.currentQuantity,
        minimumQuantity: data.minimumQuantity,
        unitPrice: data.unitPrice,
        supplierName: data.supplierName || undefined,
        ownership: data.ownership || "CLUB",
        ownerId: data.ownership === "OWNER" ? (data.ownerId || undefined) : undefined,
        vendorName: data.ownership === "CONSIGNMENT" ? (data.vendorName || undefined) : undefined,
        vendorContact: data.ownership === "CONSIGNMENT" ? (data.vendorContact || undefined) : undefined,
        assignedHorseId: data.assignedHorseId && data.assignedHorseId !== "__none__" ? data.assignedHorseId : undefined,
        expiryDate: data.expiryDate || undefined,
      });

      // Chain 3: Check low stock after item edit
      if (data.currentQuantity <= data.minimumQuantity) {
        try {
          await addNotification({
            type: "STOCK_LOW",
            title: `Stok uyarısı: ${data.name}`,
            message: `${data.name} stok seviyesi minimum seviyenin altına düştü. Mevcut: ${data.currentQuantity}, Minimum: ${data.minimumQuantity}`,
            targetRole: "ADMIN",
            isRead: false,
            createdAt: new Date(),
          });
        } catch (notifErr) {
          console.error("Stok bildirimi oluşturulamadı:", notifErr);
        }
      }

      toast({
        title: "Urun guncellendi",
        description: `${data.name} basariyla guncellendi.`,
      });
    } else {
      await addStockItem({
        name: data.name,
        category: data.category,
        unit: data.unit,
        currentQuantity: data.currentQuantity,
        minimumQuantity: data.minimumQuantity,
        unitPrice: data.unitPrice,
        supplierName: data.supplierName || undefined,
        createdAt: new Date().toISOString().split("T")[0],
        ownership: data.ownership || "CLUB",
        ownerId: data.ownership === "OWNER" ? (data.ownerId || undefined) : undefined,
        vendorName: data.ownership === "CONSIGNMENT" ? (data.vendorName || undefined) : undefined,
        vendorContact: data.ownership === "CONSIGNMENT" ? (data.vendorContact || undefined) : undefined,
        assignedHorseId: data.assignedHorseId && data.assignedHorseId !== "__none__" ? data.assignedHorseId : undefined,
        expiryDate: data.expiryDate || undefined,
      });

      // Chain 3: Check low stock on new item creation
      if (data.currentQuantity <= data.minimumQuantity) {
        try {
          await addNotification({
            type: "STOCK_LOW",
            title: `Stok uyarısı: ${data.name}`,
            message: `${data.name} stok seviyesi minimum seviyenin altına düştü. Mevcut: ${data.currentQuantity}, Minimum: ${data.minimumQuantity}`,
            targetRole: "ADMIN",
            isRead: false,
            createdAt: new Date(),
          });
        } catch (notifErr) {
          console.error("Stok bildirimi oluşturulamadı:", notifErr);
        }
      }

      toast({
        title: "Urun eklendi",
        description: `${data.name} basariyla eklendi.`,
      });
    }
    setItemDialogOpen(false);
    setEditingItem(null);
  };

  const handleMovementSubmit = async (data: StockMovementFormValues) => {
    const targetItem = stockItems.find((i) => i.id === data.stockItemId);
    if (!targetItem) return;

    let newQuantity: number;
    if (data.type === "in") {
      newQuantity = targetItem.currentQuantity + data.quantity;
    } else if (data.type === "out") {
      newQuantity = targetItem.currentQuantity - data.quantity;
    } else {
      newQuantity = data.quantity;
    }

    if (newQuantity < 0) {
      toast({
        title: "Hata",
        description: "Stok miktari negatif olamaz.",
        variant: "destructive",
      });
      return;
    }

    await addMovement({
      stockItemId: targetItem.id,
      type: data.type,
      quantity: data.quantity,
      previousQuantity: targetItem.currentQuantity,
      newQuantity,
      reason: data.reason || undefined,
      performedBy: userData?.id || user?.uid || "",
      date: new Date().toISOString().split("T")[0],
      targetHorseId: data.targetHorseId && data.targetHorseId !== "__none__" ? data.targetHorseId : undefined,
      targetHorseName: data.targetHorseId && data.targetHorseId !== "__none__" ? (horseMap[data.targetHorseId] || undefined) : undefined,
    });

    await updateStockItem(targetItem.id, { currentQuantity: newQuantity });

    // Chain 3: Create notification when stock drops below minimum quantity
    if (newQuantity <= targetItem.minimumQuantity) {
      try {
        await addNotification({
          type: "STOCK_LOW",
          title: `Stok uyarısı: ${targetItem.name}`,
          message: `${targetItem.name} stok seviyesi minimum seviyenin altına düştü. Mevcut: ${formatNumber(newQuantity)} ${UNIT_SHORT[targetItem.unit]}, Minimum: ${formatNumber(targetItem.minimumQuantity)} ${UNIT_SHORT[targetItem.unit]}`,
          targetRole: "ADMIN",
          isRead: false,
          createdAt: new Date(),
        });
      } catch (notifErr) {
        console.error("Stok bildirimi oluşturulamadı:", notifErr);
      }
    }

    const typeLabel = data.type === "in" ? "Giris" : data.type === "out" ? "Cikis" : "Duzeltme";
    toast({
      title: `Stok ${typeLabel} Kaydedildi`,
      description: `${targetItem.name}: ${formatNumber(targetItem.currentQuantity)} -> ${formatNumber(newQuantity)} ${UNIT_SHORT[targetItem.unit]}`,
    });

    setMovementDialogOpen(false);
  };

  const handleExportCSV = () => {
    const headers = ["Kategori", "Toplam Deger (TL)"];
    const rows = allCategorySlugs.map((cat) => [
      cat.name,
      (categoryTotals[cat.slug] || 0).toString(),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "stok-maliyet-raporu.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast({ title: "CSV Indirildi", description: "Maliyet raporu basariyla indirildi." });
  };

  // ---- Table Columns ----
  const columns: ColumnDef<StockItemRow>[] = [
    {
      accessorKey: "name",
      header: "Urun Adi",
      cell: ({ row }) => {
        const item = row.original;
        const isLow = item.currentQuantity < item.minimumQuantity;
        const isExpiringSoon = item.expiryDate
          ? (new Date(item.expiryDate).getTime() - Date.now()) < 7 * 24 * 60 * 60 * 1000
            && new Date(item.expiryDate).getTime() >= Date.now()
          : false;
        const isExpired = item.expiryDate
          ? new Date(item.expiryDate).getTime() < Date.now()
          : false;
        return (
          <div className="flex items-center gap-2">
            <span className="font-semibold">{item.name}</span>
            {isLow && (
              <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
            )}
            {isExpired && (
              <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
                SKT Gecmis
              </Badge>
            )}
            {isExpiringSoon && !isExpired && (
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-orange-300 text-orange-700 bg-orange-50">
                <Clock className="h-3 w-3 mr-0.5" />
                SKT Yakin
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: "category",
      header: "Kategori",
      cell: ({ row }) => {
        const cat = row.original.category;
        return (
          <Badge
            variant="outline"
            className={cn("font-medium", CATEGORY_BADGE_COLORS[cat] || DEFAULT_BADGE_COLOR)}
          >
            {categoryMap[cat] || cat}
          </Badge>
        );
      },
    },
    {
      accessorKey: "ownership",
      header: "Sahiplik",
      cell: ({ row }) => {
        const own = row.original.ownership;
        const ownershipLabel = STOCK_OWNERSHIP_LABELS[own as StockOwnership] || own;
        return (
          <Badge
            variant="outline"
            className={cn("font-medium", OWNERSHIP_BADGE_COLORS[own] || DEFAULT_BADGE_COLOR)}
          >
            {ownershipLabel}
          </Badge>
        );
      },
    },
    {
      accessorKey: "currentQuantity",
      header: "Mevcut Miktar",
      cell: ({ row }) => {
        const item = row.original;
        const isLow = item.currentQuantity < item.minimumQuantity;
        const isNear =
          !isLow &&
          item.currentQuantity < item.minimumQuantity * 1.3;
        return (
          <span
            className={cn(
              "font-medium",
              isLow && "text-red-600",
              isNear && "text-yellow-600",
              !isLow && !isNear && "text-green-600"
            )}
          >
            {formatNumber(item.currentQuantity)} {UNIT_SHORT[item.unit]}
          </span>
        );
      },
    },
    {
      accessorKey: "minimumQuantity",
      header: "Min Miktar",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <span className="text-muted-foreground">
            {formatNumber(item.minimumQuantity)} {UNIT_SHORT[item.unit]}
          </span>
        );
      },
    },
    {
      accessorKey: "unitPrice",
      header: "Birim Fiyat",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {formatCurrency(row.original.unitPrice)}
        </span>
      ),
    },
    {
      id: "value",
      header: "Deger",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <span className="font-medium">
            {formatCurrency(item.currentQuantity * item.unitPrice)}
          </span>
        );
      },
    },
    {
      accessorKey: "supplierName",
      header: "Tedarikci",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.supplierName || "-"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Islemler",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleOpenMovement(item.id, "in")}>
                <ArrowDown className="mr-2 h-4 w-4 text-green-600" />
                Stok Girisi
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleOpenMovement(item.id, "out")}>
                <ArrowUp className="mr-2 h-4 w-4 text-red-600" />
                Stok Cikisi
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleOpenMovement(item.id, "adjustment")}>
                <RefreshCw className="mr-2 h-4 w-4 text-blue-600" />
                Duzelt
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleOpenHistory(item)}>
                <History className="mr-2 h-4 w-4" />
                Hareketler
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleEditItem(item)}>
                <Pencil className="mr-2 h-4 w-4" />
                Duzenle
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleDeleteClick(item)}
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

  // =========================================================================
  // Render
  // =========================================================================

  if (stockLoading) {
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
      className="p-6 space-y-6"
    >
      {/* ---- Page Header ---- */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Package className="h-6 w-6" />
            Stok Yonetimi
          </h1>
          <p className="text-muted-foreground mt-1">
            Kulup stok ve envanter islemlerini yonetin
          </p>
        </div>
        <div className="flex items-center gap-2">
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button variant="outline" onClick={() => handleOpenMovement(undefined, "in")}>
              <ArrowDownCircle className="mr-2 h-4 w-4" />
              Stok Girisi
            </Button>
          </motion.div>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={handleCreateItem}>
              <Plus className="mr-2 h-4 w-4" />
              Yeni Urun
            </Button>
          </motion.div>
        </div>
      </div>

      {/* ---- Low Stock Alert Banner ---- */}
      <AnimatePresence>
        {lowStockItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-lg border border-red-200 bg-red-50 p-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
              <div>
                <h3 className="font-semibold text-red-800">Dusuk Stok Uyarisi</h3>
                <p className="text-sm text-red-700 mt-1">
                  Asagidaki urunler minimum stok seviyesinin altinda:{" "}
                  <span className="font-medium">
                    {lowStockItems.map((i) => i.name).join(", ")}
                  </span>
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---- Summary Cards ---- */}
      <motion.div
        variants={staggerContainer}
        initial="hidden"
        animate="visible"
        className="grid gap-4 md:grid-cols-3"
      >
        <motion.div variants={cardVariant}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Toplam Urun
              </CardTitle>
              <Package className="h-5 w-5 text-blue-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{totalItemCount}</p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={cardVariant}>
          <Card className={cn(lowStockCount > 0 && "border-red-200")}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Dusuk Stok
              </CardTitle>
              <AlertTriangle className={cn("h-5 w-5", lowStockCount > 0 ? "text-red-500" : "text-muted-foreground")} />
            </CardHeader>
            <CardContent>
              <p className={cn("text-2xl font-bold", lowStockCount > 0 && "text-red-600")}>
                {lowStockCount}
              </p>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={cardVariant}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Toplam Deger
              </CardTitle>
              <Banknote className="h-5 w-5 text-green-500" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-700">
                {formatCurrency(totalValue)}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* ---- Data Table ---- */}
      <DataTable
        columns={columns}
        data={filteredItems}
        searchKey="name"
        searchPlaceholder="Urun adi ile ara..."
        filterComponent={
          <div className="flex items-center gap-2 flex-wrap overflow-x-auto pb-2 sm:pb-0">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Kategori" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tum Kategoriler</SelectItem>
                {allCategorySlugs.map((cat) => (
                  <SelectItem key={cat.slug} value={cat.slug}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={ownershipFilter} onValueChange={setOwnershipFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Sahiplik" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tumu</SelectItem>
                {STOCK_OWNERSHIPS.map((own) => (
                  <SelectItem key={own} value={own}>
                    {STOCK_OWNERSHIP_LABELS[own]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={stockStatusFilter} onValueChange={setStockStatusFilter}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Stok Durumu" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tumu</SelectItem>
                <SelectItem value="NORMAL">Normal</SelectItem>
                <SelectItem value="LOW">Dusuk Stok</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCategoryManagerOpen(true)}
            >
              Kategori Yonet
            </Button>
          </div>
        }
      />

      {/* ---- Cost Report (Collapsible) ---- */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="rounded-lg border"
      >
        <button
          type="button"
          onClick={() => setCostReportOpen(!costReportOpen)}
          className="flex w-full items-center justify-between p-4 text-left hover:bg-muted/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Banknote className="h-5 w-5 text-muted-foreground" />
            <span className="font-semibold">Maliyet Raporu</span>
          </div>
          {costReportOpen ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </button>
        <AnimatePresence>
          {costReportOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="p-4 pt-0 space-y-4">
                <div className="space-y-3">
                  {allCategorySlugs.map((cat) => {
                    const value = categoryTotals[cat.slug] || 0;
                    const pct = maxCategoryValue > 0 ? (value / maxCategoryValue) * 100 : 0;
                    const badgeColor = CATEGORY_BADGE_COLORS[cat.slug] || DEFAULT_BADGE_COLOR;
                    return (
                      <div key={cat.slug} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">
                            {cat.name}
                          </span>
                          <span className="font-medium">{formatCurrency(value)}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-muted">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.5, delay: 0.1 }}
                            className={cn(
                              "h-full rounded-full",
                              badgeColor.includes("amber") && "bg-amber-500",
                              badgeColor.includes("yellow") && "bg-yellow-500",
                              badgeColor.includes("green") && "bg-green-500",
                              badgeColor.includes("red") && "bg-red-500",
                              badgeColor.includes("blue") && "bg-blue-500",
                              (!badgeColor.includes("amber") && !badgeColor.includes("yellow") && !badgeColor.includes("green") && !badgeColor.includes("red") && !badgeColor.includes("blue")) && "bg-gray-500"
                            )}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between pt-2 border-t">
                  <span className="font-semibold">Genel Toplam</span>
                  <span className="font-bold text-lg">{formatCurrency(totalValue)}</span>
                </div>
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button variant="outline" size="sm" onClick={handleExportCSV}>
                    <Download className="mr-2 h-4 w-4" />
                    CSV Indir
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* ================================================================== */}
      {/* Stock Item Form Dialog (Create / Edit)                             */}
      {/* ================================================================== */}
      <StockItemFormDialog
        open={itemDialogOpen}
        onOpenChange={(open) => {
          setItemDialogOpen(open);
          if (!open) setEditingItem(null);
        }}
        item={editingItem}
        onSubmit={handleItemFormSubmit}
        categorySlugs={allCategorySlugs}
        memberUsers={memberUsers}
        horses={horses}
        horseMap={horseMap}
      />

      {/* ================================================================== */}
      {/* Stock Movement Dialog                                              */}
      {/* ================================================================== */}
      <StockMovementFormDialog
        open={movementDialogOpen}
        onOpenChange={setMovementDialogOpen}
        stockItems={stockItems}
        preselectedItemId={movementPreselectedId}
        preselectedType={movementPreselectedType}
        onSubmit={handleMovementSubmit}
        horses={horses}
        horseMap={horseMap}
      />

      {/* ================================================================== */}
      {/* Movement History Dialog                                            */}
      {/* ================================================================== */}
      <MovementHistoryDialog
        open={historyDialogOpen}
        onOpenChange={setHistoryDialogOpen}
        item={historyItem}
        movements={movements}
      />

      {/* ================================================================== */}
      {/* Delete Confirmation Dialog                                         */}
      {/* ================================================================== */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Urunu Sil"
        description={`${deletingItem?.name} adli urunu silmek istediginizden emin misiniz? Bu islem geri alinamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="Iptal"
        variant="destructive"
      />

      {/* ================================================================== */}
      {/* Stock Category Manager Dialog                                      */}
      {/* ================================================================== */}
      <StockCategoryManager
        open={categoryManagerOpen}
        onOpenChange={setCategoryManagerOpen}
        categories={categoryItems}
        onAdd={handleAddCategory}
        onUpdate={handleUpdateCategory}
        onRemove={handleRemoveCategory}
      />
    </motion.div>
  );
}

// ============================================================================
// Sub-component: Stock Item Form Dialog
// ============================================================================

function StockItemFormDialog({
  open,
  onOpenChange,
  item,
  onSubmit,
  categorySlugs,
  memberUsers,
  horses,
  horseMap,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StockItemRow | null;
  onSubmit: (data: StockItemFormValues) => void;
  categorySlugs: { slug: string; name: string; sortOrder: number; isSystem: boolean }[];
  memberUsers: Record<string, unknown>[];
  horses: Record<string, unknown>[];
  horseMap: Record<string, string>;
}) {
  const form = useForm<StockItemFormValues>({
    resolver: zodResolver(stockItemSchema),
    defaultValues: {
      name: "",
      category: "feed_hay",
      unit: "kg",
      currentQuantity: 0,
      minimumQuantity: 0,
      unitPrice: 0,
      supplierName: "",
      ownership: "CLUB",
      ownerId: "",
      vendorName: "",
      vendorContact: "",
      assignedHorseId: "",
      expiryDate: "",
    },
  });

  const watchedOwnership = form.watch("ownership");

  // Reset form when dialog opens with new data
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      if (item) {
        form.reset({
          name: item.name,
          category: item.category,
          unit: item.unit,
          currentQuantity: item.currentQuantity,
          minimumQuantity: item.minimumQuantity,
          unitPrice: item.unitPrice,
          supplierName: item.supplierName ?? "",
          ownership: item.ownership ?? "CLUB",
          ownerId: item.ownerId ?? "",
          vendorName: item.vendorName ?? "",
          vendorContact: item.vendorContact ?? "",
          assignedHorseId: item.assignedHorseId ?? "",
          expiryDate: item.expiryDate ?? "",
        });
      } else {
        form.reset({
          name: "",
          category: "feed_hay",
          unit: "kg",
          currentQuantity: 0,
          minimumQuantity: 0,
          unitPrice: 0,
          supplierName: "",
          ownership: "CLUB",
          ownerId: "",
          vendorName: "",
          vendorContact: "",
          assignedHorseId: "",
          expiryDate: "",
        });
      }
    }
    onOpenChange(nextOpen);
  };

  // Re-sync when item changes (for edit mode)
  // We trigger a reset whenever `open` flips to true
  useState(() => {
    if (open && item) {
      form.reset({
        name: item.name,
        category: item.category,
        unit: item.unit,
        currentQuantity: item.currentQuantity,
        minimumQuantity: item.minimumQuantity,
        unitPrice: item.unitPrice,
        supplierName: item.supplierName ?? "",
        ownership: item.ownership ?? "CLUB",
        ownerId: item.ownerId ?? "",
        vendorName: item.vendorName ?? "",
        vendorContact: item.vendorContact ?? "",
        assignedHorseId: item.assignedHorseId ?? "",
        expiryDate: item.expiryDate ?? "",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{item ? "Urunu Duzenle" : "Yeni Urun Ekle"}</DialogTitle>
          <DialogDescription>
            {item
              ? "Urun bilgilerini guncelleyin."
              : "Stok takibi icin yeni bir urun ekleyin."}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Urun Adi</FormLabel>
                  <FormControl>
                    <Input placeholder="Orn: Yonca Kuru Ot" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kategori</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Kategori secin" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categorySlugs.map((cat) => (
                          <SelectItem key={cat.slug} value={cat.slug}>
                            {cat.name}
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
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Birim</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Birim secin" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {STOCK_UNITS.map((unit) => (
                          <SelectItem key={unit} value={unit}>
                            {STOCK_UNIT_LABELS[unit]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="currentQuantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mevcut Miktar</FormLabel>
                    <FormControl>
                      <Input type="number" inputMode="decimal" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="minimumQuantity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Minimum Miktar</FormLabel>
                    <FormControl>
                      <Input type="number" inputMode="decimal" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="unitPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Birim Fiyat (TL)</FormLabel>
                  <FormControl>
                    <Input type="number" inputMode="decimal" step="0.01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="supplierName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tedarikci (Opsiyonel)</FormLabel>
                  <FormControl>
                    <Input placeholder="Orn: Yem Deposu Ltd." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Ownership */}
            <FormField
              control={form.control}
              name="ownership"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sahiplik Turu</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sahiplik secin" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {STOCK_OWNERSHIPS.map((own) => (
                        <SelectItem key={own} value={own}>
                          {STOCK_OWNERSHIP_LABELS[own]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Owner picker - only when OWNER selected */}
            {watchedOwnership === "OWNER" && (
              <FormField
                control={form.control}
                name="ownerId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sahip (Uye)</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sahip secin" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {memberUsers.map((u) => (
                          <SelectItem key={u.id as string} value={u.id as string}>
                            {(u.displayName as string) || (u.email as string) || (u.id as string)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Consignment fields */}
            {watchedOwnership === "CONSIGNMENT" && (
              <>
                <FormField
                  control={form.control}
                  name="vendorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tedarikci / Firma Adi</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: ABC Veteriner" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="vendorContact"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Iletisim Bilgisi</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: 0532 xxx xx xx" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            {/* Assigned Horse */}
            <FormField
              control={form.control}
              name="assignedHorseId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hangi at icin? (Opsiyonel)</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value ?? ""}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="At secin (opsiyonel)" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="__none__">Secim yok</SelectItem>
                      {horses.map((h) => (
                        <SelectItem key={h.id as string} value={h.id as string}>
                          {(h.name as string) || (h.id as string)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Expiry Date */}
            <FormField
              control={form.control}
              name="expiryDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Son Kullanma Tarihi (Opsiyonel)</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Iptal
              </Button>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Button type="submit">
                  {item ? "Guncelle" : "Ekle"}
                </Button>
              </motion.div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Sub-component: Stock Movement Form Dialog
// ============================================================================

function StockMovementFormDialog({
  open,
  onOpenChange,
  stockItems,
  preselectedItemId,
  preselectedType,
  onSubmit,
  horses,
  horseMap,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stockItems: StockItemRow[];
  preselectedItemId: string | null;
  preselectedType: StockMovementFormValues["type"];
  onSubmit: (data: StockMovementFormValues) => void;
  horses: Record<string, unknown>[];
  horseMap: Record<string, string>;
}) {
  const form = useForm<StockMovementFormValues>({
    resolver: zodResolver(stockMovementSchema),
    defaultValues: {
      stockItemId: "",
      type: "in",
      quantity: 0,
      reason: "",
      targetHorseId: "",
    },
  });

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      form.reset({
        stockItemId: preselectedItemId ?? "",
        type: preselectedType,
        quantity: 0,
        reason: "",
        targetHorseId: "",
      });
    }
    onOpenChange(nextOpen);
  };

  // Re-sync defaults when preselection changes
  useState(() => {
    if (open) {
      form.reset({
        stockItemId: preselectedItemId ?? "",
        type: preselectedType,
        quantity: 0,
        reason: "",
        targetHorseId: "",
      });
    }
  });

  const watchedItemId = form.watch("stockItemId");
  const watchedType = form.watch("type");
  const watchedQty = form.watch("quantity");

  const selectedItem = stockItems.find((i) => i.id === watchedItemId);

  let previewNewQty: number | null = null;
  const lossMoveTypes = ["out", "spoiled", "expired", "waste", "ratio_problem", "disposal"];
  if (selectedItem && watchedQty > 0) {
    if (watchedType === "in") {
      previewNewQty = selectedItem.currentQuantity + watchedQty;
    } else if (lossMoveTypes.includes(watchedType)) {
      previewNewQty = selectedItem.currentQuantity - watchedQty;
    } else {
      previewNewQty = watchedQty;
    }
  }

  const willGoBelowMin =
    selectedItem &&
    previewNewQty !== null &&
    previewNewQty < selectedItem.minimumQuantity;

  const willGoNegative = previewNewQty !== null && previewNewQty < 0;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>Stok Hareketi</DialogTitle>
          <DialogDescription>
            Stok girisi, cikisi veya duzeltme kaydi olusturun.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="stockItemId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Urun</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Urun secin" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {stockItems.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name} ({formatNumber(item.currentQuantity)}{" "}
                          {UNIT_SHORT[item.unit]})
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
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Islem Turu</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Islem turu secin" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="in">Giris</SelectItem>
                      <SelectItem value="out">Cikis</SelectItem>
                      <SelectItem value="adjustment">Duzeltme</SelectItem>
                      <SelectItem value="spoiled">Bozulma</SelectItem>
                      <SelectItem value="expired">Suresi Gecmis</SelectItem>
                      <SelectItem value="waste">Fire</SelectItem>
                      <SelectItem value="ratio_problem">Rasyon Problemi</SelectItem>
                      <SelectItem value="disposal">Imha / Kalan Stok Cikisi</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="quantity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {watchedType === "adjustment" ? "Yeni Miktar" : "Miktar"}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Aciklama / Sebep (Opsiyonel)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Islem nedenini yazin..."
                      rows={2}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Horse selector - for out and loss type movements */}
            {lossMoveTypes.includes(watchedType) && (
              <FormField
                control={form.control}
                name="targetHorseId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hangi at icin kullanildi? (Opsiyonel)</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value ?? ""}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="At secin (opsiyonel)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="__none__">Secim yok</SelectItem>
                        {horses.map((h) => (
                          <SelectItem key={h.id as string} value={h.id as string}>
                            {(h.name as string) || (h.id as string)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            {/* Preview */}
            {selectedItem && previewNewQty !== null && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "rounded-lg border p-3 text-sm",
                  willGoNegative
                    ? "bg-red-50 border-red-200"
                    : willGoBelowMin
                      ? "bg-yellow-50 border-yellow-200"
                      : "bg-muted/50"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Mevcut Miktar:</span>
                  <span className="font-medium">
                    {formatNumber(selectedItem.currentQuantity)}{" "}
                    {UNIT_SHORT[selectedItem.unit]}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-muted-foreground">Yeni Miktar:</span>
                  <span
                    className={cn(
                      "font-bold",
                      willGoNegative
                        ? "text-red-600"
                        : willGoBelowMin
                          ? "text-yellow-600"
                          : "text-green-600"
                    )}
                  >
                    {formatNumber(previewNewQty)}{" "}
                    {UNIT_SHORT[selectedItem.unit]}
                  </span>
                </div>
                {willGoNegative && (
                  <p className="text-red-600 text-xs mt-2 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Stok miktari negatif olamaz!
                  </p>
                )}
                {!willGoNegative && willGoBelowMin && (
                  <p className="text-yellow-700 text-xs mt-2 flex items-center gap-1">
                    <AlertTriangle className="h-3 w-3" />
                    Bu islem stoku minimum seviyenin altina dusurur (min:{" "}
                    {formatNumber(selectedItem.minimumQuantity)}{" "}
                    {UNIT_SHORT[selectedItem.unit]})
                  </p>
                )}
              </motion.div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Iptal
              </Button>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Button type="submit" disabled={willGoNegative === true}>
                  Kaydet
                </Button>
              </motion.div>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// Sub-component: Movement History Dialog
// ============================================================================

function MovementHistoryDialog({
  open,
  onOpenChange,
  item,
  movements,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: StockItemRow | null;
  movements: StockMovementRow[];
}) {
  const itemMovements = useMemo(() => {
    if (!item) return [];
    return movements
      .filter((m) => m.stockItemId === item.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [item, movements]);

  const typeConfig: Record<
    string,
    { label: string; color: string; icon: typeof ArrowDown }
  > = {
    in: { label: "Giris", color: "text-green-600 bg-green-50", icon: ArrowDown },
    out: { label: "Cikis", color: "text-red-600 bg-red-50", icon: ArrowUp },
    adjustment: { label: "Duzeltme", color: "text-blue-600 bg-blue-50", icon: RefreshCw },
    spoiled: { label: "Bozulma", color: "text-orange-600 bg-orange-50", icon: AlertTriangle },
    expired: { label: "Suresi Gecmis", color: "text-red-600 bg-red-50", icon: Ban },
    waste: { label: "Fire", color: "text-amber-600 bg-amber-50", icon: Trash },
    ratio_problem: { label: "Rasyon Problemi", color: "text-purple-600 bg-purple-50", icon: AlertTriangle },
    disposal: { label: "Imha", color: "text-gray-600 bg-gray-50", icon: Trash },
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[560px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>
            Stok Hareketleri - {item?.name ?? ""}
          </DialogTitle>
          <DialogDescription>
            Bu urun icin kaydedilmis tum stok hareketleri.
          </DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto max-h-[50vh] space-y-2 pr-1">
          <AnimatePresence>
            {itemMovements.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-8 text-muted-foreground text-sm"
              >
                Henuz hareket kaydedilmemis.
              </motion.div>
            ) : (
              itemMovements.map((movement, index) => {
                const config = typeConfig[movement.type];
                const Icon = config.icon;
                return (
                  <motion.div
                    key={movement.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-start gap-3 p-3 rounded-lg border"
                  >
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        config.color
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">
                          {config.label}:{" "}
                          {movement.type === "adjustment"
                            ? `${formatNumber(movement.previousQuantity)} -> ${formatNumber(movement.newQuantity)}`
                            : `${formatNumber(movement.quantity)} ${item ? UNIT_SHORT[item.unit] : ""}`}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {movement.date}
                        </span>
                      </div>
                      {movement.reason && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {movement.reason}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Kullanici: {movement.userName}
                      </p>
                    </div>
                  </motion.div>
                );
              })
            )}
          </AnimatePresence>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Kapat
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
