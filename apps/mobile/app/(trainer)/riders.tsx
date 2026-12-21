import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Users, Search, Clock, Trophy, ChevronDown, ChevronUp } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useClubUsers, useTrainerNotes, useAppointments } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap } from "@/lib/hooks/use-entity-maps";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import { RIDER_LEVEL_LABELS } from "@benimkulubum/shared";
import type { RiderLevel } from "@benimkulubum/shared";

const PRIMARY = "#1B4F72";
const LEVEL_COLORS: Record<string, { bg: string; text: string }> = { BEGINNER: { bg: "#DCFCE7", text: "#166534" }, INTERMEDIATE: { bg: "#DBEAFE", text: "#1E40AF" }, ADVANCED: { bg: "#F3E8FF", text: "#7C3AED" } };
const LEVEL_LABELS_ASCII: Record<string, string> = { BEGINNER: "Baslangic", INTERMEDIATE: "Orta", ADVANCED: "Ileri" };
function getScoreColor(s: number): string { if (s <= 3) return "#DC2626"; if (s <= 5) return "#EA580C"; if (s <= 7) return "#CA8A04"; return "#16A34A"; }
function getScoreBg(s: number): string { if (s <= 3) return "#FEE2E2"; if (s <= 5) return "#FFEDD5"; if (s <= 7) return "#FEF9C3"; return "#DCFCE7"; }
function formatDateStr(date: Date): string { return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`; }
function getInitials(name: string): string { return name.split(" ").map((w) => w[0] || "").join("").toUpperCase().slice(0, 2); }

interface RiderEvaluation { id: string; date: string; performance: number; horseName: string; notes: string; }
interface RiderData { id: string; name: string; level: string; totalLessons: number; avgPerformance: number; evaluations: RiderEvaluation[]; }

export default function RidersScreen() {
  const { user, userData } = useAuth();
  const { data: rawUsers, loading: usersLoading } = useClubUsers();
  const { data: rawNotes, loading: notesLoading } = useTrainerNotes();
  const { data: rawAppointments, loading: aptLoading } = useAppointments();
  const userMap = useUserMap(); const horseMap = useHorseMap();
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedRider, setExpandedRider] = useState<string | null>(null);
  const dataLoading = usersLoading || notesLoading || aptLoading;

  const trainerIds = useMemo(() => { const ids = new Set<string>(); if (user?.uid) ids.add(user.uid); if ((userData as any)?.id) ids.add((userData as any).id); return ids; }, [user?.uid, userData]);

  const riders: RiderData[] = useMemo(() => {
    return rawUsers.filter((u) => ((u.role as string) || "").toUpperCase() === "MEMBER").map((u) => {
      const userId = u.id as string; const displayName = (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim() || "Bilinmeyen";
      const rawLevel = ((u.riderLevel as string) || "BEGINNER").toUpperCase(); const level = ["BEGINNER","INTERMEDIATE","ADVANCED"].includes(rawLevel) ? rawLevel : "BEGINNER";
      const userNotes = rawNotes.filter((note) => (note.riderId as string) === userId && trainerIds.has(note.trainerId as string));
      const evaluations: RiderEvaluation[] = userNotes.filter((note) => note.performance).map((note) => { const noteDate = toDate(note.date) || toDate(note.createdAt); return { id: note.id as string, date: noteDate ? formatDateStr(noteDate) : "", performance: (note.performance as number) || 0, horseName: horseMap[(note.horseId as string) || ""] || "", notes: (note.notes as string) || "" }; }).sort((a, b) => b.date.localeCompare(a.date));
      const totalLessons = rawAppointments.filter((apt) => (apt.riderId as string) === userId).length;
      const perfScores = evaluations.map((e) => e.performance).filter((p) => p > 0); const avgPerformance = perfScores.length > 0 ? Math.round((perfScores.reduce((a, b) => a + b, 0) / perfScores.length) * 10) / 10 : 0;
      return { id: userId, name: displayName, level, totalLessons, avgPerformance, evaluations };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }, [rawUsers, rawNotes, rawAppointments, trainerIds, horseMap]);

  const filteredRiders = useMemo(() => { if (!searchQuery.trim()) return riders; const q = searchQuery.toLowerCase(); return riders.filter((r) => r.name.toLowerCase().includes(q)); }, [riders, searchQuery]);
  const toggleExpand = (riderId: string) => setExpandedRider((prev) => prev === riderId ? null : riderId);
  if (dataLoading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <View style={st.searchBar}>
        <View style={st.searchInputRow}><Search size={18} color="#9CA3AF" /><TextInput value={searchQuery} onChangeText={setSearchQuery} placeholder="Binici ara..." style={st.searchInput} placeholderTextColor="#9CA3AF" /></View>
        <Text style={{ fontSize: 12, color: "#6B7280", marginTop: 8 }}>{filteredRiders.length} binici listeleniyor</Text>
      </View>

      <ScrollView style={{ flex: 1, paddingHorizontal: 16, paddingTop: 12 }}>
        {filteredRiders.length === 0 ? <EmptyState icon={Users} title="Binici bulunamadi" subtitle={searchQuery ? "Aramanizla eslesen binici yok." : "Henuz kayitli binici bulunmuyor."} /> :
          filteredRiders.map((rider) => {
            const isExpanded = expandedRider === rider.id; const levelColors = LEVEL_COLORS[rider.level] || LEVEL_COLORS.BEGINNER; const levelLabel = LEVEL_LABELS_ASCII[rider.level] || "Baslangic";
            return (
              <View key={rider.id} style={st.riderCard}>
                <TouchableOpacity onPress={() => toggleExpand(rider.id)} activeOpacity={0.7} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <View style={[st.riderAvatar, { backgroundColor: levelColors.bg }]}><Text style={[st.riderAvatarText, { color: levelColors.text }]}>{getInitials(rider.name)}</Text></View>
                    <View style={{ flex: 1 }}><Text style={st.riderName}>{rider.name}</Text><View style={[st.levelBadge, { backgroundColor: levelColors.bg }]}><Text style={[st.levelBadgeText, { color: levelColors.text }]}>{levelLabel}</Text></View></View>
                    <View style={{ alignItems: "flex-end", marginRight: 8 }}><Text style={{ fontSize: 12, color: "#6B7280" }}>{rider.totalLessons} ders</Text>{rider.avgPerformance > 0 && <View style={[st.scoreBadge, { backgroundColor: getScoreBg(rider.avgPerformance) }]}><Text style={[st.scoreBadgeText, { color: getScoreColor(rider.avgPerformance) }]}>{rider.avgPerformance}/10</Text></View>}</View>
                    {isExpanded ? <ChevronUp size={18} color="#9CA3AF" /> : <ChevronDown size={18} color="#9CA3AF" />}
                  </View>
                </TouchableOpacity>
                {isExpanded && (
                  <View style={{ paddingHorizontal: 16, paddingBottom: 12, borderTopWidth: 1, borderTopColor: "#F3F4F6" }}>
                    <Text style={{ fontSize: 12, fontWeight: "600", color: "#4B5563", marginTop: 12, marginBottom: 8 }}>Son Degerlendirmeler</Text>
                    {rider.evaluations.length === 0 ? <Text style={{ fontSize: 12, color: "#9CA3AF", paddingVertical: 8 }}>Henuz degerlendirme yok.</Text> :
                      rider.evaluations.slice(0, 5).map((ev) => (
                        <View key={ev.id} style={{ flexDirection: "row", alignItems: "flex-start", marginBottom: 10 }}>
                          <View style={[st.evalScoreCircle, { backgroundColor: getScoreBg(ev.performance) }]}><Text style={[st.evalScoreText, { color: getScoreColor(ev.performance) }]}>{ev.performance}</Text></View>
                          <View style={{ flex: 1 }}>
                            <View style={{ flexDirection: "row", alignItems: "center" }}><Clock size={11} color="#9CA3AF" /><Text style={{ fontSize: 11, color: "#9CA3AF", marginLeft: 4 }}>{ev.date}</Text>{ev.horseName ? <><Text style={{ color: "#D1D5DB", marginHorizontal: 4 }}>|</Text><Trophy size={11} color="#9CA3AF" /><Text style={{ fontSize: 11, color: "#9CA3AF", marginLeft: 2 }}>{ev.horseName}</Text></> : null}</View>
                            {ev.notes ? <Text style={{ fontSize: 12, color: "#4B5563", marginTop: 2 }} numberOfLines={2}>{ev.notes}</Text> : null}
                          </View>
                        </View>
                      ))}
                  </View>
                )}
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
  searchBar: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#E5E7EB" },
  searchInputRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#F3F4F6", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  searchInput: { flex: 1, fontSize: 14, color: "#1F2937", marginLeft: 8 },
  riderCard: { backgroundColor: "#FFFFFF", borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E5E7EB", overflow: "hidden" },
  riderAvatar: { width: 44, height: 44, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginRight: 12 },
  riderAvatarText: { fontSize: 14, fontWeight: "bold" },
  riderName: { fontSize: 14, fontWeight: "600", color: "#1F2937" },
  levelBadge: { alignSelf: "flex-start", marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 },
  levelBadgeText: { fontSize: 10, fontWeight: "600" },
  scoreBadge: { marginTop: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 },
  scoreBadgeText: { fontSize: 10, fontWeight: "bold" },
  evalScoreCircle: { width: 36, height: 36, borderRadius: 9999, alignItems: "center", justifyContent: "center", marginRight: 10 },
  evalScoreText: { fontSize: 12, fontWeight: "bold" },
});
