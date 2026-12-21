import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, RefreshControl, StyleSheet, Modal, TextInput, Switch, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BookOpen, Star, ChevronDown, ChevronUp, User, Calendar, MessageSquare, X } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useTrainerNotes, useTrainerFeedbacks, useClubMutation, useAppointments } from "@/lib/hooks/use-club-data";
import { useHorseMap, useUserMap } from "@/lib/hooks/use-entity-maps";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import { TRAINER_FEEDBACK_CRITERIA_LABELS } from "@benimkulubum/shared";
import type { AppointmentStatus } from "@benimkulubum/shared";

function formatDateFull(date: Date): string { const d = String(date.getDate()).padStart(2, "0"); const m = String(date.getMonth() + 1).padStart(2, "0"); return `${d}.${m}.${date.getFullYear()}`; }
function getScoreColor(score: number): string { if (score >= 8) return "#16A34A"; if (score >= 5) return "#CA8A04"; return "#DC2626"; }
function getScoreBgColor(score: number): string { if (score >= 8) return "#DCFCE7"; if (score >= 5) return "#FEF9C3"; return "#FEE2E2"; }

const FEEDBACK_CRITERIA = [
  { key: "rating", label: TRAINER_FEEDBACK_CRITERIA_LABELS.rating || "Genel Puan" },
  { key: "communication", label: TRAINER_FEEDBACK_CRITERIA_LABELS.communication || "Iletisim" },
  { key: "punctuality", label: TRAINER_FEEDBACK_CRITERIA_LABELS.punctuality || "Dakiklik" },
  { key: "teaching", label: TRAINER_FEEDBACK_CRITERIA_LABELS.teaching || "Ogretme Becerisi" },
];

