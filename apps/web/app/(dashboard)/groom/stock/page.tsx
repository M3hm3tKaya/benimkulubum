"use client";

import { useState, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package,
  Minus,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Search,
  ArrowDownCircle,
  ArrowUpCircle,
  RefreshCw,
  Clock,
  User,
  TrendingDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import { useStockItems, useClubMutation, useStockCategories, useHorses } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { useHorseMap } from "@/lib/hooks/use-entity-maps";
import { SYSTEM_STOCK_CATEGORIES, STOCK_OWNERSHIP_LABELS } from "@benimkulubum/shared";
import type { StockOwnership } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type StockUnit = "kg" | "litre" | "piece";

interface StockItem {
  id: string;
  name: string;
  category: string;
  unit: StockUnit;
  currentQty: number;
  minQty: number;
  unitPrice: number;
  supplierName?: string;
  ownership: string;
  assignedHorseId?: string;
}

interface StockMovement {
  id: string;
  stockItemId: string;
  stockItemName: string;
  type: string;
  quantity: number;
  reason?: string;
  userId: string;
  userName: string;
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const STOCK_UNIT_LABELS: Record<StockUnit, string> = {
  kg: "kg",
  litre: "litre",
  piece: "adet",
};

const CATEGORY_COLORS: Record<string, string> = {
  feed_hay: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
  feed_grain: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  supplement: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  medicine: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  grooming: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  other: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
};

const DEFAULT_CATEGORY_COLOR = "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400";

const OWNERSHIP_BADGE_COLORS: Record<string, string> = {
  CLUB: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  OWNER: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  POOL: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400",
  CONSIGNMENT: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
};

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getStockPercent(current: number, min: number): number {
  const max = Math.max(min * 3, current * 1.2);
  return Math.min(100, Math.round((current / max) * 100));
}

function getStockColor(percent: number): string {
  if (percent > 50) return "bg-green-500";
  if (percent > 25) return "bg-yellow-500";
  return "bg-red-500";
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function GroomStockPage() {
  const { user, userData } = useAuth();
  const { data: rawStockItems, loading: stockLoading } = useStockItems();
  const { data: rawStockCategories } = useStockCategories();
  const { data: horses } = useHorses();
  const horseMap = useHorseMap();
  const { addItem: addMovement } = useClubMutation("stockMovements");
  const { updateItem: updateStockItem } = useClubMutation("stockItems");

  // ---- Dynamic Category Map ----
  const categoryMap: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = {};
    for (const sys of SYSTEM_STOCK_CATEGORIES) {
      map[sys.slug] = sys.name;
    }
    for (const cat of rawStockCategories) {
      const slug = (cat.slug as string) || "";
      const name = (cat.name as string) || "";
      if (slug && name) {
        map[slug] = name;
      }
    }
    return map;
  }, [rawStockCategories]);

  // Combined category filter options
  const categoryFilterOptions: { value: string; label: string }[] = useMemo(() => {
    const systemSlugs = new Set(SYSTEM_STOCK_CATEGORIES.map((s) => s.slug));
    const options: { value: string; label: string }[] = [
      { value: "all", label: "Tumu" },
    ];
    for (const sys of SYSTEM_STOCK_CATEGORIES) {
      options.push({ value: sys.slug, label: sys.name });
    }
    for (const cat of rawStockCategories) {
      const slug = (cat.slug as string) || "";
      const name = (cat.name as string) || "";
      if (slug && name && !systemSlugs.has(slug)) {
        options.push({ value: slug, label: name });
      }
    }
    return options;
  }, [rawStockCategories]);

  // Build stock items from Firestore
  const firestoreStockItems: StockItem[] = useMemo(() => {
    return rawStockItems.map((item) => ({
      id: (item.id as string) || "",
      name: (item.name as string) || "Bilinmeyen Urun",
      category: ((item.category as string) || "other"),
      unit: ((item.unit as string) || "kg") as StockUnit,
      currentQty: (item.currentQty as number) ?? (item.currentQuantity as number) ?? 0,
      minQty: (item.minQty as number) ?? (item.minimumQuantity as number) ?? 0,
      unitPrice: (item.unitPrice as number) || 0,
      supplierName: (item.supplierName as string) || (item.supplier as string) || undefined,
      ownership: (item.ownership as string) || "CLUB",
      assignedHorseId: (item.assignedHorseId as string) || undefined,
    }));
  }, [rawStockItems]);

  const [stockOverrides, setStockOverrides] = useState<
    Record<string, number>
  >({});
  const [movements, setMovements] = useState<StockMovement[]>([]);

  // Merged stock items
  const stockItems: StockItem[] = useMemo(() => {
    return firestoreStockItems.map((item) => {
      const override = stockOverrides[item.id];
      if (override !== undefined) {
        return { ...item, currentQty: override };
      }
      return item;
    });
  }, [firestoreStockItems, stockOverrides]);

  // Form state
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [targetHorseId, setTargetHorseId] = useState<string>("__none__");
  const [showSuccess, setShowSuccess] = useState(false);
  const [showMinWarning, setShowMinWarning] = useState(false);

  // View state
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showMovements, setShowMovements] = useState(false);

  // Derived
  const selectedItem = useMemo(
    () => stockItems.find((item) => item.id === selectedItemId) ?? null,
    [stockItems, selectedItemId]
  );

  const lowStockItems = useMemo(
    () => stockItems.filter((item) => item.currentQty < item.minQty),
    [stockItems]
  );

  const filteredItems = useMemo(() => {
    if (categoryFilter === "all") return stockItems;
    return stockItems.filter((item) => item.category === categoryFilter);
  }, [stockItems, categoryFilter]);

  const wouldDropBelowMin = useMemo(() => {
    if (!selectedItem || !quantity) return false;
    const qty = parseFloat(quantity);
    if (isNaN(qty)) return false;
    return selectedItem.currentQty - qty < selectedItem.minQty;
  }, [selectedItem, quantity]);

  const canSubmit = useMemo(() => {
    if (!selectedItemId || !quantity) return false;
    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) return false;
    if (!selectedItem) return false;
    if (qty > selectedItem.currentQty) return false;
    return true;
  }, [selectedItemId, quantity, selectedItem]);

  const handleSubmit = useCallback(async () => {
    if (!canSubmit || !selectedItem) return;

    const qty = parseFloat(quantity);
    const newQty = Math.max(0, selectedItem.currentQty - qty);

    const createdAtStr = new Date().toLocaleString("tr-TR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });

    const userId = user?.uid ?? "unknown";
    const userName =
      (userData?.displayName as string) ??
      "Bilinmeyen Kullanıcı";

    try {
      // Persist stock movement to Firestore
      const realHorseId = targetHorseId && targetHorseId !== "__none__" ? targetHorseId : "";
      await addMovement({
        stockItemId: selectedItem.id,
        type: "out",
        quantity: qty,
        reason: reason || "",
        performedBy: userId,
        ...(realHorseId ? { targetHorseId: realHorseId, targetHorseName: horseMap[realHorseId] } : {}),
      });

      // Update the stock item's quantity in Firestore
      await updateStockItem(selectedItem.id, {
        currentQty: newQty,
      });
    } catch (error) {
      console.error("Stok hareketi kaydedilemedi:", error);
    }

    // Create local movement for UI
    const newMovement: StockMovement = {
      id: `mv_${Date.now()}`,
      stockItemId: selectedItem.id,
      stockItemName: selectedItem.name,
      type: "out",
      quantity: qty,
      reason: reason || undefined,
      userId,
      userName,
      createdAt: createdAtStr,
    };

    setMovements((prev) => [newMovement, ...prev]);

    // Decrease stock locally
    setStockOverrides((prev) => ({
      ...prev,
      [selectedItem.id]: newQty,
    }));

    // Check if dropped below min
    if (newQty < selectedItem.minQty) {
      setShowMinWarning(true);
      setTimeout(() => setShowMinWarning(false), 4000);
    }

    // Success
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      setSelectedItemId("");
      setQuantity("");
      setReason("");
      setTargetHorseId("__none__");
    }, 2000);
  }, [canSubmit, selectedItem, quantity, reason, targetHorseId, user, userData, addMovement, updateStockItem, horseMap]);

  if (stockLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto">
        <LoadingSkeleton variant="card" count={3} className="lg:grid-cols-3" />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 space-y-6 max-w-4xl mx-auto"
    >
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Package className="h-6 w-6" />
          Stok Kullanımı
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Stok ürünlerini kullanın ve envanter durumunu takip edin
        </p>
      </div>

      {/* Low Stock Alert */}
      <AnimatePresence>
        {lowStockItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <Card className="border-red-300 dark:border-red-800 bg-red-50/50 dark:bg-red-950/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  <span className="font-semibold text-red-700 dark:text-red-400">
                    Düşük Stok Uyarısı
                  </span>
                  <Badge variant="destructive" className="ml-auto">
                    {lowStockItems.length} ürün
                  </Badge>
                </div>
                <div className="space-y-2">
                  {lowStockItems.map((item) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-center justify-between text-sm bg-white/60 dark:bg-gray-900/40 rounded-lg p-2"
                    >
                      <div className="flex items-center gap-2">
                        <TrendingDown className="h-4 w-4 text-red-500" />
                        <span className="font-medium">{item.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-red-600 dark:text-red-400 font-bold">
                          {item.currentQty} {STOCK_UNIT_LABELS[item.unit]}
                        </span>
                        <span className="text-muted-foreground ml-1">
                          / Min: {item.minQty}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Animation Overlay */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="bg-white dark:bg-gray-800 rounded-2xl p-10 shadow-2xl flex flex-col items-center gap-4"
            >
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 200, delay: 0.1 }}
              >
                <CheckCircle2 className="h-20 w-20 text-green-500" />
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-xl font-bold"
              >
                Stok Kullanımı Kaydedildi
              </motion.p>
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-sm text-muted-foreground"
              >
                {selectedItem?.name} için {quantity}{" "}
                {selectedItem ? STOCK_UNIT_LABELS[selectedItem.unit] : ""} kullanım
                kaydedildi.
              </motion.p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Min Warning Toast */}
      <AnimatePresence>
        {showMinWarning && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50"
          >
            <div className="bg-red-600 text-white rounded-xl p-4 shadow-2xl flex items-center gap-3">
              <AlertTriangle className="h-6 w-6 flex-shrink-0" />
              <div>
                <p className="font-semibold">Minimum Stok Uyarısı</p>
                <p className="text-sm text-red-100">
                  Ürün minimum stok seviyesinin altına düştü. Yöneticiye bilgi verildi.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Usage Form */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card className="border-2 border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2">
              <Minus className="h-5 w-5" />
              Stok Kullan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Product select */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Ürün Seçimi
              </label>
              <Select
                value={selectedItemId}
                onValueChange={setSelectedItemId}
              >
                <SelectTrigger className="h-14 text-base">
                  <SelectValue placeholder="Ürün seçin..." />
                </SelectTrigger>
                <SelectContent>
                  {stockItems.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      <div className="flex items-center justify-between w-full gap-3">
                        <span>{item.name}</span>
                        <span className="text-xs text-muted-foreground">
                          ({item.currentQty} {STOCK_UNIT_LABELS[item.unit]})
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Quantity + Unit */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Miktar
              </label>
              <div className="flex gap-3 items-center">
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  max={selectedItem?.currentQty ?? 9999}
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="h-14 text-xl font-bold text-center flex-1"
                  placeholder="0"
                />
                <div className="h-14 px-5 flex items-center justify-center rounded-md bg-muted text-muted-foreground font-semibold text-base min-w-[70px]">
                  {selectedItem
                    ? STOCK_UNIT_LABELS[selectedItem.unit]
                    : "birim"}
                </div>
              </div>
              {/* Current stock indicator */}
              {selectedItem && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-xs text-muted-foreground mt-2"
                >
                  Mevcut stok: {selectedItem.currentQty}{" "}
                  {STOCK_UNIT_LABELS[selectedItem.unit]}
                  {quantity &&
                    !isNaN(parseFloat(quantity)) &&
                    parseFloat(quantity) > 0 && (
                      <span className="ml-2">
                        Kalan:{" "}
                        <span
                          className={cn(
                            "font-semibold",
                            selectedItem.currentQty - parseFloat(quantity) <
                              selectedItem.minQty
                              ? "text-red-500"
                              : "text-green-600"
                          )}
                        >
                          {Math.max(
                            0,
                            selectedItem.currentQty - parseFloat(quantity)
                          ).toFixed(1)}{" "}
                          {STOCK_UNIT_LABELS[selectedItem.unit]}
                        </span>
                      </span>
                    )}
                </motion.p>
              )}
            </div>

            {/* Below min warning */}
            <AnimatePresence>
              {wouldDropBelowMin && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="flex items-center gap-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-3"
                >
                  <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">Düşük Stok Uyarısı</p>
                    <p className="text-xs">
                      Bu kullanım sonrası stok minimum seviyenin (
                      {selectedItem?.minQty}{" "}
                      {selectedItem
                        ? STOCK_UNIT_LABELS[selectedItem.unit]
                        : ""}
                      ) altına düşecektir.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Horse selector */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Hangi at icin? (Opsiyonel)
              </label>
              <Select
                value={targetHorseId}
                onValueChange={setTargetHorseId}
              >
                <SelectTrigger className="h-14 text-base">
                  <SelectValue placeholder="At secin (opsiyonel)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Secim yok</SelectItem>
                  {horses.map((h) => (
                    <SelectItem key={h.id as string} value={h.id as string}>
                      {(h.name as string) || (h.id as string)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-sm font-semibold mb-2">
                Aciklama / Sebep
              </label>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ornegin: Yildiz icin sabah yemi"
                className="min-h-[80px] text-base"
              />
            </div>

            {/* Over stock error */}
            <AnimatePresence>
              {selectedItem &&
                quantity &&
                parseFloat(quantity) > selectedItem.currentQty && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="flex items-center gap-2 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-3"
                  >
                    <AlertTriangle className="h-5 w-5 flex-shrink-0" />
                    <p className="text-sm font-semibold">
                      Mevcut stoktan fazla kullanamazsınız.
                    </p>
                  </motion.div>
                )}
            </AnimatePresence>

            {/* Submit */}
            <motion.div whileTap={{ scale: 0.97 }}>
              <Button
                className="w-full h-14 text-lg font-semibold"
                disabled={!canSubmit}
                onClick={handleSubmit}
              >
                <Minus className="h-5 w-5 mr-2" />
                Kullan
              </Button>
            </motion.div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stock Overview */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wide">
          Stok Durumu
        </h2>

        {/* Category filter - horizontal scroll */}
        <div className="flex flex-nowrap gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:-mx-6 sm:px-6 scrollbar-hide">
          {categoryFilterOptions.map((option) => {
            const isActive = categoryFilter === option.value;
            return (
              <motion.button
                key={option.value}
                whileTap={{ scale: 0.95 }}
                onClick={() => setCategoryFilter(option.value)}
                className={cn(
                  "flex-shrink-0 whitespace-nowrap px-4 py-2.5 rounded-full text-sm font-medium border-2 transition-all",
                  isActive
                    ? "border-primary bg-primary/10 text-primary shadow-sm"
                    : "border-transparent bg-muted/50 text-muted-foreground hover:bg-muted"
                )}
              >
                {option.label}
              </motion.button>
            );
          })}
        </div>

        {/* Stock grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-3"
          key={categoryFilter}
        >
          {filteredItems.map((item) => {
            const percent = getStockPercent(item.currentQty, item.minQty);
            const colorClass = getStockColor(percent);
            const isBelowMin = item.currentQty < item.minQty;

            return (
              <motion.div key={item.id} variants={itemVariants} layout>
                <Card
                  className={cn(
                    "transition-all",
                    isBelowMin
                      ? "border-red-300 dark:border-red-800 bg-red-50/30 dark:bg-red-950/10"
                      : ""
                  )}
                >
                  <CardContent className="p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-base truncate">
                            {item.name}
                          </p>
                          {isBelowMin && (
                            <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0" />
                          )}
                        </div>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          <Badge
                            className={cn(
                              "border-0 text-[10px]",
                              CATEGORY_COLORS[item.category] || DEFAULT_CATEGORY_COLOR
                            )}
                          >
                            {categoryMap[item.category] || item.category}
                          </Badge>
                          <Badge
                            className={cn(
                              "border-0 text-[10px]",
                              OWNERSHIP_BADGE_COLORS[item.ownership] || DEFAULT_CATEGORY_COLOR
                            )}
                          >
                            {STOCK_OWNERSHIP_LABELS[item.ownership as StockOwnership] || item.ownership}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p
                          className={cn(
                            "text-xl font-bold",
                            isBelowMin
                              ? "text-red-600 dark:text-red-400"
                              : ""
                          )}
                        >
                          {item.currentQty}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {STOCK_UNIT_LABELS[item.unit] || item.unit}
                        </p>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div>
                      <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                        <motion.div
                          className={cn("h-2.5 rounded-full", colorClass)}
                          initial={{ width: 0 }}
                          animate={{ width: `${percent}%` }}
                          transition={{ duration: 0.8, ease: "easeOut" }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span
                          className={cn(
                            "text-xs",
                            isBelowMin
                              ? "text-red-500 font-semibold"
                              : "text-muted-foreground"
                          )}
                        >
                          Min: {item.minQty} {STOCK_UNIT_LABELS[item.unit] || item.unit}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          %{percent}
                        </span>
                      </div>
                    </div>

                    {/* Supplier */}
                    {item.supplierName && (
                      <p className="text-xs text-muted-foreground">
                        Tedarikçi: {item.supplierName}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>

        {filteredItems.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-12 text-muted-foreground"
          >
            <Package className="h-12 w-12 mx-auto mb-3 opacity-40" />
            <p className="text-sm">Bu kategoride ürün bulunmamaktadır.</p>
          </motion.div>
        )}
      </motion.div>

      {/* Recent Movements (Collapsible) */}
      {movements.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowMovements(!showMovements)}
            className="w-full flex items-center justify-between p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-muted-foreground" />
              <span className="font-semibold">Son Hareketler</span>
              <Badge variant="secondary">{movements.length}</Badge>
            </div>
            <motion.div
              animate={{ rotate: showMovements ? 180 : 0 }}
              transition={{ duration: 0.2 }}
            >
              <ChevronDown className="h-5 w-5 text-muted-foreground" />
            </motion.div>
          </motion.button>

          <AnimatePresence>
            {showMovements && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="space-y-2 mt-3">
                  {movements.map((mv, index) => (
                    <motion.div
                      key={mv.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.04 }}
                      className={cn(
                        "rounded-xl border p-3 transition-colors",
                        mv.type === "in"
                          ? "border-green-200 dark:border-green-800/50 bg-green-50/50 dark:bg-green-950/10"
                          : mv.type === "adjustment"
                            ? "border-blue-200 dark:border-blue-800/50 bg-blue-50/50 dark:bg-blue-950/10"
                            : "border-red-200 dark:border-red-800/50 bg-red-50/50 dark:bg-red-950/10"
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          {mv.type === "in" ? (
                            <ArrowDownCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                          ) : mv.type === "adjustment" ? (
                            <RefreshCw className="h-5 w-5 text-blue-500 flex-shrink-0" />
                          ) : (
                            <ArrowUpCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">
                              {mv.stockItemName}
                            </p>
                            {mv.reason && (
                              <p className="text-xs text-muted-foreground truncate mt-0.5">
                                {mv.reason}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right flex-shrink-0 ml-3">
                          <p
                            className={cn(
                              "font-bold text-sm",
                              mv.type === "in"
                                ? "text-green-600 dark:text-green-400"
                                : mv.type === "adjustment"
                                  ? "text-blue-600 dark:text-blue-400"
                                  : "text-red-600 dark:text-red-400"
                            )}
                          >
                            {mv.type === "in" ? "+" : mv.type === "adjustment" ? "" : "-"}
                            {Math.abs(mv.quantity)}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {mv.type === "in" ? "Giris"
                              : mv.type === "out" ? "Cikis"
                              : mv.type === "adjustment" ? "Duzeltme"
                              : mv.type === "spoiled" ? "Bozulma"
                              : mv.type === "expired" ? "Suresi Gecmis"
                              : mv.type === "waste" ? "Fire"
                              : mv.type === "ratio_problem" ? "Rasyon Problemi"
                              : mv.type === "disposal" ? "Imha"
                              : mv.type}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-2 text-[10px] text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span>{mv.userName}</span>
                        </div>
                        <span>{mv.createdAt}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </motion.div>
  );
}
