import React, { useState, useMemo, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CheckCircle2, Clock, ChevronRight, UtensilsCrossed } from "lucide-react-native";
import { useHorses, useFeedingPlans, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";

type ConsumptionLevel = "full" | "half" | "little" | "none";

interface FeedingSlot {
  id: string; time: string; feedType: string; amount: number; brand: string;
  status: "completed" | "pending" | "skipped"; givenAmount?: number; consumed?: ConsumptionLevel; deviationNote?: string;
}

interface HorseFeedingPlan { horseId: string; horseName: string; avatarColor: string; slots: FeedingSlot[]; }

const CONSUMPTION_OPTIONS: { value: ConsumptionLevel; label: string }[] = [
  { value: "full", label: "Tamamini yedi" }, { value: "half", label: "Yarisini yedi" },
  { value: "little", label: "Az yedi" }, { value: "none", label: "Yemedi" },
];

const AVATAR_COLOR_HEX = ["#F59E0B","#3B82F6","#6B7280","#10B981","#F43F5E","#6366F1","#14B8A6","#F97316","#06B6D4","#8B5CF6"];

function getInitials(name: string): string { return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2); }

export default function FeedingScreen() {
  const { user, userData } = useAuth();
  const { data: rawHorses, loading: horsesLoading } = useHorses();
  const { data: rawFeedingPlans, loading: feedingLoading } = useFeedingPlans();
  const { addItem: addFeedingLog } = useClubMutation("feedingLogs");
  const dataLoading = horsesLoading || feedingLoading;

  const horseFeedingPlans: HorseFeedingPlan[] = useMemo(() => {
    return rawHorses.map((h, index) => {
      const horseId = h.id as string;
      const horseName = (h.name as string) || (h.displayName as string) || "Bilinmeyen At";
      const avatarColor = "";
      const plan = rawFeedingPlans.find((fp) => (fp.horseId as string) === horseId && fp.isActive !== false);
      let slots: FeedingSlot[] = [];
      if (plan) {
        const meals = (plan.rations as unknown[]) || (plan.meals as unknown[]) || [];
        if (Array.isArray(meals)) {
          slots = meals.map((meal: unknown, idx: number) => {
            const m = meal as Record<string, unknown>;
            return { id: `${horseId}-s${idx}`, time: (m.time as string) || `${7 + idx * 5}:00`, feedType: (m.feedType as string) || (m.type as string) || "Kuru Yem", amount: (m.amount as number) || (m.kg as number) || 3, brand: (m.brand as string) || "", status: ((m.status as string) || "pending") as "completed" | "pending" | "skipped" };
          });
        }
      }
      if (slots.length === 0) {
        slots = [
          { id: `${horseId}-s0`, time: "07:00", feedType: "Kuru Yem", amount: 3, brand: "", status: "pending" },
          { id: `${horseId}-s1`, time: "12:00", feedType: "Kuru Yem", amount: 2.5, brand: "", status: "pending" },
          { id: `${horseId}-s2`, time: "18:00", feedType: "Kuru Yem", amount: 3, brand: "", status: "pending" },
        ];
      }
      return { horseId, horseName, avatarColor, slots };
    });
  }, [rawHorses, rawFeedingPlans]);

  const [slotOverrides, setSlotOverrides] = useState<Record<string, Partial<FeedingSlot>>>({});
  const [selectedHorseId, setSelectedHorseId] = useState<string>("");
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [formGivenAmount, setFormGivenAmount] = useState<string>("");
  const [formConsumed, setFormConsumed] = useState<ConsumptionLevel | "">("");
  const [formNote, setFormNote] = useState<string>("");

  useMemo(() => { if (!selectedHorseId && horseFeedingPlans.length > 0) setSelectedHorseId(horseFeedingPlans[0].horseId); }, [horseFeedingPlans, selectedHorseId]);

  const horses: HorseFeedingPlan[] = useMemo(() => {
    return horseFeedingPlans.map((h) => ({ ...h, slots: h.slots.map((s) => { const override = slotOverrides[s.id]; return override ? { ...s, ...override } : s; }) }));
  }, [horseFeedingPlans, slotOverrides]);

  const selectedHorse = useMemo(() => horses.find((h) => h.horseId === selectedHorseId) ?? horses[0], [horses, selectedHorseId]);

  const handleSelectSlot = useCallback((slotId: string) => {
    if (!selectedHorse) return;
    const slot = selectedHorse.slots.find((s) => s.id === slotId);
    if (!slot || slot.status !== "pending") return;
    setActiveSlotId(slotId); setFormGivenAmount(String(slot.amount)); setFormConsumed(""); setFormNote("");
  }, [selectedHorse]);

  const handleSave = useCallback(async () => {
    if (!activeSlotId || !formConsumed || !selectedHorse) return;
    const slot = selectedHorse.slots.find((s) => s.id === activeSlotId);
    if (!slot) return;
    setSlotOverrides((prev) => ({ ...prev, [activeSlotId]: { status: "completed" as const, givenAmount: parseFloat(formGivenAmount) || slot.amount, consumed: formConsumed as ConsumptionLevel, deviationNote: formNote || undefined } }));
    try { await addFeedingLog({ horseId: selectedHorse.horseId, date: new Date(), mealLabel: `${slot.time} - ${slot.feedType}`, givenAmount: parseFloat(formGivenAmount) || slot.amount, consumptionLevel: formConsumed, notes: formNote || undefined, completedBy: userData?.uid || user?.uid, completedAt: new Date() }); } catch (err) { console.error("Beslenme kaydi yapilamadi:", err); }
    setActiveSlotId(null);
  }, [activeSlotId, formConsumed, formGivenAmount, formNote, selectedHorse, addFeedingLog, user, userData]);

  if (dataLoading) return <LoadingScreen />;

  if (horseFeedingPlans.length === 0) {
    return (<SafeAreaView style={s.containerWhite} edges={["bottom"]}><EmptyState icon={UtensilsCrossed} title="Henuz at kaydi bulunmuyor" subtitle="Beslenme planlari icin once at ekleyin." /></SafeAreaView>);
  }

  const completedTotal = horses.reduce((acc, h) => acc + h.slots.filter((sl) => sl.status === "completed").length, 0);
  const totalSlots = horses.reduce((acc, h) => acc + h.slots.length, 0);
  const progressPercent = totalSlots > 0 ? Math.round((completedTotal / totalSlots) * 100) : 0;

  return (
    <SafeAreaView style={s.container} edges={["bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Today Summary */}
        <View style={s.summaryCard}>
          <View style={s.summaryRow}><Text style={s.summaryLabel}>Bugunun Ozeti</Text><Text style={s.summaryValue}>{completedTotal} / {totalSlots} yemleme</Text></View>
          <View style={s.progressTrack}><View style={[s.progressFill, { width: `${progressPercent}%` }]} /></View>
          <Text style={s.progressText}>%{progressPercent} tamamlandi</Text>
        </View>

        {/* Horse Selector */}
        <Text style={s.sectionLabel}>At Secimi</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} style={{ marginBottom: 16 }}>
          {horses.map((horse, index) => {
            const isSelected = horse.horseId === selectedHorseId;
            const done = horse.slots.filter((sl) => sl.status === "completed").length;
            const total = horse.slots.length;
            return (
              <TouchableOpacity key={horse.horseId} onPress={() => { setSelectedHorseId(horse.horseId); setActiveSlotId(null); }} style={[s.horseCard, isSelected && s.horseCardSelected]}>
                <View style={[s.horseAvatar, { backgroundColor: AVATAR_COLOR_HEX[index % AVATAR_COLOR_HEX.length] }]}><Text style={s.horseAvatarText}>{getInitials(horse.horseName)}</Text></View>
                <Text style={s.horseCardName} numberOfLines={1}>{horse.horseName}</Text>
                <Text style={s.horseCardSub}>{done}/{total} yemleme</Text>
                {done === total && total > 0 && <CheckCircle2 size={16} color="#16A34A" style={{ marginTop: 4 }} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Selected Horse Feeding Plan */}
        {selectedHorse && (
          <View style={s.planContainer}>
            <View style={s.planCard}>
              <View style={s.planHeader}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <View style={[s.planHeaderAvatar, { backgroundColor: AVATAR_COLOR_HEX[horses.indexOf(selectedHorse) % AVATAR_COLOR_HEX.length] }]}><Text style={s.planHeaderAvatarText}>{getInitials(selectedHorse.horseName)}</Text></View>
                  <Text style={s.planHeaderTitle}>{selectedHorse.horseName} - Gunluk Plan</Text>
                </View>
                <View style={s.planHeaderCount}><Text style={s.planHeaderCountText}>{selectedHorse.slots.filter((sl) => sl.status === "completed").length}/{selectedHorse.slots.length}</Text></View>
              </View>

              {selectedHorse.slots.map((slot) => {
                const isActive = activeSlotId === slot.id;
                return (
                  <View key={slot.id}>
                    <TouchableOpacity onPress={() => { if (slot.status === "pending" && !isActive) handleSelectSlot(slot.id); }}
                      style={[s.slotRow, slot.status === "completed" ? s.slotCompleted : isActive ? s.slotActive : s.slotPending]}>
                      <View style={s.slotMain}>
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                          {slot.status === "completed" ? <CheckCircle2 size={24} color="#16A34A" /> : <Clock size={24} color="#EAB308" />}
                          <View style={{ marginLeft: 12 }}><Text style={s.slotTime}>{slot.time}</Text><Text style={s.slotType}>{slot.feedType}</Text></View>
                        </View>
                        <View style={{ alignItems: "flex-end" }}><Text style={s.slotAmount}>{slot.amount} kg</Text>{slot.brand ? <Text style={s.slotBrand}>{slot.brand}</Text> : null}</View>
                      </View>
                      {slot.status === "completed" && slot.givenAmount !== undefined && (
                        <View style={s.slotCompletedInfo}><View style={s.slotCompletedRow}><Text style={s.slotInfoText}>Verilen: {slot.givenAmount} kg</Text><Text style={s.slotInfoText}>{CONSUMPTION_OPTIONS.find((c) => c.value === slot.consumed)?.label ?? "-"}</Text></View>
                        {slot.deviationNote ? <Text style={s.slotNote}>Not: {slot.deviationNote}</Text> : null}</View>
                      )}
                      {slot.status === "pending" && !isActive && (
                        <View style={s.slotPendingHint}><Text style={s.slotPendingText}>Kayit girmek icin dokunun</Text><ChevronRight size={16} color="#9CA3AF" /></View>
                      )}
                    </TouchableOpacity>

                    {isActive && (
                      <View style={s.formContainer}>
                        <View style={s.formPlanInfo}><Text style={s.formPlanLabel}>Plandaki Bilgiler</Text><View style={{ flexDirection: "row", flexWrap: "wrap" }}><Text style={s.formInfoText}>Yem: <Text style={{ fontWeight: "500" }}>{slot.feedType}</Text></Text><Text style={[s.formInfoText, { marginLeft: 16 }]}>Miktar: <Text style={{ fontWeight: "500" }}>{slot.amount} kg</Text></Text></View></View>
                        <Text style={s.formLabel}>Verilen Miktar (kg)</Text>
                        <TextInput value={formGivenAmount} onChangeText={setFormGivenAmount} keyboardType="decimal-pad" placeholder="0.0" style={s.formAmountInput} />
                        <Text style={s.formLabel}>Tuketim</Text>
                        <View style={s.formOptionsRow}>
                          {CONSUMPTION_OPTIONS.map((option) => (
                            <TouchableOpacity key={option.value} onPress={() => setFormConsumed(option.value)} style={[s.formOption, formConsumed === option.value ? s.formOptionSelected : s.formOptionDefault]}>
                              <Text style={[s.formOptionText, { color: formConsumed === option.value ? "#1D4ED8" : "#4B5563" }]}>{option.label}</Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                        <Text style={s.formLabel}>Not (Opsiyonel)</Text>
                        <TextInput value={formNote} onChangeText={setFormNote} placeholder="Ek bilgi..." multiline numberOfLines={3} style={s.formNoteInput} textAlignVertical="top" />
                        <View style={s.formActions}>
                          <TouchableOpacity onPress={() => setActiveSlotId(null)} style={s.formCancelBtn}><Text style={s.formCancelText}>Iptal</Text></TouchableOpacity>
                          <TouchableOpacity onPress={handleSave} disabled={!formConsumed} style={[s.formSaveBtn, { backgroundColor: formConsumed ? "#16A34A" : "#D1D5DB" }]}><Text style={s.formSaveText}>Kaydet</Text></TouchableOpacity>
                        </View>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* All Horses Status */}
        <Text style={s.sectionLabel}>Tum Atlarin Durumu</Text>
        <View style={s.allHorses}>
          {horses.map((horse, index) => {
            const done = horse.slots.filter((sl) => sl.status === "completed").length;
            const total = horse.slots.length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const allDone = done === total && total > 0;
            return (
              <TouchableOpacity key={horse.horseId} onPress={() => { setSelectedHorseId(horse.horseId); setActiveSlotId(null); }}
                style={[s.allHorseRow, horse.horseId === selectedHorseId ? s.allHorseSelected : s.allHorseDefault]}>
                <View style={[s.allHorseAvatar, { backgroundColor: AVATAR_COLOR_HEX[index % AVATAR_COLOR_HEX.length] }]}><Text style={s.allHorseAvatarText}>{getInitials(horse.horseName)}</Text></View>
                <View style={{ flex: 1 }}>
                  <View style={s.allHorseNameRow}><Text style={s.allHorseName}>{horse.horseName}</Text><Text style={s.allHorseCount}>{done}/{total}</Text></View>
                  <View style={s.allHorseProgressTrack}><View style={[s.allHorseProgressFill, { width: `${pct}%`, backgroundColor: allDone ? "#22C55E" : "#F59E0B" }]} /></View>
                </View>
                {allDone && <CheckCircle2 size={20} color="#16A34A" style={{ marginLeft: 8 }} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  containerWhite: { flex: 1, backgroundColor: "#FFFFFF" },
  summaryCard: { backgroundColor: "#FFFFFF", marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#F3F4F6" },
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  summaryLabel: { fontSize: 14, fontWeight: "500", color: "#374151" },
  summaryValue: { fontSize: 14, color: "#6B7280" },
  progressTrack: { height: 12, backgroundColor: "#E5E7EB", borderRadius: 9999, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 9999, backgroundColor: "#22C55E" },
  progressText: { fontSize: 12, color: "#9CA3AF", marginTop: 4, textAlign: "right" },
  sectionLabel: { fontSize: 12, fontWeight: "600", color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.5, paddingHorizontal: 16, marginTop: 16, marginBottom: 8 },
  horseCard: { alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 2, borderColor: "transparent", backgroundColor: "#FFFFFF", minWidth: 100 },
  horseCardSelected: { borderColor: "#2563EB", backgroundColor: "#EFF6FF" },
  horseAvatar: { width: 56, height: 56, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  horseAvatarText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 18 },
  horseCardName: { fontSize: 14, fontWeight: "500", color: "#1F2937", textAlign: "center" },
  horseCardSub: { fontSize: 12, color: "#6B7280" },
  planContainer: { marginHorizontal: 16, marginBottom: 16 },
  planCard: { backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#F3F4F6", overflow: "hidden" },
  planHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  planHeaderAvatar: { width: 32, height: 32, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginRight: 8 },
  planHeaderAvatarText: { color: "#FFFFFF", fontSize: 12, fontWeight: "bold" },
  planHeaderTitle: { fontSize: 16, fontWeight: "bold", color: "#111827" },
  planHeaderCount: { backgroundColor: "#F3F4F6", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9999 },
  planHeaderCountText: { fontSize: 12, fontWeight: "600", color: "#4B5563" },
  slotRow: { padding: 16, borderBottomWidth: 1, borderBottomColor: "#F9FAFB" },
  slotCompleted: { backgroundColor: "#F0FDF4" },
  slotActive: { backgroundColor: "#EFF6FF" },
  slotPending: { backgroundColor: "#FFFFFF" },
  slotMain: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  slotTime: { fontWeight: "600", fontSize: 16, color: "#111827" },
  slotType: { fontSize: 14, color: "#6B7280" },
  slotAmount: { fontWeight: "bold", fontSize: 18, color: "#111827" },
  slotBrand: { fontSize: 12, color: "#9CA3AF" },
  slotCompletedInfo: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#BBF7D0" },
  slotCompletedRow: { flexDirection: "row", justifyContent: "space-between" },
  slotInfoText: { fontSize: 14, color: "#4B5563" },
  slotNote: { fontSize: 12, color: "#6B7280", marginTop: 4, fontStyle: "italic" },
  slotPendingHint: { marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "center" },
  slotPendingText: { fontSize: 14, color: "#9CA3AF" },
  formContainer: { padding: 16, backgroundColor: "#EFF6FF", borderBottomWidth: 1, borderBottomColor: "#BFDBFE" },
  formPlanInfo: { backgroundColor: "#FFFFFF", borderRadius: 8, padding: 12, marginBottom: 16 },
  formPlanLabel: { fontSize: 12, fontWeight: "600", color: "#6B7280", textTransform: "uppercase", marginBottom: 4 },
  formInfoText: { fontSize: 14, color: "#4B5563" },
  formLabel: { fontSize: 14, fontWeight: "500", color: "#374151", marginBottom: 8 },
  formAmountInput: { backgroundColor: "#FFFFFF", height: 56, borderRadius: 12, textAlign: "center", fontSize: 20, fontWeight: "bold", color: "#111827", borderWidth: 1, borderColor: "#E5E7EB", marginBottom: 16 },
  formOptionsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  formOption: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, borderWidth: 2 },
  formOptionSelected: { borderColor: "#2563EB", backgroundColor: "#DBEAFE" },
  formOptionDefault: { borderColor: "#E5E7EB", backgroundColor: "#FFFFFF" },
  formOptionText: { fontSize: 14, fontWeight: "500" },
  formNoteInput: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#E5E7EB", fontSize: 16, color: "#1F2937", marginBottom: 16 },
  formActions: { flexDirection: "row", gap: 12 },
  formCancelBtn: { flex: 1, height: 56, borderRadius: 12, borderWidth: 1, borderColor: "#D1D5DB", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  formCancelText: { fontSize: 16, fontWeight: "600", color: "#4B5563" },
  formSaveBtn: { flex: 1, height: 56, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  formSaveText: { fontSize: 16, fontWeight: "600", color: "#FFFFFF" },
  allHorses: { marginHorizontal: 16, marginBottom: 24 },
  allHorseRow: { flexDirection: "row", alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 8 },
  allHorseSelected: { borderColor: "#93C5FD", backgroundColor: "#EFF6FF" },
  allHorseDefault: { borderColor: "#F3F4F6", backgroundColor: "#FFFFFF" },
  allHorseAvatar: { width: 40, height: 40, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginRight: 12 },
  allHorseAvatarText: { color: "#FFFFFF", fontSize: 12, fontWeight: "bold" },
  allHorseNameRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  allHorseName: { fontSize: 14, fontWeight: "500", color: "#1F2937" },
  allHorseCount: { fontSize: 12, color: "#6B7280" },
  allHorseProgressTrack: { height: 8, backgroundColor: "#E5E7EB", borderRadius: 9999, overflow: "hidden" },
  allHorseProgressFill: { height: "100%", borderRadius: 9999 },
});
