import React, { useState, useMemo, useCallback } from "react";
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronLeft, ChevronRight, Calendar, Clock, MapPin, Play, CheckCircle, ClipboardList, XCircle, Users, Trophy } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useAppointments, useTrainerNotes, useClubMutation } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap, useArenaMap } from "@/lib/hooks/use-entity-maps";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import { StatusBadge } from "@/components/ui/status-badge";

const PRIMARY = "#1B4F72";
const DAY_NAMES = ["Pazar","Pazartesi","Sali","Carsamba","Persembe","Cuma","Cumartesi"];
const MONTH_NAMES = ["Ocak","Subat","Mart","Nisan","Mayis","Haziran","Temmuz","Agustos","Eylul","Ekim","Kasim","Aralik"];

function isSameDay(a: Date, b: Date): boolean { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function formatDateHeader(date: Date): string { return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}, ${DAY_NAMES[date.getDay()]}`; }
function isToday(date: Date): boolean { return isSameDay(date, new Date()); }

export default function ScheduleScreen() {
  const { user, userData } = useAuth();
  const { data: rawAppointments, loading: appointmentsLoading } = useAppointments();
  const { data: rawNotes, loading: notesLoading } = useTrainerNotes();
  const { updateItem: updateAppointment } = useClubMutation("appointments");
  const horseMap = useHorseMap(); const userMap = useUserMap(); const arenaMap = useArenaMap();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);
  const dataLoading = appointmentsLoading || notesLoading;

  const trainerIds = useMemo(() => { const ids = new Set<string>(); if (user?.uid) ids.add(user.uid); if ((userData as any)?.id) ids.add((userData as any).id); return ids; }, [user?.uid, userData]);
  const notesByAppointment = useMemo(() => { const map = new Set<string>(); for (const note of rawNotes) { const aptId = note.appointmentId as string; if (aptId) map.add(aptId); } return map; }, [rawNotes]);

  const lessons = useMemo(() => {
    if (trainerIds.size === 0) return [];
    return rawAppointments.filter((apt) => { if (!trainerIds.has(apt.trainerId as string)) return false; const aptDate = toDate(apt.date) || toDate(apt.startTime); return aptDate && isSameDay(aptDate, currentDate); }).map((apt) => {
      const id = apt.id as string;
      const startTime = typeof apt.startTime === "string" ? apt.startTime.slice(0, 5) : (() => { const d = toDate(apt.startTime); return d ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : ""; })();
      const endTime = typeof apt.endTime === "string" ? apt.endTime.slice(0, 5) : (() => { const d = toDate(apt.endTime); return d ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : ""; })();
      const status = ((apt.status as string) || "PENDING").toUpperCase();
      return { id, startTime, endTime, status, riderName: userMap[apt.riderId as string] || "Bilinmeyen Binici", horseName: horseMap[apt.horseId as string] || "Bilinmeyen At", arenaName: arenaMap[apt.arenaId as string] || "Bilinmeyen Manej", riderLevel: (apt.riderLevel as string) || "", cancelReason: (apt.cancelReason as string) || "", hasEvaluation: notesByAppointment.has(id), riderId: (apt.riderId as string) || "" };
    }).sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [rawAppointments, currentDate, trainerIds, horseMap, userMap, arenaMap, notesByAppointment]);

  const cancelledCount = useMemo(() => lessons.filter((l) => l.status === "CANCELLED").length, [lessons]);
  const visibleLessons = useMemo(() => {
    if (showCancelled) return lessons;
    return lessons.filter((l) => l.status !== "CANCELLED");
  }, [lessons, showCancelled]);
  const stats = useMemo(() => { const total = visibleLessons.length; const active = visibleLessons.filter((l) => l.status === "CONFIRMED" || l.status === "IN_PROGRESS").length; const completed = visibleLessons.filter((l) => l.status === "COMPLETED").length; return { total, active, completed }; }, [visibleLessons]);
  const goToPrev = useCallback(() => { setCurrentDate((prev) => { const d = new Date(prev); d.setDate(d.getDate() - 1); return d; }); }, []);
  const goToNext = useCallback(() => { setCurrentDate((prev) => { const d = new Date(prev); d.setDate(d.getDate() + 1); return d; }); }, []);
  const goToToday = useCallback(() => { setCurrentDate(new Date()); }, []);
  const handleStartLesson = useCallback(async (lessonId: string) => { setUpdatingId(lessonId); try { await updateAppointment(lessonId, { status: "IN_PROGRESS" }); } catch (err: any) { Alert.alert("Hata", err.message || "Ders baslatilamadi."); } finally { setUpdatingId(null); } }, [updateAppointment]);
  const handleCompleteLesson = useCallback(async (lessonId: string) => { setUpdatingId(lessonId); try { await updateAppointment(lessonId, { status: "COMPLETED", completedAt: new Date() }); } catch (err: any) { Alert.alert("Hata", err.message || "Ders tamamlanamadi."); } finally { setUpdatingId(null); } }, [updateAppointment]);

  if (dataLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <View style={st.dateNav}><View style={st.dateNavRow}><TouchableOpacity onPress={goToPrev} style={st.navBtn}><ChevronLeft size={20} color="#374151" /></TouchableOpacity><TouchableOpacity onPress={goToToday} style={{ alignItems: "center" }}><Text style={st.dateText}>{formatDateHeader(currentDate)}</Text>{!isToday(currentDate) && <Text style={st.goTodayText}>Bugune Don</Text>}</TouchableOpacity><TouchableOpacity onPress={goToNext} style={st.navBtn}><ChevronRight size={20} color="#374151" /></TouchableOpacity></View></View>

      <View style={st.statsBar}>
        <View style={st.statItem}><View style={{ flexDirection: "row", alignItems: "center" }}><Calendar size={14} color={PRIMARY} /><Text style={[st.statValue, { color: PRIMARY }]}>{stats.total}</Text></View><Text style={st.statLabel}>Toplam Ders</Text></View>
        <View style={st.statItem}><View style={{ flexDirection: "row", alignItems: "center" }}><Users size={14} color="#F59E0B" /><Text style={[st.statValue, { color: "#CA8A04" }]}>{stats.active}</Text></View><Text style={st.statLabel}>Aktif</Text></View>
        <View style={st.statItem}><View style={{ flexDirection: "row", alignItems: "center" }}><CheckCircle size={14} color="#10B981" /><Text style={[st.statValue, { color: "#16A34A" }]}>{stats.completed}</Text></View><Text style={st.statLabel}>Tamamlanan</Text></View>
      </View>

      {cancelledCount > 0 && (
        <Pressable
          style={[st.cancelledToggle, showCancelled && st.cancelledToggleActive]}
          onPress={() => setShowCancelled(!showCancelled)}
        >
          <XCircle size={14} color={showCancelled ? "#DC2626" : "#6B7280"} />
          <Text style={[st.cancelledToggleText, showCancelled && st.cancelledToggleTextActive]}>
            Iptal edilenleri goster ({cancelledCount})
          </Text>
        </Pressable>
      )}

      <ScrollView style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }}>
        {visibleLessons.length === 0 ? <EmptyState icon={Calendar} title="Bu tarihte ders yok" subtitle="Secili tarihte size atanmis ders bulunmuyor." /> :
          visibleLessons.map((lesson) => {
            const isCancelled = lesson.status === "CANCELLED"; const isCompleted = lesson.status === "COMPLETED";
            const headerBg = isCancelled ? "#FEE2E2" : isCompleted ? "#DCFCE7" : lesson.status === "IN_PROGRESS" ? "#FEF3C7" : "#EFF6FF";
            const headerColor = isCancelled ? "#DC2626" : isCompleted ? "#16A34A" : lesson.status === "IN_PROGRESS" ? "#D97706" : PRIMARY;
            return (
              <View key={lesson.id} style={[st.card, isCancelled && { borderColor: "#FECACA", opacity: 0.6 }]}>
                <View style={[st.cardHeader, { backgroundColor: headerBg }]}><Clock size={14} color={headerColor} /><Text style={[st.cardHeaderTime, { color: headerColor }]}>{lesson.startTime} - {lesson.endTime}</Text><View style={{ flex: 1 }} /><StatusBadge status={lesson.status} type="appointment" /></View>
                <View style={st.cardBody}>
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}><Users size={15} color="#6B7280" /><Text style={st.riderName}>{lesson.riderName}</Text>{lesson.riderLevel ? <View style={st.levelBadge}><Text style={st.levelBadgeText}>{lesson.riderLevel}</Text></View> : null}</View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}><Trophy size={13} color="#9CA3AF" /><Text style={st.metaText}>{lesson.horseName}</Text><View style={{ marginHorizontal: 8 }}><Text style={{ color: "#D1D5DB" }}>|</Text></View><MapPin size={13} color="#9CA3AF" /><Text style={st.metaText}>{lesson.arenaName}</Text></View>
                  {isCancelled && lesson.cancelReason ? <View style={{ marginTop: 8, flexDirection: "row", alignItems: "flex-start" }}><XCircle size={13} color="#DC2626" /><Text style={{ fontSize: 12, color: "#DC2626", marginLeft: 4, flex: 1 }}>{lesson.cancelReason}</Text></View> : null}
                  {isCompleted && (<View style={{ marginTop: 8, flexDirection: "row", alignItems: "center" }}>{lesson.hasEvaluation ? <View style={st.evalDoneBadge}><CheckCircle size={12} color="#16A34A" /><Text style={st.evalDoneText}>Degerlendirildi</Text></View> : <View style={st.evalPendBadge}><ClipboardList size={12} color="#D97706" /><Text style={st.evalPendText}>Degerlendirme Bekliyor</Text></View>}</View>)}
                  {!isCancelled && !isCompleted && (<View style={{ marginTop: 12 }}>
                    {lesson.status === "CONFIRMED" && (<TouchableOpacity onPress={() => handleStartLesson(lesson.id)} disabled={updatingId === lesson.id} style={[st.actionBtn, { backgroundColor: PRIMARY }]}>{updatingId === lesson.id ? <ActivityIndicator size="small" color="#FFFFFF" /> : <><Play size={16} color="#FFFFFF" /><Text style={st.actionBtnText}>Dersi Basla</Text></>}</TouchableOpacity>)}
                    {lesson.status === "IN_PROGRESS" && (<TouchableOpacity onPress={() => handleCompleteLesson(lesson.id)} disabled={updatingId === lesson.id} style={[st.actionBtn, { backgroundColor: "#16A34A" }]}>{updatingId === lesson.id ? <ActivityIndicator size="small" color="#FFFFFF" /> : <><CheckCircle size={16} color="#FFFFFF" /><Text style={st.actionBtnText}>Dersi Bitir</Text></>}</TouchableOpacity>)}
                  </View>)}
                  {isCompleted && !lesson.hasEvaluation && (<View style={{ marginTop: 8 }}><View style={st.evalHintBox}><ClipboardList size={15} color="#D97706" /><Text style={st.evalHintText}>Degerlendir sekmesinden puan verin</Text></View></View>)}
                </View>
              </View>
            );
          })}
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  dateNav: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  dateNavRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  navBtn: { padding: 8, borderRadius: 9999, backgroundColor: "#F3F4F6" },
  dateText: { fontSize: 16, fontWeight: "bold", color: "#1F2937" },
  goTodayText: { fontSize: 12, marginTop: 4, fontWeight: "600", color: PRIMARY },
  statsBar: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  statItem: { flex: 1, alignItems: "center" },
  statValue: { fontSize: 18, fontWeight: "bold", marginLeft: 4 },
  statLabel: { fontSize: 12, color: "#6B7280" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E5E7EB", overflow: "hidden" },
  cardHeader: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 8 },
  cardHeaderTime: { fontSize: 14, fontWeight: "bold", marginLeft: 6 },
  cardBody: { paddingHorizontal: 16, paddingVertical: 12 },
  riderName: { fontSize: 14, fontWeight: "600", color: "#1F2937", marginLeft: 8 },
  levelBadge: { marginLeft: 8, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999, backgroundColor: "#DBEAFE" },
  levelBadgeText: { fontSize: 10, fontWeight: "600", color: "#1D4ED8" },
  metaText: { fontSize: 12, color: "#6B7280", marginLeft: 6 },
  evalDoneBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: "#F0FDF4", borderRadius: 9999 },
  evalDoneText: { fontSize: 11, color: "#15803D", fontWeight: "600", marginLeft: 4 },
  evalPendBadge: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingVertical: 4, backgroundColor: "#FFF7ED", borderRadius: 9999 },
  evalPendText: { fontSize: 11, color: "#B45309", fontWeight: "600", marginLeft: 4 },
  actionBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 8 },
  actionBtnText: { color: "#FFFFFF", fontWeight: "600", fontSize: 14, marginLeft: 6 },
  evalHintBox: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 8, borderRadius: 8, backgroundColor: "#FFF7ED", borderWidth: 1, borderColor: "#FDE68A" },
  evalHintText: { color: "#B45309", fontWeight: "600", fontSize: 12, marginLeft: 6 },
  cancelledToggle: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, paddingHorizontal: 16, backgroundColor: "#FFFFFF", borderBottomWidth: 1, borderBottomColor: "#F3F4F6", gap: 6 },
  cancelledToggleActive: { backgroundColor: "#FEF2F2" },
  cancelledToggleText: { fontSize: 13, color: "#6B7280", fontWeight: "500" },
  cancelledToggleTextActive: { color: "#DC2626" },
});
