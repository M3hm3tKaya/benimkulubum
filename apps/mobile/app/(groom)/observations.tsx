import React, { useState, useMemo, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Switch, Alert, Image, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CheckCircle2, AlertTriangle, AlertOctagon, Camera, X, Eye, Send } from "lucide-react-native";
import { useHorses, useObservations, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import type { ObservationAppetite, ObservationDroppings, ObservationBehavior, ObservationFlag } from "@benimkulubum/shared";

const APPETITE_OPTIONS: { value: ObservationAppetite; label: string; color: string; bgColor: string }[] = [
  { value: "good", label: "Iyi", color: "#16A34A", bgColor: "#F0FDF4" },
  { value: "reduced", label: "Azalmis", color: "#CA8A04", bgColor: "#FEFCE8" },
  { value: "none", label: "Yemiyor", color: "#DC2626", bgColor: "#FEF2F2" },
];
const DROPPINGS_OPTIONS: { value: ObservationDroppings; label: string; color: string; bgColor: string }[] = [
  { value: "normal", label: "Normal", color: "#16A34A", bgColor: "#F0FDF4" },
  { value: "soft", label: "Yumusak", color: "#CA8A04", bgColor: "#FEFCE8" },
  { value: "hard", label: "Sert", color: "#EA580C", bgColor: "#FFF7ED" },
  { value: "diarrhea", label: "Ishal", color: "#DC2626", bgColor: "#FEF2F2" },
];
const BEHAVIOR_OPTIONS: { value: ObservationBehavior; label: string; color: string; bgColor: string }[] = [
  { value: "calm", label: "Sakin", color: "#16A34A", bgColor: "#F0FDF4" },
  { value: "restless", label: "Huzursuz", color: "#CA8A04", bgColor: "#FEFCE8" },
  { value: "lethargic", label: "Hareketsiz", color: "#EA580C", bgColor: "#FFF7ED" },
  { value: "aggressive", label: "Saldirgan", color: "#DC2626", bgColor: "#FEF2F2" },
];
const FLAG_OPTIONS: { value: ObservationFlag; label: string; color: string; bgColor: string; icon: React.ElementType }[] = [
  { value: "NORMAL", label: "Normal", color: "#16A34A", bgColor: "#F0FDF4", icon: CheckCircle2 },
  { value: "ATTENTION", label: "Dikkat", color: "#CA8A04", bgColor: "#FEFCE8", icon: AlertTriangle },
  { value: "URGENT", label: "Acil", color: "#DC2626", bgColor: "#FEF2F2", icon: AlertOctagon },
];
const AVATAR_COLOR_HEX = ["#F59E0B","#3B82F6","#6B7280","#10B981","#F43F5E","#6366F1","#14B8A6","#F97316"];

function getInitials(name: string): string { return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2); }
function isSameDay(a: Date, b: Date): boolean { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

export default function ObservationsScreen() {
  const { user, userData } = useAuth();
  const { data: rawHorses, loading: horsesLoading } = useHorses();
  const { data: rawObservations, loading: obsLoading } = useObservations();
  const { addItem: addObservation } = useClubMutation("observations");
  const dataLoading = horsesLoading || obsLoading;

  const horseOptions = useMemo(() => {
    const today = new Date();
    return rawHorses.map((h, index) => {
      const horseId = h.id as string;
      const horseName = (h.name as string) || (h.displayName as string) || "Bilinmeyen At";
      const hasObservation = rawObservations.some((obs) => { const obsHorseId = obs.horseId as string; const obsDate = toDate(obs.date) || toDate(obs.createdAt); return obsHorseId === horseId && obsDate && isSameDay(obsDate, today); });
      return { horseId, horseName, colorIndex: index, hasObservation };
    });
  }, [rawHorses, rawObservations]);

  const [selectedHorseId, setSelectedHorseId] = useState<string>("");
  const [appetite, setAppetite] = useState<ObservationAppetite | "">("");
  const [droppings, setDroppings] = useState<ObservationDroppings | "">("");
  const [behavior, setBehavior] = useState<ObservationBehavior | "">("");
  const [lameness, setLameness] = useState(false);
  const [wounds, setWounds] = useState(false);
  const [flag, setFlag] = useState<ObservationFlag>("NORMAL");
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useMemo(() => { if (!selectedHorseId && horseOptions.length > 0) setSelectedHorseId(horseOptions[0].horseId); }, [horseOptions, selectedHorseId]);

  const selectedHorseOption = useMemo(() => horseOptions.find((h) => h.horseId === selectedHorseId), [horseOptions, selectedHorseId]);

  const resetForm = useCallback(() => { setAppetite(""); setDroppings(""); setBehavior(""); setLameness(false); setWounds(false); setFlag("NORMAL"); setNotes(""); setPhotos([]); }, []);
  const handleSelectHorse = useCallback((horseId: string) => { setSelectedHorseId(horseId); resetForm(); }, [resetForm]);

  const handlePickPhoto = useCallback(async () => {
    try { const ImagePicker = await import("expo-image-picker"); const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: "images" as any, allowsMultipleSelection: false, quality: 0.7 }); if (!result.canceled && result.assets.length > 0) setPhotos((prev) => [...prev, result.assets[0].uri]); } catch { Alert.alert("Bilgi", "Fotograf secimi bu ortamda kullanilamiyor."); }
  }, []);
  const handleRemovePhoto = useCallback((index: number) => { setPhotos((prev) => prev.filter((_, i) => i !== index)); }, []);

  const handleSubmit = useCallback(async () => {
    if (!selectedHorseId || !appetite || !droppings || !behavior) { Alert.alert("Eksik Bilgi", "Lutfen tum alanlari doldurun."); return; }
    setSubmitting(true);
    try { await addObservation({ horseId: selectedHorseId, date: new Date(), appetite, droppings, behavior, lameness, wounds, flag, notes: notes || undefined, photoUrls: photos.length > 0 ? photos : undefined, observedBy: userData?.uid || user?.uid }); Alert.alert("Basarili", "Gozlem kaydedildi.", [{ text: "Tamam", onPress: () => resetForm() }]); } catch (err) { console.error("Gozlem kaydi yapilamadi:", err); Alert.alert("Hata", "Gozlem kaydedilemedi."); } finally { setSubmitting(false); }
  }, [selectedHorseId, appetite, droppings, behavior, lameness, wounds, flag, notes, photos, addObservation, userData, user, resetForm]);

  const isFormValid = appetite && droppings && behavior;

  if (dataLoading) return <LoadingScreen />;
  if (horseOptions.length === 0) return (<SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["bottom"]}><EmptyState icon={Eye} title="Henuz at kaydi bulunmuyor" subtitle="Gozlem icin once at ekleyin." /></SafeAreaView>);

  const observedCount = horseOptions.filter((h) => h.hasObservation).length;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={st.summaryCard}>
          <View style={st.summaryRow}><Text style={st.summaryLabel}>Bugunun Gozlemleri</Text><Text style={st.summaryValue}>{observedCount} / {horseOptions.length} at</Text></View>
          <View style={st.progressTrack}><View style={[st.progressFill, { width: `${horseOptions.length > 0 ? (observedCount / horseOptions.length) * 100 : 0}%` }]} /></View>
        </View>

        <Text style={st.sectionLabel}>At Secimi</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }} style={{ marginBottom: 16 }}>
          {horseOptions.map((horse) => {
            const isSelected = horse.horseId === selectedHorseId;
            return (
              <TouchableOpacity key={horse.horseId} onPress={() => handleSelectHorse(horse.horseId)} style={[st.horseCard, isSelected && st.horseCardSelected]}>
                <View style={{ position: "relative" }}>
                  <View style={[st.horseAvatar, { backgroundColor: AVATAR_COLOR_HEX[horse.colorIndex % AVATAR_COLOR_HEX.length] }]}><Text style={st.horseAvatarText}>{getInitials(horse.horseName)}</Text></View>
                  {horse.hasObservation && (<View style={st.checkBadge}><CheckCircle2 size={18} color="#16A34A" /></View>)}
                </View>
                <Text style={st.horseCardName} numberOfLines={1}>{horse.horseName}</Text>
                {horse.hasObservation ? <Text style={st.recordedText}>Kaydedildi</Text> : <Text style={st.waitingText}>Bekliyor</Text>}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selectedHorseOption && (
          <View style={st.formContainer}>
            {selectedHorseOption.hasObservation && (
              <View style={st.alreadyRecordedBox}><CheckCircle2 size={20} color="#16A34A" /><Text style={st.alreadyRecordedText}>Bu at icin bugun gozlem kaydedilmis. Yeni kayit ekleyebilirsiniz.</Text></View>
            )}
            <View style={st.formCard}>
              <Text style={st.formFieldLabel}>Istah</Text>
              <View style={st.optionRow}>
                {APPETITE_OPTIONS.map((opt) => (
                  <TouchableOpacity key={opt.value} onPress={() => setAppetite(opt.value)} style={[st.optionBtn, { borderColor: appetite === opt.value ? opt.color : "#E5E7EB", backgroundColor: appetite === opt.value ? opt.bgColor : "#FFFFFF" }]}>
                    <Text style={[st.optionBtnText, { color: appetite === opt.value ? opt.color : "#6B7280" }]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={st.formFieldLabel}>Diski</Text>
              <View style={st.optionRowWrap}>
                {DROPPINGS_OPTIONS.map((opt) => (
                  <TouchableOpacity key={opt.value} onPress={() => setDroppings(opt.value)} style={[st.optionBtnPadded, { borderColor: droppings === opt.value ? opt.color : "#E5E7EB", backgroundColor: droppings === opt.value ? opt.bgColor : "#FFFFFF" }]}>
                    <Text style={[st.optionBtnText, { color: droppings === opt.value ? opt.color : "#6B7280" }]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={st.formFieldLabel}>Davranis</Text>
              <View style={st.optionRowWrap}>
                {BEHAVIOR_OPTIONS.map((opt) => (
                  <TouchableOpacity key={opt.value} onPress={() => setBehavior(opt.value)} style={[st.optionBtnPadded, { borderColor: behavior === opt.value ? opt.color : "#E5E7EB", backgroundColor: behavior === opt.value ? opt.bgColor : "#FFFFFF" }]}>
                    <Text style={[st.optionBtnText, { color: behavior === opt.value ? opt.color : "#6B7280" }]}>{opt.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={st.toggleRow}><Text style={st.toggleLabel}>Topallama</Text><Switch value={lameness} onValueChange={setLameness} trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }} thumbColor={lameness ? "#DC2626" : "#F3F4F6"} /></View>
              <View style={st.toggleRow}><Text style={st.toggleLabel}>Yara / Lezyon</Text><Switch value={wounds} onValueChange={setWounds} trackColor={{ false: "#D1D5DB", true: "#FCA5A5" }} thumbColor={wounds ? "#DC2626" : "#F3F4F6"} /></View>

              <Text style={[st.formFieldLabel, { marginTop: 16 }]}>Bayrak</Text>
              <View style={st.optionRow}>
                {FLAG_OPTIONS.map((opt) => { const IconComp = opt.icon; return (
                  <TouchableOpacity key={opt.value} onPress={() => setFlag(opt.value)} style={[st.flagBtn, { borderColor: flag === opt.value ? opt.color : "#E5E7EB", backgroundColor: flag === opt.value ? opt.bgColor : "#FFFFFF" }]}>
                    <IconComp size={16} color={flag === opt.value ? opt.color : "#9CA3AF"} /><Text style={[st.optionBtnText, { color: flag === opt.value ? opt.color : "#6B7280", marginLeft: 4 }]}>{opt.label}</Text>
                  </TouchableOpacity>
                ); })}
              </View>

              <Text style={st.formFieldLabel}>Notlar</Text>
              <TextInput value={notes} onChangeText={setNotes} placeholder="Ek gozlemler..." multiline numberOfLines={4} style={st.noteInput} textAlignVertical="top" />

              <Text style={st.formFieldLabel}>Fotograflar</Text>
              <View style={st.photosRow}>
                {photos.map((uri, index) => (
                  <View key={`photo-${index}`} style={st.photoThumb}><Image source={{ uri }} style={{ width: "100%", height: "100%" }} resizeMode="cover" /><TouchableOpacity onPress={() => handleRemovePhoto(index)} style={st.photoRemoveBtn}><X size={14} color="#FFFFFF" /></TouchableOpacity></View>
                ))}
                <TouchableOpacity onPress={handlePickPhoto} style={st.addPhotoBtn}><Camera size={24} color="#9CA3AF" /><Text style={st.addPhotoText}>Ekle</Text></TouchableOpacity>
              </View>

              <TouchableOpacity onPress={handleSubmit} disabled={!isFormValid || submitting} style={[st.submitBtn, { backgroundColor: isFormValid && !submitting ? "#1B4F72" : "#D1D5DB" }]}>
                <Send size={20} color="#FFFFFF" /><Text style={st.submitBtnText}>{submitting ? "Kaydediliyor..." : "Gozlemi Kaydet"}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  summaryCard: { backgroundColor: "#FFFFFF", marginHorizontal: 16, marginTop: 12, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: "#F3F4F6" },
  summaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summaryLabel: { fontSize: 14, fontWeight: "500", color: "#374151" },
  summaryValue: { fontSize: 14, color: "#6B7280" },
  progressTrack: { height: 10, backgroundColor: "#E5E7EB", borderRadius: 9999, overflow: "hidden", marginTop: 8 },
  progressFill: { height: "100%", borderRadius: 9999, backgroundColor: "#22C55E" },
  sectionLabel: { fontSize: 12, fontWeight: "600", color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.5, paddingHorizontal: 16, marginTop: 16, marginBottom: 8 },
  horseCard: { alignItems: "center", padding: 12, borderRadius: 12, borderWidth: 2, borderColor: "transparent", backgroundColor: "#FFFFFF", minWidth: 100 },
  horseCardSelected: { borderColor: "#2563EB", backgroundColor: "#EFF6FF" },
  horseAvatar: { width: 56, height: 56, borderRadius: 9999, alignItems: "center", justifyContent: "center" },
  horseAvatarText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 18 },
  checkBadge: { position: "absolute", top: -4, right: -4, backgroundColor: "#FFFFFF", borderRadius: 9999, padding: 2 },
  horseCardName: { fontSize: 14, fontWeight: "500", color: "#1F2937", marginTop: 8, textAlign: "center" },
  recordedText: { fontSize: 12, color: "#16A34A", fontWeight: "500" },
  waitingText: { fontSize: 12, color: "#9CA3AF" },
  formContainer: { marginHorizontal: 16, marginBottom: 24 },
  alreadyRecordedBox: { backgroundColor: "#F0FDF4", borderWidth: 1, borderColor: "#BBF7D0", borderRadius: 12, padding: 16, marginBottom: 16, flexDirection: "row", alignItems: "center" },
  alreadyRecordedText: { fontSize: 14, color: "#15803D", marginLeft: 8, flex: 1 },
  formCard: { backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#F3F4F6", padding: 16 },
  formFieldLabel: { fontSize: 14, fontWeight: "600", color: "#374151", marginBottom: 8 },
  optionRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  optionRowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  optionBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 2, alignItems: "center" },
  optionBtnPadded: { paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, borderWidth: 2 },
  optionBtnText: { fontSize: 14, fontWeight: "500" },
  flagBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 2, alignItems: "center", flexDirection: "row", justifyContent: "center" },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, borderTopWidth: 1, borderTopColor: "#F3F4F6" },
  toggleLabel: { fontSize: 14, fontWeight: "500", color: "#374151" },
  noteInput: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#E5E7EB", fontSize: 16, color: "#1F2937", marginBottom: 16 },
  photosRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 16 },
  photoThumb: { width: 80, height: 80, borderRadius: 12, overflow: "hidden", position: "relative" },
  photoRemoveBtn: { position: "absolute", top: 4, right: 4, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 9999, padding: 2 },
  addPhotoBtn: { width: 80, height: 80, borderRadius: 12, borderWidth: 2, borderStyle: "dashed", borderColor: "#D1D5DB", alignItems: "center", justifyContent: "center", backgroundColor: "#F9FAFB" },
  addPhotoText: { fontSize: 12, color: "#9CA3AF", marginTop: 4 },
  submitBtn: { height: 56, borderRadius: 12, alignItems: "center", justifyContent: "center", flexDirection: "row" },
  submitBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "bold", marginLeft: 8 },
});
