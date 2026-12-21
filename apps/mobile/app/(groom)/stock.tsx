import React, { useState, useMemo, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Modal, Alert, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Package, AlertTriangle, Minus, X } from "lucide-react-native";
import { useStockItems, useClubMutation, useStockCategories } from "@/lib/hooks/use-club-data";
import { useHorseMap } from "@/lib/hooks/use-entity-maps";
import { useAuth } from "@/lib/auth-context";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import { SYSTEM_STOCK_CATEGORIES } from "@benimkulubum/shared";
import type { StockUnit } from "@benimkulubum/shared";

interface StockItemData { id: string; name: string; category: string; unit: StockUnit; currentQty: number; minQty: number; }

const STOCK_UNIT_LABELS_ASCII: Record<StockUnit, string> = { kg: "kg", litre: "litre", piece: "adet" };
const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  feed_hay: { bg: "#FEF3C7", text: "#92400E" }, feed_grain: { bg: "#FDE68A", text: "#92400E" },
  supplement: { bg: "#DBEAFE", text: "#1E40AF" }, medicine: { bg: "#FEE2E2", text: "#991B1B" },
  grooming: { bg: "#F3E8FF", text: "#6B21A8" }, other: { bg: "#F3F4F6", text: "#374151" },
};
const DEFAULT_CATEGORY_COLOR = { bg: "#F3F4F6", text: "#374151" };

