import React, { useMemo } from "react";
import { View, Text, ScrollView, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Star, MessageSquare, Calendar, User } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useTrainerFeedbacks } from "@/lib/hooks/use-club-data";
import { useUserMap } from "@/lib/hooks/use-entity-maps";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import { TRAINER_FEEDBACK_CRITERIA_LABELS } from "@benimkulubum/shared";

const PRIMARY = "#1B4F72";
const STAR_FILLED = "#F59E0B"; const STAR_EMPTY = "#D1D5DB";
const CRITERIA_KEYS = ["rating","communication","punctuality","teaching"] as const;
const CRITERIA_LABELS_ASCII: Record<string, string> = { rating: "Genel Puan", communication: "Iletisim", punctuality: "Dakiklik", teaching: "Ogretme Becerisi" };
function formatDateStr(date: Date): string { return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`; }

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (<View style={{ flexDirection: "row", alignItems: "center" }}>{[1,2,3,4,5].map((i) => (<Star key={i} size={size} color={i <= Math.round(rating) ? STAR_FILLED : STAR_EMPTY} fill={i <= Math.round(rating) ? STAR_FILLED : "transparent"} />))}</View>);
}

interface FeedbackItem { id: string; date: string; dateObj: Date; rating: number; communication: number; punctuality: number; teaching: number; comment: string; riderName: string; isAnonymous: boolean; }

export default function FeedbacksScreen() {
  const { user, userData } = useAuth();
  const { data: rawFeedbacks, loading } = useTrainerFeedbacks();
  const userMap = useUserMap();

  const trainerIds = useMemo(() => { const ids = new Set<string>(); if (user?.uid) ids.add(user.uid); if ((userData as any)?.id) ids.add((userData as any).id); return ids; }, [user?.uid, userData]);

  const feedbacks: FeedbackItem[] = useMemo(() => {
    return rawFeedbacks.filter((f) => trainerIds.has(f.trainerId as string)).map((f) => {
      const dateVal = toDate(f.date) || toDate(f.createdAt); const isAnonymous = (f.isAnonymous as boolean) || false; const riderId = (f.riderId as string) || "";
      return { id: f.id as string, date: dateVal ? formatDateStr(dateVal) : "", dateObj: dateVal || new Date(0), rating: (f.rating as number) || 0, communication: (f.communication as number) || 0, punctuality: (f.punctuality as number) || 0, teaching: (f.teaching as number) || 0, comment: (f.comment as string) || "", riderName: isAnonymous ? "Anonim" : userMap[riderId] || "Bilinmeyen", isAnonymous };
    }).sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
  }, [rawFeedbacks, trainerIds, userMap]);

  const averages = useMemo(() => {
    if (feedbacks.length === 0) return { rating: 0, communication: 0, punctuality: 0, teaching: 0 };
    const sum = feedbacks.reduce((acc, f) => ({ rating: acc.rating + f.rating, communication: acc.communication + f.communication, punctuality: acc.punctuality + f.punctuality, teaching: acc.teaching + f.teaching }), { rating: 0, communication: 0, punctuality: 0, teaching: 0 });
    const c = feedbacks.length;
    return { rating: Math.round((sum.rating / c) * 10) / 10, communication: Math.round((sum.communication / c) * 10) / 10, punctuality: Math.round((sum.punctuality / c) * 10) / 10, teaching: Math.round((sum.teaching / c) * 10) / 10 };
  }, [feedbacks]);

  if (loading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView style={{ flex: 1 }}>
        <View style={st.avgCard}>
          <View style={{ alignItems: "center", paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" }}>
            <Text style={{ fontSize: 12, color: "#6B7280", marginBottom: 4 }}>Genel Ortalama</Text>
            <Text style={{ fontSize: 30, fontWeight: "bold", color: PRIMARY }}>{averages.rating > 0 ? averages.rating.toFixed(1) : "-"}</Text>
            <View style={{ marginTop: 4 }}><StarRating rating={averages.rating} size={20} /></View>
            <Text style={{ fontSize: 12, color: "#9CA3AF", marginTop: 4 }}>{feedbacks.length} degerlendirme</Text>
          </View>
          <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
            {CRITERIA_KEYS.map((key) => { const avg = averages[key as keyof typeof averages]; return (
              <View key={key} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 }}>
                <Text style={{ fontSize: 12, color: "#4B5563", flex: 1 }}>{CRITERIA_LABELS_ASCII[key]}</Text>
                <View style={{ flexDirection: "row", alignItems: "center" }}><StarRating rating={avg} size={12} /><Text style={{ fontSize: 12, fontWeight: "600", color: "#374151", marginLeft: 8, width: 32, textAlign: "right" }}>{avg > 0 ? avg.toFixed(1) : "-"}</Text></View>
              </View>
            ); })}
          </View>
        </View>

        <View style={{ paddingHorizontal: 16, marginTop: 16 }}>
          <Text style={{ fontSize: 14, fontWeight: "600", color: "#374151", marginBottom: 12 }}>Geri Bildirimler</Text>
          {feedbacks.length === 0 ? <EmptyState icon={Star} title="Henuz geri bildirim yok" subtitle="Binicilerden gelen degerlendirmeler burada gorunecek." /> :
            feedbacks.map((feedback) => (
              <View key={feedback.id} style={st.fbCard}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}><User size={14} color={feedback.isAnonymous ? "#9CA3AF" : "#6B7280"} /><Text style={[st.fbRiderName, feedback.isAnonymous && { color: "#9CA3AF", fontStyle: "italic" }]}>{feedback.riderName}</Text></View>
                  <View style={{ flexDirection: "row", alignItems: "center" }}><Calendar size={12} color="#9CA3AF" /><Text style={{ fontSize: 12, color: "#9CA3AF", marginLeft: 4 }}>{feedback.date}</Text></View>
                </View>
                <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
                  {CRITERIA_KEYS.map((key) => { const value = feedback[key as keyof FeedbackItem] as number; return (
                    <View key={key} style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 4 }}><Text style={{ fontSize: 11, color: "#6B7280", flex: 1 }}>{CRITERIA_LABELS_ASCII[key]}</Text><StarRating rating={value} size={12} /></View>
                  ); })}
                </View>
                {feedback.comment ? (<View style={{ paddingHorizontal: 16, paddingBottom: 12, borderTopWidth: 1, borderTopColor: "#F3F4F6", paddingTop: 8 }}><View style={{ flexDirection: "row", alignItems: "flex-start" }}><MessageSquare size={13} color="#9CA3AF" /><Text style={{ fontSize: 12, color: "#4B5563", marginLeft: 6, flex: 1 }}>{feedback.comment}</Text></View></View>) : null}
              </View>
            ))}
        </View>
        <View style={{ height: 24 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  avgCard: { backgroundColor: "#FFFFFF", marginHorizontal: 16, marginTop: 16, borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", overflow: "hidden" },
  fbCard: { backgroundColor: "#FFFFFF", borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: "#E5E7EB", overflow: "hidden" },
  fbRiderName: { fontSize: 14, fontWeight: "600", marginLeft: 6, color: "#1F2937" },
});
