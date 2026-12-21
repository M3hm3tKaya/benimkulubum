import React, { useState, useMemo, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, Switch, Alert, ActivityIndicator, Modal, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ClipboardList, Clock, User, Trophy, X, Save, ChevronUp, CheckCircle } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useAppointments, useTrainerNotes, useClubMutation } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap } from "@/lib/hooks/use-entity-maps";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";

const PRIMARY = "#1B4F72";
function getPerformanceColor(v: number): string { if (v <= 2) return "#DC2626"; if (v <= 4) return "#EA580C"; if (v <= 6) return "#CA8A04"; if (v <= 8) return "#16A34A"; return "#2563EB"; }
function getPerformanceBg(v: number): string { if (v <= 2) return "#FEE2E2"; if (v <= 4) return "#FFEDD5"; if (v <= 6) return "#FEF9C3"; if (v <= 8) return "#DCFCE7"; return "#DBEAFE"; }
function getPerformanceLabel(v: number): string { if (v <= 2) return "Zayif"; if (v <= 4) return "Gelismeli"; if (v <= 6) return "Orta"; if (v <= 8) return "Iyi"; if (v === 9) return "Cok Iyi"; return "Mukemmel"; }
function formatDateStr(date: Date): string { return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`; }

interface PendingEval { id: string; riderName: string; horseName: string; date: string; startTime: string; endTime: string; riderId: string; horseId: string; }

export default function EvaluateScreen() {
  const { user, userData } = useAuth();
  const { data: rawAppointments, loading: aptLoading } = useAppointments();
  const { data: rawNotes, loading: notesLoading } = useTrainerNotes();
  const { addItem: addTrainerNote } = useClubMutation("trainerNotes");
  const horseMap = useHorseMap(); const userMap = useUserMap();
  const [selectedApt, setSelectedApt] = useState<PendingEval | null>(null);
  const [performance, setPerformance] = useState(0);
  const [notes, setNotes] = useState("");
  const [levelUpRecommend, setLevelUpRecommend] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dataLoading = aptLoading || notesLoading;

  const trainerIds = useMemo(() => { const ids = new Set<string>(); if (user?.uid) ids.add(user.uid); if ((userData as any)?.id) ids.add((userData as any).id); return ids; }, [user?.uid, userData]);
  const evaluatedIds = useMemo(() => { const set = new Set<string>(); for (const note of rawNotes) { const aptId = note.appointmentId as string; if (aptId) set.add(aptId); } return set; }, [rawNotes]);

  const pendingEvals: PendingEval[] = useMemo(() => {
    if (trainerIds.size === 0) return [];
    return rawAppointments.filter((apt) => { if (!trainerIds.has(apt.trainerId as string)) return false; const status = ((apt.status as string) || "").toUpperCase(); return status === "COMPLETED" && !evaluatedIds.has(apt.id as string); }).map((apt) => {
      const aptDate = toDate(apt.date) || toDate(apt.startTime);
      const startTime = typeof apt.startTime === "string" ? apt.startTime.slice(0, 5) : (() => { const d = toDate(apt.startTime); return d ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : ""; })();
      const endTime = typeof apt.endTime === "string" ? apt.endTime.slice(0, 5) : (() => { const d = toDate(apt.endTime); return d ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : ""; })();
      return { id: apt.id as string, riderName: userMap[apt.riderId as string] || "Bilinmeyen Binici", horseName: horseMap[apt.horseId as string] || "Bilinmeyen At", date: aptDate ? formatDateStr(aptDate) : "", startTime, endTime, riderId: (apt.riderId as string) || "", horseId: (apt.horseId as string) || "" };
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [rawAppointments, trainerIds, evaluatedIds, userMap, horseMap]);

  const openEvalForm = useCallback((item: PendingEval) => { setSelectedApt(item); setPerformance(0); setNotes(""); setLevelUpRecommend(false); }, []);
  const closeEvalForm = useCallback(() => { setSelectedApt(null); setPerformance(0); setNotes(""); setLevelUpRecommend(false); }, []);

  const handleSubmit = useCallback(async () => {
    if (!selectedApt) return;
    if (performance === 0) { Alert.alert("Uyari", "Performans puani secmelisiniz."); return; }
    if (notes.trim().length < 10) { Alert.alert("Uyari", "Notlar en az 10 karakter olmalidir."); return; }
    setSubmitting(true);
    try { await addTrainerNote({ trainerId: user?.uid || "", riderId: selectedApt.riderId, horseId: selectedApt.horseId, appointmentId: selectedApt.id, date: new Date(), performance, notes: notes.trim(), levelUpRecommend }); Alert.alert("Basarili", "Degerlendirme kaydedildi."); closeEvalForm(); } catch (err: any) { Alert.alert("Hata", err.message || "Degerlendirme kaydedilemedi."); } finally { setSubmitting(false); }
  }, [selectedApt, performance, notes, levelUpRecommend, addTrainerNote, user?.uid, closeEvalForm]);

  if (dataLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <View style={st.headerBar}><View style={{ flexDirection: "row", alignItems: "center" }}><ClipboardList size={20} color={PRIMARY} /><Text style={st.headerTitle}>Degerlendirme Bekleyenler</Text><View style={st.countBadge}><Text style={st.countText}>{pendingEvals.length}</Text></View></View></View>

      <ScrollView style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }}>
        {pendingEvals.length === 0 ? <EmptyState icon={CheckCircle} title="Tum dersler degerlendirildi" subtitle="Degerlendirme bekleyen ders bulunmuyor." /> :
          pendingEvals.map((item) => (
            <TouchableOpacity key={item.id} onPress={() => openEvalForm(item)} style={st.evalCard} activeOpacity={0.7}>
              <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}><User size={15} color="#6B7280" /><Text style={st.riderName}>{item.riderName}</Text></View>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}><Trophy size={13} color="#9CA3AF" /><Text style={st.metaText}>{item.horseName}</Text></View>
                <View style={{ flexDirection: "row", alignItems: "center" }}><Clock size={13} color="#9CA3AF" /><Text style={st.metaText}>{item.date} - {item.startTime} / {item.endTime}</Text></View>
                <View style={st.ctaBox}><ClipboardList size={14} color="#D97706" /><Text style={st.ctaText}>Degerlendirme Yap</Text></View>
              </View>
            </TouchableOpacity>
          ))}
        <View style={{ height: 24 }} />
      </ScrollView>

      <Modal visible={!!selectedApt} animationType="slide" presentationStyle="pageSheet" onRequestClose={closeEvalForm}>
        <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
          <View style={st.modalHeader}><Text style={st.modalTitle}>Ders Degerlendirmesi</Text><TouchableOpacity onPress={closeEvalForm} style={{ padding: 4 }}><X size={24} color="#6B7280" /></TouchableOpacity></View>
          <ScrollView style={{ flex: 1, paddingHorizontal: 16, paddingTop: 16 }}>
            {selectedApt && (<View style={st.lessonInfo}><View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}><User size={16} color={PRIMARY} /><Text style={[st.lessonInfoText, { color: PRIMARY }]}>{selectedApt.riderName}</Text></View><View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}><Trophy size={13} color="#6B7280" /><Text style={st.lessonInfoMeta}>At: {selectedApt.horseName}</Text></View><View style={{ flexDirection: "row", alignItems: "center" }}><Clock size={13} color="#6B7280" /><Text style={st.lessonInfoMeta}>{selectedApt.date} - {selectedApt.startTime} / {selectedApt.endTime}</Text></View></View>)}

            <View style={{ marginBottom: 20 }}>
              <Text style={st.fieldLabel}>Performans Puani *</Text>
              <View style={st.scoresRow}>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((score) => { const isSel = performance === score; const color = getPerformanceColor(score); return (
                  <TouchableOpacity key={score} onPress={() => setPerformance(score)} style={[st.scoreCircle, { backgroundColor: isSel ? color : "#F3F4F6", borderColor: isSel ? color : "#D1D5DB" }]}><Text style={[st.scoreCircleText, { color: isSel ? "#FFFFFF" : "#6B7280" }]}>{score}</Text></TouchableOpacity>
                ); })}
              </View>
              {performance > 0 && (<View style={{ alignItems: "center", marginTop: 12 }}><Text style={{ fontSize: 20, fontWeight: "bold", color: getPerformanceColor(performance) }}>{performance}/10</Text><Text style={{ fontSize: 14, fontWeight: "500", color: getPerformanceColor(performance) }}>{getPerformanceLabel(performance)}</Text></View>)}
            </View>

            <View style={{ marginBottom: 20 }}><Text style={st.fieldLabel}>Degerlendirme Notlari *</Text><TextInput value={notes} onChangeText={setNotes} placeholder="Ders hakkinda detayli notlarinizi yaziniz..." multiline numberOfLines={5} textAlignVertical="top" style={st.noteInput} placeholderTextColor="#9CA3AF" /><Text style={{ fontSize: 12, color: "#9CA3AF", marginTop: 4 }}>En az 10 karakter ({notes.length}/10+)</Text></View>

            <View style={{ marginBottom: 24 }}><View style={st.levelUpRow}><View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}><ChevronUp size={18} color={PRIMARY} /><View style={{ marginLeft: 8, flex: 1 }}><Text style={st.levelUpTitle}>Seviye Yukseltme Onerisi</Text><Text style={st.levelUpSub}>Bu biniciyi bir ust seviyeye oneriyorum</Text></View></View><Switch value={levelUpRecommend} onValueChange={setLevelUpRecommend} trackColor={{ false: "#D1D5DB", true: PRIMARY }} thumbColor="#FFFFFF" /></View></View>

            <TouchableOpacity onPress={handleSubmit} disabled={submitting} style={[st.submitBtn, { backgroundColor: submitting ? "#9CA3AF" : PRIMARY }]}>
              {submitting ? <ActivityIndicator size="small" color="#FFFFFF" /> : <><Save size={18} color="#FFFFFF" /><Text style={st.submitBtnText}>Kaydet</Text></>}
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  headerBar: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  headerTitle: { fontSize: 16, fontWeight: "bold", color: "#1F2937", marginLeft: 8 },
  countBadge: { marginLeft: 8, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999, backgroundColor: "#FFEDD5" },
  countText: { fontSize: 12, fontWeight: "bold", color: "#B45309" },
  evalCard: { backgroundColor: "#FFFFFF", borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E5E7EB", overflow: "hidden" },
  riderName: { fontSize: 14, fontWeight: "600", color: "#1F2937", marginLeft: 8 },
  metaText: { fontSize: 12, color: "#6B7280", marginLeft: 6 },
  ctaBox: { marginTop: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: "#FDE68A", backgroundColor: "#FFF7ED" },
  ctaText: { fontSize: 12, fontWeight: "600", color: "#B45309", marginLeft: 6 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  modalTitle: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  lessonInfo: { backgroundColor: "#F9FAFB", borderRadius: 12, padding: 16, marginBottom: 20, borderWidth: 1, borderColor: "#E5E7EB" },
  lessonInfoText: { fontSize: 14, fontWeight: "600", marginLeft: 8 },
  lessonInfoMeta: { fontSize: 12, color: "#4B5563", marginLeft: 6 },
  fieldLabel: { fontSize: 14, fontWeight: "600", color: "#1F2937", marginBottom: 12 },
  scoresRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8 },
  scoreCircle: { width: 42, height: 42, borderRadius: 9999, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  scoreCircleText: { fontSize: 14, fontWeight: "bold" },
  noteInput: { borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, color: "#1F2937", backgroundColor: "#FFFFFF", minHeight: 120 },
  levelUpRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#F9FAFB", borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: "#E5E7EB" },
  levelUpTitle: { fontSize: 14, fontWeight: "600", color: "#1F2937" },
  levelUpSub: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 12, marginBottom: 32 },
  submitBtnText: { color: "#FFFFFF", fontWeight: "bold", fontSize: 16, marginLeft: 8 },
});