export default function LessonsScreen() {
  const { user } = useAuth();
  const { data: rawNotes, loading } = useTrainerNotes();
  const { data: rawFeedbacks } = useTrainerFeedbacks();
  const { data: rawAppointments } = useAppointments();
  const { addItem: addFeedback } = useClubMutation("trainerFeedbacks");
  const horseMap = useHorseMap(); const userMap = useUserMap();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  // Feedback modal state
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [feedbackTargetNote, setFeedbackTargetNote] = useState<{ id: string; trainerId: string; appointmentId: string; date: Date | null } | null>(null);
  const [fbRating, setFbRating] = useState(0);
  const [fbCommunication, setFbCommunication] = useState(0);
  const [fbPunctuality, setFbPunctuality] = useState(0);
  const [fbTeaching, setFbTeaching] = useState(0);
  const [fbComment, setFbComment] = useState("");
  const [fbAnonymous, setFbAnonymous] = useState(false);
  const [fbSubmitting, setFbSubmitting] = useState(false);

  // Map: appointmentId -> existing feedback
  const feedbackByAppointment = useMemo(() => {
    if (!user) return {} as Record<string, { rating: number; communication: number; punctuality: number; teaching: number }>;
    const map: Record<string, { rating: number; communication: number; punctuality: number; teaching: number }> = {};
    rawFeedbacks
      .filter((f) => (f.riderId as string) === user.uid)
      .forEach((f) => {
        const apptId = (f.appointmentId as string) || "";
        if (apptId) {
          map[apptId] = {
            rating: (f.rating as number) || 0,
            communication: (f.communication as number) || 0,
            punctuality: (f.punctuality as number) || 0,
            teaching: (f.teaching as number) || 0,
          };
        }
      });
    return map;
  }, [rawFeedbacks, user]);

  // Completed appointments for this user (to match with notes)
  const completedAppointments = useMemo(() => {
    if (!user) return [] as { id: string; trainerId: string; date: Date | null }[];
    return rawAppointments
      .filter((a) => (a.riderId as string) === user.uid && (a.status as AppointmentStatus) === "COMPLETED")
      .map((a) => ({
        id: a.id as string,
        trainerId: (a.trainerId as string) || "",
        date: toDate(a.date),
      }));
  }, [rawAppointments, user]);

  const myNotes = useMemo(() => {
    if (!user) return [];
    return rawNotes.filter((n) => (n.riderId as string) === user.uid).map((n) => ({
      id: n.id as string,
      trainerId: (n.trainerId as string) || "",
      horseId: (n.horseId as string) || "",
      date: toDate(n.date),
      content: (n.content as string) || (n.notes as string) || "",
      performance: (n.performance as number) || 0,
      levelUpRecommend: (n.levelUpRecommend as boolean) || false,
      isPrivate: (n.isPrivate as boolean) || false,
      appointmentId: (n.appointmentId as string) || "",
    })).filter((n) => !n.isPrivate).sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  }, [rawNotes, user]);

  const toggleExpand = (id: string) => setExpandedId(expandedId === id ? null : id);
  const onRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1000); };

  const openFeedbackModal = (note: typeof myNotes[0]) => {
    // Find corresponding completed appointment
    let appointmentId = note.appointmentId;
    let trainerId = note.trainerId;

    if (!appointmentId) {
      // Try to match by date and trainer
      const match = completedAppointments.find((a) => {
        if (a.trainerId !== note.trainerId) return false;
        if (!a.date || !note.date) return false;
        return a.date.toDateString() === note.date.toDateString();
      });
      if (match) {
        appointmentId = match.id;
        trainerId = match.trainerId;
      }
    }

    setFeedbackTargetNote({ id: note.id, trainerId, appointmentId: appointmentId || note.id, date: note.date });
    setFbRating(0);
    setFbCommunication(0);
    setFbPunctuality(0);
    setFbTeaching(0);
    setFbComment("");
    setFbAnonymous(false);
    setFeedbackModalVisible(true);
  };

  const handleFeedbackSubmit = async () => {
    if (fbRating === 0 || fbCommunication === 0 || fbPunctuality === 0 || fbTeaching === 0) {
      Alert.alert("Hata", "Lutfen tum kategorileri puanlayin.");
      return;
    }
    if (!feedbackTargetNote) return;

    setFbSubmitting(true);
    try {
      await addFeedback({
        trainerId: feedbackTargetNote.trainerId,
        riderId: user?.uid || "",
        appointmentId: feedbackTargetNote.appointmentId,
        date: feedbackTargetNote.date || new Date(),
        rating: fbRating,
        communication: fbCommunication,
        punctuality: fbPunctuality,
        teaching: fbTeaching,
        comment: fbComment || "",
        isAnonymous: fbAnonymous,
      });
      Alert.alert("Basarili", "Geri bildiriminiz kaydedildi.");
      setFeedbackModalVisible(false);
    } catch {
      Alert.alert("Hata", "Geri bildirim gonderilemedi.");
    } finally {
      setFbSubmitting(false);
    }
  };

  const renderStarRow = (label: string, value: number, onChange: (v: number) => void) => (
    <View style={st.starRow}>
      <Text style={st.starLabel}>{label}</Text>
      <View style={st.starsContainer}>
        {[1, 2, 3, 4, 5].map((s) => (
          <TouchableOpacity key={s} onPress={() => onChange(s)} style={st.starTouch}>
            <Star
              size={24}
              color="#F59E0B"
              fill={s <= value ? "#F59E0B" : "transparent"}
            />
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderMiniStars = (rating: number) => (
    <View style={st.miniStarsRow}>
      {[1, 2, 3, 4, 5].map((s) => (
        <Star key={s} size={12} color="#F59E0B" fill={s <= rating ? "#F59E0B" : "transparent"} />
      ))}
    </View>
  );

  if (loading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={st.section}>
          <View style={st.headerRow}><BookOpen size={20} color="#1B4F72" /><Text style={st.headerTitle}>Ders Gecmisim</Text><View style={st.countBadge}><Text style={st.countText}>{myNotes.length}</Text></View></View>
          {myNotes.length === 0 ? <EmptyState icon={BookOpen} title="Henuz ders notu yok" subtitle="Antrenorunuz ders sonrasi degerlendirme yaptiginda burada goreceksiniz." /> : myNotes.map((note) => {
            const isExpanded = expandedId === note.id;
            const trainerName = userMap[note.trainerId] || "-"; const horseName = horseMap[note.horseId] || "-";
            const existingFeedback = feedbackByAppointment[note.appointmentId];
            const hasFeedback = !!existingFeedback;
            return (
              <TouchableOpacity key={note.id} style={st.noteCard} onPress={() => toggleExpand(note.id)} activeOpacity={0.7}>
                <View style={{ padding: 16 }}>
                  <View style={st.noteTopRow}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}><Calendar size={14} color="#6B7280" /><Text style={st.noteDate}>{note.date ? formatDateFull(note.date) : "-"}</Text></View>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      {note.performance > 0 && (<View style={[st.scoreBadge, { backgroundColor: getScoreBgColor(note.performance) }]}><Star size={12} color="#CA8A04" /><Text style={[st.scoreText, { color: getScoreColor(note.performance) }]}>{note.performance}/10</Text></View>)}
                      {isExpanded ? <ChevronUp size={18} color="#9CA3AF" /> : <ChevronDown size={18} color="#9CA3AF" />}
                    </View>
                  </View>
                  <View style={st.noteMetaRow}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}><User size={13} color="#6B7280" /><Text style={st.noteMeta}>{trainerName}</Text></View>
                    <View style={{ flexDirection: "row", alignItems: "center" }}><Text style={st.noteMeta}>At: {horseName}</Text></View>
                  </View>
                  {note.levelUpRecommend && (<View style={st.levelUpBadge}><Star size={12} color="#16A34A" /><Text style={st.levelUpText}>Seviye yukseltme onerisi</Text></View>)}

                  {/* Trainer feedback section */}
                  {hasFeedback ? (
                    <View style={st.feedbackDisplay}>
                      <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
                        <MessageSquare size={12} color="#1B4F72" />
                        <Text style={st.feedbackDisplayLabel}>Degerlendirmeniz</Text>
                      </View>
                      <View style={st.feedbackStarsRow}>
                        <Text style={st.feedbackCriteriaLabel}>Genel</Text>
                        {renderMiniStars(existingFeedback.rating)}
                        <Text style={st.feedbackCriteriaLabel}>Iletisim</Text>
                        {renderMiniStars(existingFeedback.communication)}
                      </View>
                      <View style={st.feedbackStarsRow}>
                        <Text style={st.feedbackCriteriaLabel}>Dakiklik</Text>
                        {renderMiniStars(existingFeedback.punctuality)}
                        <Text style={st.feedbackCriteriaLabel}>Ogretme</Text>
                        {renderMiniStars(existingFeedback.teaching)}
                      </View>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={st.feedbackBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        openFeedbackModal(note);
                      }}
                    >
                      <MessageSquare size={14} color="#1B4F72" />
                      <Text style={st.feedbackBtnText}>Geri Bildirim Ver</Text>
                    </TouchableOpacity>
                  )}
                </View>
                {isExpanded && note.content ? (<View style={st.expandedContent}><Text style={st.expandedText}>{note.content}</Text></View>) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Feedback Modal */}
      <Modal visible={feedbackModalVisible} animationType="slide" transparent>
        <View style={st.modalOverlay}>
          <View style={st.modalContent}>
            <View style={st.modalHeader}>
              <Text style={st.modalTitle}>Antrenor Degerlendirmesi</Text>
              <TouchableOpacity onPress={() => setFeedbackModalVisible(false)}>
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
              {FEEDBACK_CRITERIA.map((criteria) => {
                let value = 0;
                let setter: (v: number) => void = () => {};
                if (criteria.key === "rating") { value = fbRating; setter = setFbRating; }
                else if (criteria.key === "communication") { value = fbCommunication; setter = setFbCommunication; }
                else if (criteria.key === "punctuality") { value = fbPunctuality; setter = setFbPunctuality; }
                else if (criteria.key === "teaching") { value = fbTeaching; setter = setFbTeaching; }
                return <View key={criteria.key}>{renderStarRow(criteria.label, value, setter)}</View>;
              })}

              <Text style={st.fieldLabel}>Yorum (istege bagli)</Text>
              <TextInput
                style={st.commentInput}
                placeholder="Dusuncelerinizi yazin..."
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={fbComment}
                onChangeText={setFbComment}
              />

              <View style={st.anonRow}>
                <Text style={st.anonLabel}>Anonim gonder</Text>
                <Switch
                  value={fbAnonymous}
                  onValueChange={setFbAnonymous}
                  trackColor={{ false: "#D1D5DB", true: "#93C5FD" }}
                  thumbColor={fbAnonymous ? "#1B4F72" : "#F3F4F6"}
                />
              </View>

              <TouchableOpacity style={st.submitBtn} onPress={handleFeedbackSubmit} disabled={fbSubmitting}>
                <Text style={st.submitBtnText}>{fbSubmitting ? "Gonderiliyor..." : "Degerlendirmeyi Gonder"}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  section: { paddingHorizontal: 16, paddingTop: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", marginBottom: 16 },
  headerTitle: { fontSize: 18, fontWeight: "bold", color: "#1F2937", marginLeft: 8 },
  countBadge: { backgroundColor: "#E5E7EB", borderRadius: 9999, paddingHorizontal: 10, paddingVertical: 2, marginLeft: 8 },
  countText: { fontSize: 12, fontWeight: "500", color: "#4B5563" },
  noteCard: { backgroundColor: "#FFFFFF", borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: "#F3F4F6", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1, overflow: "hidden" },
  noteTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  noteDate: { fontSize: 14, color: "#4B5563", marginLeft: 6 },
  scoreBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999, marginRight: 8 },
  scoreText: { fontSize: 14, fontWeight: "bold", marginLeft: 4 },
  noteMetaRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  noteMeta: { fontSize: 12, color: "#6B7280", marginLeft: 4 },
  levelUpBadge: { marginTop: 8, backgroundColor: "#F0FDF4", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, flexDirection: "row", alignItems: "center" },
  levelUpText: { fontSize: 12, color: "#15803D", fontWeight: "500", marginLeft: 4 },
  expandedContent: { paddingHorizontal: 16, paddingBottom: 16, paddingTop: 0, borderTopWidth: 1, borderTopColor: "#F9FAFB" },
  expandedText: { fontSize: 14, color: "#374151", lineHeight: 20, marginTop: 12 },

  // Feedback button
  feedbackBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 10, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: "#BFDBFE", backgroundColor: "#EFF6FF", gap: 6 },
  feedbackBtnText: { fontSize: 13, fontWeight: "600", color: "#1B4F72" },

  // Existing feedback display
  feedbackDisplay: { marginTop: 10, backgroundColor: "#F0F9FF", borderRadius: 8, padding: 10 },
  feedbackDisplayLabel: { fontSize: 12, fontWeight: "600", color: "#1B4F72", marginLeft: 6 },
  feedbackStarsRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  feedbackCriteriaLabel: { fontSize: 10, color: "#6B7280", fontWeight: "500" },
  miniStarsRow: { flexDirection: "row", alignItems: "center", gap: 1, marginRight: 8 },

  // Star rating row
  starRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  starLabel: { fontSize: 14, fontWeight: "500", color: "#374151", flex: 1 },
  starsContainer: { flexDirection: "row", alignItems: "center", gap: 4 },
  starTouch: { padding: 2 },

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingBottom: 32, maxHeight: "80%" as any },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#F3F4F6", marginBottom: 8 },
  modalTitle: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  fieldLabel: { fontSize: 14, fontWeight: "500", color: "#374151", marginBottom: 6, marginTop: 16 },
  commentInput: { borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: "#1F2937", backgroundColor: "#FFFFFF", minHeight: 80 },
  anonRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 16, paddingVertical: 8 },
  anonLabel: { fontSize: 14, fontWeight: "500", color: "#374151" },
  submitBtn: { backgroundColor: "#1B4F72", borderRadius: 8, paddingVertical: 14, alignItems: "center", marginTop: 20 },
  submitBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
});
