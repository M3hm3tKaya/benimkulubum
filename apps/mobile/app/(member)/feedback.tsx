import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Modal, TextInput, Switch, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, RefreshControl, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MessageSquare, Plus, Clock, MessageCircle, X, Send } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useFeedbacks, useClubMutation } from "@/lib/hooks/use-club-data";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import { FEEDBACK_TYPE_LABELS, FEEDBACK_STATUS_LABELS } from "@benimkulubum/shared";
import type { FeedbackType, FeedbackStatus } from "@benimkulubum/shared";

const PRIMARY = "#1B4F72";
const TYPE_BADGE_HEX: Record<FeedbackType, { bg: string; text: string }> = { suggestion: { bg: "#DBEAFE", text: "#1E40AF" }, complaint: { bg: "#FEE2E2", text: "#991B1B" }, request: { bg: "#FEF3C7", text: "#92400E" } };
const STATUS_BADGE_HEX: Record<FeedbackStatus, { bg: string; text: string }> = { OPEN: { bg: "#DCFCE7", text: "#166534" }, IN_PROGRESS: { bg: "#FEF9C3", text: "#854D0E" }, RESOLVED: { bg: "#DBEAFE", text: "#1E40AF" }, CLOSED: { bg: "#F3F4F6", text: "#1F2937" } };
const FEEDBACK_TYPES: FeedbackType[] = ["suggestion", "complaint", "request"];
function formatDate(date: Date): string { const d = String(date.getDate()).padStart(2, "0"); const m = String(date.getMonth() + 1).padStart(2, "0"); return `${d}.${m}.${date.getFullYear()}`; }

