import React, { useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { User, Mail, Shield, Calendar, ClipboardList, Star, LogOut, CheckCircle } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useAppointments, useTrainerNotes, useTrainerFeedbacks } from "@/lib/hooks/use-club-data";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";

const PRIMARY = "#1B4F72";
const ROLE_LABELS: Record<string, string> = { ADMIN: "Yonetici", TRAINER: "Antrenor", GROOM: "Seyis", MEMBER: "Uye" };
function isSameDay(a: Date, b: Date): boolean { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

export default function TrainerProfileScreen() {
  const { user, userData, signOut } = useAuth();
  const { data: rawAppointments, loading: aptLoading } = useAppointments();
  const { data: rawNotes, loading: notesLoading } = useTrainerNotes();
  const { data: rawFeedbacks, loading: fbLoading } = useTrainerFeedbacks();
  const dataLoading = aptLoading || notesLoading || fbLoading;

  const trainerIds = useMemo(() => { const ids = new Set<string>(); if (user?.uid) ids.add(user.uid); if ((userData as any)?.id) ids.add((userData as any).id); return ids; }, [user?.uid, userData]);

  const todayStats = useMemo(() => {
    const today = new Date();
    const todayCompleted = rawAppointments.filter((apt) => { if (!trainerIds.has(apt.trainerId as string)) return false; const status = ((apt.status as string) || "").toUpperCase(); if (status !== "COMPLETED") return false; const aptDate = toDate(apt.date) || toDate(apt.startTime); return aptDate && isSameDay(aptDate, today); }).length;
    const todayEvals = rawNotes.filter((note) => { if (!trainerIds.has(note.trainerId as string)) return false; const noteDate = toDate(note.createdAt) || toDate(note.date); return noteDate && isSameDay(noteDate, today); }).length;
    const totalLessons = rawAppointments.filter((apt) => trainerIds.has(apt.trainerId as string)).length;
    const totalEvals = rawNotes.filter((note) => trainerIds.has(note.trainerId as string)).length;
    return { todayCompleted, todayEvals, totalLessons, totalEvals };
  }, [rawAppointments, rawNotes, trainerIds]);

  const feedbackStats = useMemo(() => {
    const myFeedbacks = rawFeedbacks.filter((f) => trainerIds.has(f.trainerId as string));
    if (myFeedbacks.length === 0) return { avgRating: 0, count: 0 };
    const totalRating = myFeedbacks.reduce((sum, f) => sum + ((f.rating as number) || 0), 0);
    return { avgRating: Math.round((totalRating / myFeedbacks.length) * 10) / 10, count: myFeedbacks.length };
  }, [rawFeedbacks, trainerIds]);

  const handleSignOut = () => { Alert.alert("Cikis Yap", "Hesabinizdan cikis yapmak istediginize emin misiniz?", [{ text: "Iptal", style: "cancel" }, { text: "Cikis Yap", style: "destructive", onPress: async () => { try { await signOut(); } catch { Alert.alert("Hata", "Cikis yapilamadi."); } } }]); };
  if (dataLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView style={{ flex: 1 }}>
        <View style={st.profileCard}>
          <View style={[st.headerBg, { backgroundColor: PRIMARY }]} />
          <View style={st.profileBody}>
            <View style={st.avatarCircle}><User size={32} color={PRIMARY} /></View>
            <Text style={st.profileName}>{userData?.displayName || "Antrenor"}</Text>
            <View style={st.roleBadge}><Text style={st.roleBadgeText}>{ROLE_LABELS[userData?.role || "TRAINER"] || "Antrenor"}</Text></View>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 12 }}><Mail size={14} color="#9CA3AF" /><Text style={{ fontSize: 12, color: "#6B7280", marginLeft: 6 }}>{userData?.email || "-"}</Text></View>
          </View>
        </View>

        <View style={st.section}><Text style={st.sectionTitle}>Bugunun Ozeti</Text>
          <View style={{ flexDirection: "row" }}>
            <View style={st.todayCard}><View style={[st.todayIcon, { backgroundColor: "#DCFCE7" }]}><CheckCircle size={20} color="#16A34A" /></View><Text style={st.todayValue}>{todayStats.todayCompleted}</Text><Text style={st.todayLabel}>Ders Tamamlandi</Text></View>
            <View style={[st.todayCard, { marginLeft: 8 }]}><View style={[st.todayIcon, { backgroundColor: "#FEF3C7" }]}><ClipboardList size={20} color="#D97706" /></View><Text style={st.todayValue}>{todayStats.todayEvals}</Text><Text style={st.todayLabel}>Degerlendirme Yapildi</Text></View>
          </View>
        </View>

        <View style={st.section}><Text style={st.sectionTitle}>Genel Istatistikler</Text>
          <View style={st.statsCard}>
            <View style={st.statsRow}><View style={[st.statsIcon, { backgroundColor: "#DBEAFE" }]}><Calendar size={16} color="#2563EB" /></View><View style={{ flex: 1 }}><Text style={st.statsLabel}>Toplam Ders</Text><Text style={st.statsValue}>{todayStats.totalLessons}</Text></View></View>
            <View style={st.statsRow}><View style={[st.statsIcon, { backgroundColor: "#FEF3C7" }]}><ClipboardList size={16} color="#D97706" /></View><View style={{ flex: 1 }}><Text style={st.statsLabel}>Toplam Degerlendirme</Text><Text style={st.statsValue}>{todayStats.totalEvals}</Text></View></View>
            <View style={[st.statsRow, { borderBottomWidth: 0 }]}><View style={[st.statsIcon, { backgroundColor: "#FEF9C3" }]}><Star size={16} color="#F59E0B" /></View><View style={{ flex: 1 }}><Text style={st.statsLabel}>Ortalama Geri Bildirim Puani</Text><View style={{ flexDirection: "row", alignItems: "center" }}><Text style={st.statsValue}>{feedbackStats.avgRating > 0 ? `${feedbackStats.avgRating.toFixed(1)}/5` : "-"}</Text>{feedbackStats.count > 0 && <Text style={{ fontSize: 12, color: "#9CA3AF", marginLeft: 6 }}>({feedbackStats.count} degerlendirme)</Text>}</View></View>
              <View style={{ flexDirection: "row" }}>{[1,2,3,4,5].map((i) => (<Star key={i} size={14} color={i <= Math.round(feedbackStats.avgRating) ? "#F59E0B" : "#D1D5DB"} fill={i <= Math.round(feedbackStats.avgRating) ? "#F59E0B" : "transparent"} />))}</View>
            </View>
          </View>
        </View>

        <View style={{ marginHorizontal: 16, marginTop: 24, marginBottom: 32 }}>
          <TouchableOpacity onPress={handleSignOut} style={st.logoutBtn}><LogOut size={18} color="#DC2626" /><Text style={st.logoutText}>Cikis Yap</Text></TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  profileCard: { backgroundColor: "#FFFFFF", marginHorizontal: 16, marginTop: 16, borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", overflow: "hidden" },
  headerBg: { height: 80 },
  profileBody: { alignItems: "center", marginTop: -40, paddingBottom: 16 },
  avatarCircle: { width: 80, height: 80, borderRadius: 9999, alignItems: "center", justifyContent: "center", borderWidth: 4, borderColor: "#FFFFFF", backgroundColor: "#E0F2FE" },
  profileName: { fontSize: 18, fontWeight: "bold", color: "#1F2937", marginTop: 8 },
  roleBadge: { marginTop: 4, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 9999, backgroundColor: "#E0F2FE" },
  roleBadgeText: { fontSize: 12, fontWeight: "600", color: PRIMARY },
  section: { marginHorizontal: 16, marginTop: 16 },
  sectionTitle: { fontSize: 14, fontWeight: "600", color: "#374151", marginBottom: 8 },
  todayCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", padding: 12, alignItems: "center" },
  todayIcon: { width: 40, height: 40, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  todayValue: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  todayLabel: { fontSize: 11, color: "#6B7280" },
  statsCard: { backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", overflow: "hidden" },
  statsRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  statsIcon: { width: 36, height: 36, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginRight: 12 },
  statsLabel: { fontSize: 12, color: "#6B7280" },
  statsValue: { fontSize: 14, fontWeight: "bold", color: "#1F2937" },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 14, borderRadius: 12, borderWidth: 1, borderColor: "#FECACA", backgroundColor: "#FEF2F2" },
  logoutText: { color: "#DC2626", fontWeight: "600", fontSize: 14, marginLeft: 8 },
});