export default function StockScreen() {
  const { user, userData } = useAuth();
  const { data: rawStockItems, loading: stockLoading } = useStockItems();
  const { data: rawStockCategories } = useStockCategories();
  const { addItem: addMovement } = useClubMutation("stockMovements");
  const { updateItem: updateStockItem } = useClubMutation("stockItems");
  const horseMap = useHorseMap();

  const categoryMap: Record<string, string> = useMemo(() => {
    const map: Record<string, string> = {};
    for (const sys of SYSTEM_STOCK_CATEGORIES) map[sys.slug] = sys.name;
    for (const cat of rawStockCategories) { const slug = (cat.slug as string) || ""; const name = (cat.name as string) || ""; if (slug && name) map[slug] = name; }
    return map;
  }, [rawStockCategories]);

  const categoryFilterOptions = useMemo(() => {
    const systemSlugs = new Set(SYSTEM_STOCK_CATEGORIES.map((s) => s.slug));
    const options: { value: string; label: string }[] = [{ value: "all", label: "Tumu" }];
    for (const sys of SYSTEM_STOCK_CATEGORIES) options.push({ value: sys.slug, label: sys.name });
    for (const cat of rawStockCategories) { const slug = (cat.slug as string) || ""; const name = (cat.name as string) || ""; if (slug && name && !systemSlugs.has(slug)) options.push({ value: slug, label: name }); }
    return options;
  }, [rawStockCategories]);

  const stockItems: StockItemData[] = useMemo(() => {
    return rawStockItems.map((item) => ({ id: (item.id as string) || "", name: (item.name as string) || "Bilinmeyen Urun", category: (item.category as string) || "other", unit: ((item.unit as string) || "kg") as StockUnit, currentQty: (item.currentQty as number) ?? (item.currentQuantity as number) ?? 0, minQty: (item.minQty as number) ?? (item.minimumQuantity as number) ?? 0 }));
  }, [rawStockItems]);

  const [stockOverrides, setStockOverrides] = useState<Record<string, number>>({});
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [showUseModal, setShowUseModal] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string>("");
  const [useQuantity, setUseQuantity] = useState<string>("");
  const [useReason, setUseReason] = useState<string>("");
  const [useHorseId, setUseHorseId] = useState<string>("");

  const mergedItems = useMemo(() => stockItems.map((item) => { const override = stockOverrides[item.id]; return override !== undefined ? { ...item, currentQty: override } : item; }), [stockItems, stockOverrides]);
  const filteredItems = useMemo(() => categoryFilter === "all" ? mergedItems : mergedItems.filter((item) => item.category === categoryFilter), [mergedItems, categoryFilter]);
  const lowStockItems = useMemo(() => mergedItems.filter((item) => item.currentQty < item.minQty), [mergedItems]);
  const selectedItem = useMemo(() => mergedItems.find((item) => item.id === selectedItemId) ?? null, [mergedItems, selectedItemId]);
  const horseOptions = useMemo(() => Object.entries(horseMap).map(([id, name]) => ({ id, name })), [horseMap]);

  const handleOpenUseModal = useCallback((itemId: string) => { setSelectedItemId(itemId); setUseQuantity(""); setUseReason(""); setUseHorseId(""); setShowUseModal(true); }, []);

  const handleUseStock = useCallback(async () => {
    if (!selectedItem || !useQuantity) { Alert.alert("Eksik Bilgi", "Lutfen miktar girin."); return; }
    const qty = parseFloat(useQuantity);
    if (isNaN(qty) || qty <= 0) { Alert.alert("Hata", "Gecerli bir miktar girin."); return; }
    if (qty > selectedItem.currentQty) { Alert.alert("Yetersiz Stok", `Mevcut stok: ${selectedItem.currentQty} ${STOCK_UNIT_LABELS_ASCII[selectedItem.unit]}.`); return; }
    const newQty = selectedItem.currentQty - qty;
    setStockOverrides((prev) => ({ ...prev, [selectedItem.id]: newQty }));
    try { await addMovement({ stockItemId: selectedItem.id, stockItemName: selectedItem.name, type: "out", quantity: qty, reason: useReason || undefined, horseId: useHorseId || undefined, userId: userData?.uid || user?.uid }); await updateStockItem(selectedItem.id, { currentQty: newQty }); } catch (err) { console.error("Stok hareketi kaydilamadi:", err); }
    setShowUseModal(false);
    if (newQty < selectedItem.minQty) Alert.alert("Dusuk Stok Uyarisi", `${selectedItem.name} stok miktari minimum seviyenin altina dustu!`);
  }, [selectedItem, useQuantity, useReason, useHorseId, addMovement, updateStockItem, userData, user]);

  if (stockLoading) return <LoadingScreen />;
  if (stockItems.length === 0) return (<SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["bottom"]}><EmptyState icon={Package} title="Stok kaydi bulunamadi" subtitle="Henuz stok urunu eklenmemis." /></SafeAreaView>);

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {lowStockItems.length > 0 && (
          <View style={st.warningBox}><AlertTriangle size={20} color="#DC2626" /><View style={{ marginLeft: 12, flex: 1 }}><Text style={st.warningTitle}>Dusuk Stok Uyarisi</Text><Text style={st.warningSubtitle}>{lowStockItems.length} urun minimum seviyenin altinda.</Text></View></View>
        )}
        <Text style={st.sectionLabel}>Kategori</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }} style={{ marginBottom: 16 }}>
          {categoryFilterOptions.map((opt) => (
            <TouchableOpacity key={opt.value} onPress={() => setCategoryFilter(opt.value)} style={[st.filterChip, categoryFilter === opt.value ? st.filterChipActive : st.filterChipInactive]}>
              <Text style={[st.filterChipText, { color: categoryFilter === opt.value ? "#FFFFFF" : "#4B5563" }]}>{opt.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={st.itemsContainer}>
          {filteredItems.length === 0 ? (
            <View style={{ paddingVertical: 48, alignItems: "center" }}><Package size={40} color="#9CA3AF" /><Text style={{ color: "#6B7280", marginTop: 8 }}>Bu kategoride urun bulunamadi.</Text></View>
          ) : filteredItems.map((item) => {
            const isLow = item.currentQty < item.minQty;
            const catColor = CATEGORY_COLORS[item.category] || DEFAULT_CATEGORY_COLOR;
            const percent = item.minQty > 0 ? Math.min(100, Math.round((item.currentQty / Math.max(item.minQty * 3, item.currentQty * 1.2)) * 100)) : 100;
            const barColor = percent > 50 ? "#22C55E" : percent > 25 ? "#EAB308" : "#EF4444";
            return (
              <View key={item.id} style={[st.stockCard, { borderColor: isLow ? "#FECACA" : "#F3F4F6" }]}>
                <View style={{ padding: 16 }}>
                  <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
                    <View style={{ flex: 1, marginRight: 12 }}>
                      <Text style={st.itemName}>{item.name}</Text>
                      <View style={[st.catBadge, { backgroundColor: catColor.bg }]}><Text style={[st.catBadgeText, { color: catColor.text }]}>{categoryMap[item.category] || item.category}</Text></View>
                    </View>
                    <View style={{ alignItems: "flex-end" }}><Text style={[st.itemQty, { color: isLow ? "#DC2626" : "#111827" }]}>{item.currentQty}</Text><Text style={st.itemUnit}>{STOCK_UNIT_LABELS_ASCII[item.unit]}</Text></View>
                  </View>
                  <View style={st.barTrack}><View style={[st.barFill, { width: `${percent}%`, backgroundColor: barColor }]} /></View>
                  {isLow && (<View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}><AlertTriangle size={14} color="#DC2626" /><Text style={{ fontSize: 12, color: "#DC2626", marginLeft: 4 }}>Minimum: {item.minQty} {STOCK_UNIT_LABELS_ASCII[item.unit]}</Text></View>)}
                  <TouchableOpacity onPress={() => handleOpenUseModal(item.id)} style={st.useButton}><Minus size={16} color="#374151" /><Text style={st.useButtonText}>Stok Kullan</Text></TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <Modal visible={showUseModal} animationType="slide" transparent onRequestClose={() => setShowUseModal(false)}>
        <View style={st.modalOverlay}>
          <View style={st.modalContent}>
            <View style={st.modalHeader}><Text style={st.modalTitle}>Stok Kullan</Text><TouchableOpacity onPress={() => setShowUseModal(false)} style={st.modalCloseBtn}><X size={20} color="#374151" /></TouchableOpacity></View>
            {selectedItem && (<>
              <View style={st.modalProductInfo}><Text style={st.modalProductName}>{selectedItem.name}</Text><Text style={st.modalProductSub}>Mevcut: {selectedItem.currentQty} {STOCK_UNIT_LABELS_ASCII[selectedItem.unit]}</Text></View>
              <Text style={st.modalLabel}>Miktar ({STOCK_UNIT_LABELS_ASCII[selectedItem.unit]})</Text>
              <TextInput value={useQuantity} onChangeText={setUseQuantity} keyboardType="decimal-pad" placeholder="0" style={st.modalInput} />
              <Text style={st.modalLabel}>At (Opsiyonel)</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }} contentContainerStyle={{ gap: 8 }}>
                <TouchableOpacity onPress={() => setUseHorseId("")} style={[st.filterChip, !useHorseId ? st.filterChipActive : st.filterChipInactive]}><Text style={[st.filterChipText, { color: !useHorseId ? "#FFFFFF" : "#4B5563" }]}>Yok</Text></TouchableOpacity>
                {horseOptions.map((h) => (<TouchableOpacity key={h.id} onPress={() => setUseHorseId(h.id)} style={[st.filterChip, useHorseId === h.id ? st.filterChipActive : st.filterChipInactive]}><Text style={[st.filterChipText, { color: useHorseId === h.id ? "#FFFFFF" : "#4B5563" }]}>{h.name}</Text></TouchableOpacity>))}
              </ScrollView>
              <Text style={st.modalLabel}>Neden (Opsiyonel)</Text>
              <TextInput value={useReason} onChangeText={setUseReason} placeholder="Kullanim nedeni..." multiline numberOfLines={2} style={st.modalNoteInput} textAlignVertical="top" />
              <View style={{ flexDirection: "row", gap: 12 }}>
                <TouchableOpacity onPress={() => setShowUseModal(false)} style={st.modalCancelBtn}><Text style={st.modalCancelText}>Iptal</Text></TouchableOpacity>
                <TouchableOpacity onPress={handleUseStock} style={st.modalSubmitBtn}><Text style={st.modalSubmitText}>Kullan</Text></TouchableOpacity>
              </View>
            </>)}
            <View style={{ height: 32 }} />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  warningBox: { backgroundColor: "#FEF2F2", marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#FECACA", flexDirection: "row", alignItems: "flex-start" },
  warningTitle: { fontSize: 14, fontWeight: "600", color: "#991B1B" },
  warningSubtitle: { fontSize: 12, color: "#DC2626", marginTop: 4 },
  sectionLabel: { fontSize: 12, fontWeight: "600", color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.5, paddingHorizontal: 16, marginTop: 16, marginBottom: 8 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 9999, borderWidth: 1 },
  filterChipActive: { borderColor: "#2563EB", backgroundColor: "#2563EB" },
  filterChipInactive: { borderColor: "#D1D5DB", backgroundColor: "#FFFFFF" },
  filterChipText: { fontSize: 14, fontWeight: "500" },
  itemsContainer: { paddingHorizontal: 16, marginBottom: 24 },
  stockCard: { backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, marginBottom: 12, overflow: "hidden" },
  itemName: { fontSize: 16, fontWeight: "bold", color: "#111827" },
  catBadge: { alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999, marginTop: 4 },
  catBadgeText: { fontSize: 12, fontWeight: "500" },
  itemQty: { fontSize: 24, fontWeight: "bold" },
  itemUnit: { fontSize: 12, color: "#6B7280" },
  barTrack: { height: 8, backgroundColor: "#E5E7EB", borderRadius: 9999, overflow: "hidden", marginBottom: 8 },
  barFill: { height: "100%", borderRadius: 9999 },
  useButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", backgroundColor: "#F9FAFB" },
  useButtonText: { fontSize: 14, fontWeight: "600", color: "#374151", marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24 },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: "#111827" },
  modalCloseBtn: { width: 40, height: 40, borderRadius: 9999, backgroundColor: "#F3F4F6", alignItems: "center", justifyContent: "center" },
  modalProductInfo: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 16, marginBottom: 16 },
  modalProductName: { fontSize: 16, fontWeight: "600", color: "#111827" },
  modalProductSub: { fontSize: 14, color: "#6B7280", marginTop: 4 },
  modalLabel: { fontSize: 14, fontWeight: "500", color: "#374151", marginBottom: 8 },
  modalInput: { backgroundColor: "#FFFFFF", height: 56, borderRadius: 12, textAlign: "center", fontSize: 20, fontWeight: "bold", color: "#111827", borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 16 },
  modalNoteInput: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#E5E7EB", fontSize: 16, color: "#1F2937", marginBottom: 24 },
  modalCancelBtn: { flex: 1, height: 56, borderRadius: 12, borderWidth: 1, borderColor: "#D1D5DB", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  modalCancelText: { fontSize: 16, fontWeight: "600", color: "#4B5563" },
  modalSubmitBtn: { flex: 1, height: 56, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#1B4F72" },
  modalSubmitText: { fontSize: 16, fontWeight: "600", color: "#FFFFFF" },
});
