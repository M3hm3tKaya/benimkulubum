import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, Alert, StyleSheet, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { User, Mail, Shield, ClipboardCheck, Eye, LogOut } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useTasks, useObservations } from "@/lib/hooks/use-club-data";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";

const USER_ROLE_LABELS_ASCII: Record<string, string> = { ADMIN: "Yonetici", TRAINER: "Antrenor", GROOM: "Seyis", MEMBER: "Uye" };
const ROLE_COLORS: Record<string, { bg: string; text: string }> = {
  ADMIN: { bg: "#DBEAFE", text: "#1E40AF" }, TRAINER: { bg: "#D1FAE5", text: "#065F46" },
  GROOM: { bg: "#FEF3C7", text: "#92400E" }, MEMBER: { bg: "#F3E8FF", text: "#6B21A8" },
};

function getInitials(name: string): string {
  if (!name) return "?";
  return name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2);
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function ProfileScreen() {
  const { userData, user, signOut, loading: authLoading } = useAuth();
  const { data: rawTasks, loading: tasksLoading } = useTasks();
  const { data: rawObservations, loading: obsLoading } = useObservations();
  const loading = authLoading || tasksLoading || obsLoading;

  const todayStats = useMemo(() => {
    const today = new Date();
    const completedTasks = rawTasks.filter((t) => {
      const status = ((t.status as string) || "").toUpperCase();
      const scheduledAt = toDate(t.scheduledAt) || toDate(t.dueDate);
      return status === "COMPLETED" && scheduledAt && isSameDay(scheduledAt, today);
    }).length;
    const todayObservations = rawObservations.filter((obs) => {
      const obsDate = toDate(obs.date) || toDate(obs.createdAt);
      return obsDate && isSameDay(obsDate, today);
    }).length;
    return { completedTasks, todayObservations };
  }, [rawTasks, rawObservations]);

  const handleSignOut = () => {
    Alert.alert("Cikis Yap", "Hesabinizdan cikis yapmak istediginize emin misiniz?", [
      { text: "Iptal", style: "cancel" },
      { text: "Cikis Yap", style: "destructive", onPress: async () => { try { await signOut(); } catch (err) { Alert.alert("Hata", "Cikis yapilamadi."); } } },
    ]);
  };

  if (loading) return <LoadingScreen />;

  const displayName = userData?.displayName || user?.displayName || "Kullanici";
  const email = userData?.email || user?.email || "";
  const role = userData?.role || "GROOM";
  const roleLabel = USER_ROLE_LABELS_ASCII[role] || role;
  const roleColor = ROLE_COLORS[role] || ROLE_COLORS.GROOM;

  return (
    <SafeAreaView style={s.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <View style={s.profileHeader}>
        <View style={s.avatar}><Text style={s.avatarText}>{getInitials(displayName)}</Text></View>
        <Text style={s.name}>{displayName}</Text>
        <View style={s.emailRow}><Mail size={14} color="#6B7280" /><Text style={s.email}>{email}</Text></View>
        <View style={[s.roleBadge, { backgroundColor: roleColor.bg }]}>
          <View style={s.roleRow}><Shield size={14} color={roleColor.text} /><Text style={[s.roleText, { color: roleColor.text }]}>{roleLabel}</Text></View>
        </View>
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>Bugunun Istatistikleri</Text>
        <View style={s.statsRow}>
          <View style={s.statCard}>
            <View style={[s.statIconCircle, { backgroundColor: "#DCFCE7" }]}><ClipboardCheck size={24} color="#16A34A" /></View>
            <Text style={s.statValue}>{todayStats.completedTasks}</Text>
            <Text style={s.statLabel}>Tamamlanan Gorev</Text>
          </View>
          <View style={s.statCard}>
            <View style={[s.statIconCircle, { backgroundColor: "#DBEAFE" }]}><Eye size={24} color="#2563EB" /></View>
            <Text style={s.statValue}>{todayStats.todayObservations}</Text>
            <Text style={s.statLabel}>Kaydedilen Gozlem</Text>
          </View>
        </View>
      </View>

      <View style={s.section}>
        <Text style={s.sectionTitle}>Hesap Bilgileri</Text>
        <View style={s.infoCard}>
          <View style={[s.infoRow, s.infoRowBorder]}><User size={20} color="#6B7280" /><View style={s.infoContent}><Text style={s.infoLabel}>Ad Soyad</Text><Text style={s.infoValue}>{displayName}</Text></View></View>
          <View style={[s.infoRow, s.infoRowBorder]}><Mail size={20} color="#6B7280" /><View style={s.infoContent}><Text style={s.infoLabel}>E-posta</Text><Text style={s.infoValue}>{email}</Text></View></View>
          <View style={s.infoRow}><Shield size={20} color="#6B7280" /><View style={s.infoContent}><Text style={s.infoLabel}>Rol</Text><Text style={s.infoValue}>{roleLabel}</Text></View></View>
        </View>
      </View>

      <View style={s.logoutSection}>
        <TouchableOpacity onPress={handleSignOut} style={s.logoutButton}>
          <LogOut size={20} color="#DC2626" /><Text style={s.logoutText}>Cikis Yap</Text>
        </TouchableOpacity>
      </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  profileHeader: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingTop: 24, paddingBottom: 32, alignItems: "center", borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  avatar: { width: 96, height: 96, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginBottom: 16, backgroundColor: "#1B4F72" },
  avatarText: { color: "#FFFFFF", fontSize: 30, fontWeight: "bold" },
  name: { fontSize: 20, fontWeight: "bold", color: "#111827", marginBottom: 4 },
  emailRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  email: { fontSize: 14, color: "#6B7280", marginLeft: 4 },
  roleBadge: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: 9999 },
  roleRow: { flexDirection: "row", alignItems: "center" },
  roleText: { fontSize: 14, fontWeight: "600", marginLeft: 4 },
  section: { paddingHorizontal: 16, marginTop: 24 },
  sectionTitle: { fontSize: 12, fontWeight: "600", color: "#6B7280", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 },
  statsRow: { flexDirection: "row", gap: 12, marginBottom: 24 },
  statCard: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#F3F4F6", padding: 16, alignItems: "center" },
  statIconCircle: { width: 48, height: 48, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  statValue: { fontSize: 24, fontWeight: "bold", color: "#111827" },
  statLabel: { fontSize: 12, color: "#6B7280", marginTop: 4, textAlign: "center" },
  infoCard: { backgroundColor: "#FFFFFF", borderRadius: 12, borderWidth: 1, borderColor: "#F3F4F6", overflow: "hidden" },
  infoRow: { flexDirection: "row", alignItems: "center", padding: 16 },
  infoRowBorder: { borderBottomWidth: 1, borderBottomColor: "#F9FAFB" },
  infoContent: { marginLeft: 12, flex: 1 },
  infoLabel: { fontSize: 12, color: "#9CA3AF" },
  infoValue: { fontSize: 14, fontWeight: "500", color: "#1F2937" },
  logoutSection: { paddingHorizontal: 16, marginTop: 32 },
  logoutButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", height: 56, borderRadius: 12, borderWidth: 2, borderColor: "#FECACA", backgroundColor: "#FEF2F2" },
  logoutText: { fontSize: 16, fontWeight: "600", color: "#DC2626", marginLeft: 8 },
});
