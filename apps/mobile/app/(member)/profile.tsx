import React, { useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { User, Mail, Award, BookOpen, LogOut, Shield, Package } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useLessonPackages } from "@/lib/hooks/use-club-data";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { RIDER_LEVEL_LABELS, USER_ROLE_LABELS } from "@benimkulubum/shared";
import type { RiderLevel, UserRole } from "@benimkulubum/shared";

const PRIMARY = "#1B4F72";
const LEVEL_COLORS_HEX: Record<string, { bg: string; text: string }> = { BEGINNER: { bg: "#DCFCE7", text: "#15803D" }, INTERMEDIATE: { bg: "#DBEAFE", text: "#1D4ED8" }, ADVANCED: { bg: "#F3E8FF", text: "#7C3AED" } };
function formatDate(date: Date): string { const d = String(date.getDate()).padStart(2, "0"); const m = String(date.getMonth() + 1).padStart(2, "0"); return `${d}.${m}.${date.getFullYear()}`; }
function getInitials(name: string): string { if (!name || !name.trim()) return "?"; return name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase(); }

export default function MemberProfileScreen() {
  const { userData, signOut, loading: authLoading } = useAuth();
  const { data: allPackages, loading: loadingPkgs } = useLessonPackages();
  const loading = authLoading || loadingPkgs;
  const riderLevel = (userData as Record<string, unknown>)?.riderLevel as RiderLevel | undefined;
  const role = userData?.role as UserRole | undefined;

  const myPackages = useMemo(() => {
    if (!userData) return [];
    return allPackages.filter((p) => (p.memberId as string) === userData.uid && (p.isActive as boolean) === true).map((p) => ({ id: p.id as string, totalLessons: (p.totalLessons as number) || 0, usedLessons: (p.usedLessons as number) || 0, remainingLessons: (p.remainingLessons as number) || 0, expiryDate: p.expiryDate ? toDate(p.expiryDate) : null, startDate: p.startDate ? toDate(p.startDate) : null }));
  }, [allPackages, userData]);

  const totalRemaining = myPackages.reduce((sum, p) => sum + p.remainingLessons, 0);
  const totalLessons = myPackages.reduce((sum, p) => sum + p.totalLessons, 0);

  const handleSignOut = () => { Alert.alert("Cikis Yap", "Hesabinizdan cikis yapmak istediginize emin misiniz?", [{ text: "Vazgec", style: "cancel" }, { text: "Cikis Yap", style: "destructive", onPress: async () => { try { await signOut(); } catch { Alert.alert("Hata", "Cikis yapilamadi."); } } }]); };
  if (loading) return <LoadingScreen />;

  const displayName = userData?.displayName || "Uye";
  const email = userData?.email || "";
  const levelColors = riderLevel ? LEVEL_COLORS_HEX[riderLevel] || LEVEL_COLORS_HEX.BEGINNER : LEVEL_COLORS_HEX.BEGINNER;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={st.profileHeader}>
          <View style={st.avatar}><Text style={st.avatarText}>{getInitials(displayName)}</Text></View>
          <Text style={st.profileName}>{displayName}</Text>
          {email ? <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}><Mail size={13} color="rgba(255,255,255,0.7)" /><Text style={st.profileEmail}>{email}</Text></View> : null}
        </View>

        <View style={st.cardsSection}>
          <View style={st.infoCard}>
            <View style={st.infoRow}><View style={{ flexDirection: "row", alignItems: "center" }}><Shield size={18} color={PRIMARY} /><Text style={st.infoLabel}>Rol</Text></View><Text style={st.infoValue}>{role ? USER_ROLE_LABELS[role] || role : "-"}</Text></View>
            <View style={st.divider} />
            <View style={st.infoRow}><View style={{ flexDirection: "row", alignItems: "center" }}><Award size={18} color={PRIMARY} /><Text style={st.infoLabel}>Binici Seviyesi</Text></View>
              {riderLevel ? <View style={[st.levelBadge, { backgroundColor: levelColors.bg }]}><Text style={[st.levelBadgeText, { color: levelColors.text }]}>{RIDER_LEVEL_LABELS[riderLevel]}</Text></View> : <Text style={{ fontSize: 14, color: "#9CA3AF" }}>Belirtilmemis</Text>}
            </View>
          </View>

          <View style={st.infoCard}>
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}><Package size={18} color={PRIMARY} /><Text style={st.infoCardTitle}>Ders Paketleri</Text></View>
            {myPackages.length === 0 ? <Text style={{ fontSize: 14, color: "#9CA3AF" }}>Aktif ders paketiniz yok.</Text> : <>
              <View style={st.pkgSummary}>
                <View style={st.pkgSummaryRow}><Text style={{ fontSize: 14, color: "#4B5563" }}>Toplam Kalan Ders</Text><Text style={st.pkgSummaryValue}>{totalRemaining} / {totalLessons}</Text></View>
                <View style={st.pkgProgressTrack}><View style={[st.pkgProgressFill, { width: totalLessons > 0 ? `${((totalLessons - totalRemaining) / totalLessons) * 100}%` : "0%" }]} /></View>
              </View>
              {myPackages.map((pkg, idx) => (
                <View key={pkg.id} style={[st.pkgRow, idx < myPackages.length - 1 && { borderBottomWidth: 1, borderBottomColor: "#F9FAFB" }]}>
                  <View><View style={{ flexDirection: "row", alignItems: "center" }}><BookOpen size={14} color="#6B7280" /><Text style={{ fontSize: 14, color: "#374151", marginLeft: 6 }}>Paket {idx + 1}</Text></View>{pkg.expiryDate && <Text style={st.pkgExpiry}>Son: {formatDate(pkg.expiryDate)}</Text>}</View>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: "#1F2937" }}>{pkg.remainingLessons} / {pkg.totalLessons}</Text>
                </View>
              ))}
            </>}
          </View>

          <TouchableOpacity style={st.logoutBtn} onPress={handleSignOut}><LogOut size={18} color="#DC2626" /><Text style={st.logoutText}>Cikis Yap</Text></TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  profileHeader: { backgroundColor: "#1B4F72", paddingHorizontal: 16, paddingTop: 24, paddingBottom: 32, alignItems: "center" },
  avatar: { width: 80, height: 80, borderRadius: 9999, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarText: { fontSize: 24, fontWeight: "bold", color: "#FFFFFF" },
  profileName: { fontSize: 20, fontWeight: "bold", color: "#FFFFFF" },
  profileEmail: { fontSize: 14, color: "rgba(255,255,255,0.7)", marginLeft: 4 },
  cardsSection: { paddingHorizontal: 16, marginTop: -16 },
  infoCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1, borderWidth: 1, borderColor: "#F3F4F6", marginBottom: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  infoLabel: { fontSize: 14, color: "#4B5563", marginLeft: 8 },
  infoValue: { fontSize: 14, fontWeight: "600", color: "#1F2937" },
  divider: { height: 1, backgroundColor: "#F3F4F6", marginVertical: 12 },
  levelBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 9999 },
  levelBadgeText: { fontSize: 12, fontWeight: "600" },
  infoCardTitle: { fontSize: 14, fontWeight: "600", color: "#1F2937", marginLeft: 8 },
  pkgSummary: { backgroundColor: "#F9FAFB", borderRadius: 8, padding: 12, marginBottom: 12 },
  pkgSummaryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pkgSummaryValue: { fontSize: 18, fontWeight: "bold", color: "#1B4F72" },
  pkgProgressTrack: { height: 8, backgroundColor: "#E5E7EB", borderRadius: 9999, marginTop: 8, overflow: "hidden" },
  pkgProgressFill: { height: 8, backgroundColor: "#1B4F72", borderRadius: 9999 },
  pkgRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  pkgExpiry: { fontSize: 10, color: "#9CA3AF", marginTop: 2, marginLeft: 20 },
  logoutBtn: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1, borderWidth: 1, borderColor: "#FEE2E2", flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 8 },
  logoutText: { fontSize: 14, fontWeight: "600", color: "#DC2626", marginLeft: 8 },
});