export default function FeedbackScreen() {
  const { user, userData } = useAuth();
  const { data: rawFeedbacks, loading } = useFeedbacks();
  const { addItem: addFeedback } = useClubMutation("feedbacks");
  const [modalOpen, setModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [formType, setFormType] = useState<FeedbackType>("suggestion");
  const [formSubject, setFormSubject] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formAnonymous, setFormAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const myFeedbacks = useMemo(() => {
    if (!user) return [];
    return rawFeedbacks.filter((f) => (f.userId as string) === user.uid).map((f) => ({ id: f.id as string, type: ((f.type as string) || "suggestion") as FeedbackType, subject: (f.subject as string) || "", content: (f.content as string) || "", status: ((f.status as string) || "OPEN") as FeedbackStatus, isAnonymous: (f.isAnonymous as boolean) || false, adminResponse: (f.adminResponse as string) || "", respondedAt: f.respondedAt ? toDate(f.respondedAt) : null, createdAt: toDate(f.createdAt) || new Date(0) })).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }, [rawFeedbacks, user]);

  const resetForm = () => { setFormType("suggestion"); setFormSubject(""); setFormContent(""); setFormAnonymous(false); };
  const handleSubmit = async () => {
    if (!formSubject.trim()) { Alert.alert("Hata", "Lutfen bir konu girin."); return; }
    if (!formContent.trim()) { Alert.alert("Hata", "Lutfen bildirim icerigi girin."); return; }
    setSubmitting(true);
    try { await addFeedback({ userId: user?.uid || "", type: formType, subject: formSubject.trim(), content: formContent.trim(), isAnonymous: formAnonymous, status: "OPEN", priority: "NORMAL", clubId: userData?.clubId || "" }); Alert.alert("Basarili", "Geri bildiriminiz basariyla gonderildi."); setModalOpen(false); resetForm(); } catch { Alert.alert("Hata", "Bildirim gonderilemedi."); } finally { setSubmitting(false); }
  };
  const onRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1000); };
  if (loading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={st.section}>
          <View style={st.headerRow}>
            <View style={{ flexDirection: "row", alignItems: "center" }}><MessageSquare size={20} color={PRIMARY} /><Text style={st.headerTitle}>Geri Bildirim</Text></View>
            <TouchableOpacity style={st.newBtn} onPress={() => setModalOpen(true)}><Plus size={16} color="#fff" /><Text style={st.newBtnText}>Yeni Bildirim</Text></TouchableOpacity>
          </View>

          {myFeedbacks.length === 0 ? <EmptyState icon={MessageSquare} title="Henuz geri bildirim gondermediniz" subtitle="Oneri, sikayet ve taleplerinizi yukardaki butonla iletebilirsiniz." /> :
            myFeedbacks.map((fb) => {
              const typeColors = TYPE_BADGE_HEX[fb.type] || TYPE_BADGE_HEX.suggestion;
              const statusColors = STATUS_BADGE_HEX[fb.status] || STATUS_BADGE_HEX.OPEN;
              return (
                <View key={fb.id} style={st.fbCard}>
                  <View style={{ padding: 16 }}>
                    <View style={st.fbTopRow}>
                      <View style={{ flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                        <View style={[st.badge, { backgroundColor: typeColors.bg }]}><Text style={[st.badgeText, { color: typeColors.text }]}>{FEEDBACK_TYPE_LABELS[fb.type]}</Text></View>
                        <Text style={st.fbSubject} numberOfLines={1}>{fb.subject}</Text>
                      </View>
                      <View style={[st.badge, { backgroundColor: statusColors.bg, marginLeft: 8 }]}><Text style={[st.badgeText, { color: statusColors.text }]}>{FEEDBACK_STATUS_LABELS[fb.status]}</Text></View>
                    </View>
                    <Text style={st.fbContent} numberOfLines={3}>{fb.content}</Text>
                    <View style={st.fbDateRow}><Clock size={12} color="#9CA3AF" /><Text style={st.fbDate}>{fb.createdAt ? formatDate(fb.createdAt) : "-"}</Text>{fb.isAnonymous && <Text style={st.fbDate}> (Anonim)</Text>}</View>
                  </View>
                  {fb.adminResponse ? (
                    <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
                      <View style={st.adminReply}>
                        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}><MessageCircle size={14} color={PRIMARY} /><Text style={st.adminReplyLabel}>Yonetici Yaniti</Text>{fb.respondedAt && <Text style={st.adminReplyDate}>{formatDate(fb.respondedAt)}</Text>}</View>
                        <Text style={st.adminReplyText}>{fb.adminResponse}</Text>
                      </View>
                    </View>
                  ) : null}
                </View>
              );
            })}
        </View>
      </ScrollView>

      <Modal visible={modalOpen} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { setModalOpen(false); resetForm(); }}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <SafeAreaView style={{ flex: 1, backgroundColor: "#FFFFFF" }} edges={["top", "bottom"]}>
            <View style={st.modalHeader}>
              <TouchableOpacity onPress={() => { setModalOpen(false); resetForm(); }} style={{ padding: 4 }}><X size={22} color="#6B7280" /></TouchableOpacity>
              <Text style={st.modalTitle}>Yeni Bildirim</Text>
              <View style={{ width: 30 }} />
            </View>
            <ScrollView style={{ flex: 1, paddingHorizontal: 16 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
              <Text style={st.modalLabel}>Bildirim Turu</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {FEEDBACK_TYPES.map((t) => {
                  const isSelected = formType === t;
                  return (<TouchableOpacity key={t} style={[st.typeBtn, isSelected ? st.typeBtnActive : st.typeBtnInactive]} onPress={() => setFormType(t)}><Text style={[st.typeBtnText, { color: isSelected ? "#FFFFFF" : "#374151" }]}>{FEEDBACK_TYPE_LABELS[t]}</Text></TouchableOpacity>);
                })}
              </View>
              <Text style={[st.modalLabel, { marginTop: 20 }]}>Konu</Text>
              <TextInput style={st.modalInput} placeholder="Bildirim konusu" placeholderTextColor="#9CA3AF" value={formSubject} onChangeText={setFormSubject} maxLength={100} />
              <Text style={[st.modalLabel, { marginTop: 20 }]}>Icerik</Text>
              <TextInput style={[st.modalInput, { minHeight: 120, textAlignVertical: "top" }]} placeholder="Bildiriminizi detayli olarak yazin..." placeholderTextColor="#9CA3AF" value={formContent} onChangeText={setFormContent} multiline maxLength={1000} />
              <View style={st.anonToggle}><View style={{ flex: 1, marginRight: 12 }}><Text style={st.anonLabel}>Anonim Gonder</Text><Text style={st.anonSub}>Isminiz gizli tutulacaktir.</Text></View><Switch value={formAnonymous} onValueChange={setFormAnonymous} trackColor={{ false: "#D1D5DB", true: "#1B4F72" }} thumbColor="#fff" /></View>
            </ScrollView>
            <View style={st.modalFooter}>
              <TouchableOpacity style={[st.submitBtn, { backgroundColor: submitting ? "#D1D5DB" : PRIMARY }]} onPress={handleSubmit} disabled={submitting}>
                {submitting ? <ActivityIndicator size="small" color="#fff" /> : <><Send size={16} color="#fff" /><Text style={st.submitBtnText}>Gonder</Text></>}
              </TouchableOpacity>
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  section: { paddingHorizontal: 16, paddingTop: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#1F2937", marginLeft: 8 },
  newBtn: { flexDirection: "row", alignItems: "center", backgroundColor: "#1B4F72", borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  newBtnText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF", marginLeft: 6 },
  fbCard: { backgroundColor: "#FFFFFF", borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: "#F3F4F6", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1, overflow: "hidden" },
  fbTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 9999 },
  badgeText: { fontSize: 12, fontWeight: "600" },
  fbSubject: { fontSize: 14, fontWeight: "600", color: "#1F2937", flexShrink: 1 },
  fbContent: { fontSize: 14, color: "#4B5563", lineHeight: 20 },
  fbDateRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  fbDate: { fontSize: 12, color: "#9CA3AF", marginLeft: 4 },
  adminReply: { backgroundColor: "#EFF6FF", borderRadius: 8, padding: 12, borderWidth: 1, borderColor: "#BFDBFE" },
  adminReplyLabel: { fontSize: 12, fontWeight: "600", color: "#1B4F72", marginLeft: 6 },
  adminReplyDate: { fontSize: 10, color: "#9CA3AF", marginLeft: 8 },
  adminReplyText: { fontSize: 14, color: "#374151", lineHeight: 20 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  modalTitle: { fontSize: 16, fontWeight: "bold", color: "#1F2937" },
  modalLabel: { fontSize: 14, fontWeight: "600", color: "#374151", marginTop: 16, marginBottom: 8 },
  typeBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 1, alignItems: "center" },
  typeBtnActive: { backgroundColor: "#1B4F72", borderColor: "#1B4F72" },
  typeBtnInactive: { backgroundColor: "#FFFFFF", borderColor: "#E5E7EB" },
  typeBtnText: { fontSize: 14, fontWeight: "500" },
  modalInput: { backgroundColor: "#F9FAFB", borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, fontSize: 14, color: "#1F2937" },
  anonToggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 20, backgroundColor: "#F9FAFB", borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12 },
  anonLabel: { fontSize: 14, fontWeight: "500", color: "#374151" },
  anonSub: { fontSize: 12, color: "#9CA3AF", marginTop: 2 },
  modalFooter: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#F3F4F6" },
  submitBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 12 },
  submitBtnText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF", marginLeft: 8 },
});
