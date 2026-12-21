import React, { useMemo, useState } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, RefreshControl, StyleSheet, Modal, TextInput, Pressable, Switch } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CalendarCheck, BookOpen, Wallet, Award, Clock, MapPin, XCircle, Lock, ChevronDown, ChevronUp, X, Check, Users } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useAppointments, usePayments, useLessonPackages, useClubMutation, useHorses, useArenas, useSlotReservations } from "@/lib/hooks/use-club-data";
import { useHorseMap, useArenaMap, useUserMap } from "@/lib/hooks/use-entity-maps";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { StatusBadge } from "@/components/ui/status-badge";
import { APPOINTMENT_TYPE_LABELS, RIDER_LEVEL_LABELS, getAppointmentDisplayLabel, formatCurrency, SLOT_RESERVATION_STATUS_LABELS, generateTimeSlots } from "@benimkulubum/shared";
import type { AppointmentType, AppointmentStatus, RiderLevel, PaymentStatus, SlotReservationStatus } from "@benimkulubum/shared";

function formatDateShort(date: Date): string { const d = String(date.getDate()).padStart(2, "0"); const m = String(date.getMonth() + 1).padStart(2, "0"); return `${d}.${m}.${date.getFullYear()}`; }
function formatTimeStr(time: string): string { return time || "--:--"; }

const TYPE_COLORS_HEX: Record<string, { bg: string; text: string }> = {
  LESSON: { bg: "#DBEAFE", text: "#1E40AF" }, TRAINING: { bg: "#FFEDD5", text: "#9A3412" },
  FREE_RIDE: { bg: "#F3E8FF", text: "#7C3AED" }, OWNER_RIDE: { bg: "#DCFCE7", text: "#166534" },
  COMPETITION_PREP: { bg: "#FEE2E2", text: "#991B1B" },
};

const RESERVATION_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  PENDING: { bg: "#FEF9C3", text: "#854D0E" },
  APPROVED: { bg: "#DCFCE7", text: "#166534" },
  REJECTED: { bg: "#FEE2E2", text: "#991B1B" },
  CANCELLED: { bg: "#F3F4F6", text: "#6B7280" },
};

const TIME_SLOTS = generateTimeSlots("07:00", "20:30", 30);

export default function MemberHomeScreen() {
  const { user, userData } = useAuth();
  const { data: allAppointments, loading: loadingAppts } = useAppointments();
  const { data: allPayments, loading: loadingPayments } = usePayments();
  const { data: allPackages, loading: loadingPkgs } = useLessonPackages();
  const { data: allHorses } = useHorses();
  const { data: allArenas } = useArenas();
  const { data: allSlotReservations } = useSlotReservations();
  const { updateItem: updateAppointment } = useClubMutation("appointments");
  const { addItem: addSlotReservation } = useClubMutation("slotReservations");
  const horseMap = useHorseMap(); const arenaMap = useArenaMap(); const userMap = useUserMap();
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [showCancelled, setShowCancelled] = useState(false);

  // Slot reservation modal state
  const [slotModalVisible, setSlotModalVisible] = useState(false);
  const [slotDate, setSlotDate] = useState("");
  const [slotArenaId, setSlotArenaId] = useState("");
  const [slotStartTime, setSlotStartTime] = useState("");
  const [slotEndTime, setSlotEndTime] = useState("");
  const [slotCompanionCount, setSlotCompanionCount] = useState("0");
  const [slotSubmitting, setSlotSubmitting] = useState(false);
  const [showArenaDropdown, setShowArenaDropdown] = useState(false);
  const [showStartTimeDropdown, setShowStartTimeDropdown] = useState(false);
  const [showEndTimeDropdown, setShowEndTimeDropdown] = useState(false);

  const loading = loadingAppts || loadingPayments || loadingPkgs;

  // Check if user is a horse owner
  const myHorses = useMemo(() => {
    if (!user) return [];
    return allHorses.filter((h) => (h.ownerId as string) === user.uid);
  }, [allHorses, user]);
  const isHorseOwner = myHorses.length > 0;

  // Active arenas for picker
  const activeArenas = useMemo(() => {
    return allArenas.filter((a) => (a.isActive as boolean) !== false);
  }, [allArenas]);

  const myAppointments = useMemo(() => {
    if (!user) return [];
    return allAppointments.filter((a) => (a.riderId as string) === user.uid).map((a) => ({ id: a.id as string, type: (a.type as AppointmentType) || "LESSON", subType: (a.subType as AppointmentType) || undefined, status: (a.status as AppointmentStatus) || "PENDING", date: toDate(a.date), startTime: (a.startTime as string) || "", endTime: (a.endTime as string) || "", horseId: (a.horseId as string) || "", arenaId: (a.arenaId as string) || "", trainerId: (a.trainerId as string) || "", notes: (a.notes as string) || "", cancelledBy: (a.cancelledBy as string) || "", cancelReason: (a.cancelReason as string) || "" }));
  }, [allAppointments, user]);

  const upcomingAppointments = useMemo(() => {
    const now = new Date(); now.setHours(0, 0, 0, 0);
    return myAppointments.filter((a) => { if (a.status === "CANCELLED") return false; const d = a.date; return d && d >= now; }).sort((a, b) => { const da = a.date?.getTime() || 0; const db = b.date?.getTime() || 0; if (da !== db) return da - db; return a.startTime.localeCompare(b.startTime); });
  }, [myAppointments]);

  // Cancelled appointments
  const cancelledAppointments = useMemo(() => {
    return myAppointments.filter((a) => a.status === "CANCELLED").sort((a, b) => {
      const da = a.date?.getTime() || 0; const db = b.date?.getTime() || 0;
      return db - da;
    });
  }, [myAppointments]);

  // My slot reservations
  const myReservations = useMemo(() => {
    if (!user) return [];
    return allSlotReservations
      .filter((r) => (r.ownerId as string) === user.uid)
      .map((r) => ({
        id: r.id as string,
        date: (r.date as string) || "",
        startTime: (r.startTime as string) || "",
        endTime: (r.endTime as string) || "",
        arenaName: (r.arenaName as string) || "",
        horseName: (r.horseName as string) || "",
        companionCount: (r.companionCount as number) || 0,
        status: (r.status as SlotReservationStatus) || "PENDING",
        rejectionReason: (r.rejectionReason as string) || "",
      }))
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return a.startTime.localeCompare(b.startTime);
      });
  }, [allSlotReservations, user]);

  const nextLesson = upcomingAppointments[0] || null;
  const packageInfo = useMemo(() => { if (!user) return { remaining: 0, total: 0 }; const myPkgs = allPackages.filter((p) => (p.memberId as string) === user.uid && (p.isActive as boolean) === true); let remaining = 0; let total = 0; myPkgs.forEach((p) => { remaining += (p.remainingLessons as number) || 0; total += (p.totalLessons as number) || 0; }); return { remaining, total }; }, [allPackages, user]);
  const pendingPaymentSum = useMemo(() => { if (!user) return 0; return allPayments.filter((p) => ((p.memberId as string) === user.uid || (p.userId as string) === user.uid) && ((p.status as PaymentStatus) === "PENDING" || (p.status as PaymentStatus) === "OVERDUE" || (p.status as PaymentStatus) === "PARTIAL")).reduce((sum, p) => { const amount = (p.amount as number) || 0; const paid = (p.paidAmount as number) || 0; return sum + (amount - paid); }, 0); }, [allPayments, user]);
  const riderLevel = (userData as Record<string, unknown>)?.riderLevel as RiderLevel | undefined;

  const handleCancel = (appointmentId: string) => {
    Alert.alert("Randevu Iptali", "Bu randevuyu iptal etmek istediginize emin misiniz?", [
      { text: "Vazgec", style: "cancel" },
      { text: "Iptal Et", style: "destructive", onPress: async () => { setCancellingId(appointmentId); try { await updateAppointment(appointmentId, { status: "CANCELLED", cancelledBy: user?.uid || "", cancelledAt: new Date(), cancelReason: "Uye tarafindan iptal edildi" }); } catch { Alert.alert("Hata", "Randevu iptal edilemedi."); } finally { setCancellingId(null); } } },
    ]);
  };

  const resetSlotModal = () => {
    setSlotDate("");
    setSlotArenaId("");
    setSlotStartTime("");
    setSlotEndTime("");
    setSlotCompanionCount("0");
    setShowArenaDropdown(false);
    setShowStartTimeDropdown(false);
    setShowEndTimeDropdown(false);
  };

  const handleSlotSubmit = async () => {
    if (!slotDate || !slotArenaId || !slotStartTime || !slotEndTime) {
      Alert.alert("Hata", "Lutfen tum alanlari doldurun.");
      return;
    }
    // Validate date format DD.MM.YYYY
    const dateParts = slotDate.split(".");
    if (dateParts.length !== 3 || dateParts[0].length !== 2 || dateParts[1].length !== 2 || dateParts[2].length !== 4) {
      Alert.alert("Hata", "Tarih formati GG.AA.YYYY olmalidir.");
      return;
    }
    const dateStr = `${dateParts[2]}-${dateParts[1]}-${dateParts[0]}`;

    if (slotStartTime >= slotEndTime) {
      Alert.alert("Hata", "Bitis saati baslangic saatinden sonra olmalidir.");
      return;
    }

    const firstHorse = myHorses[0];
    if (!firstHorse) {
      Alert.alert("Hata", "Ata sahip degilsiniz.");
      return;
    }

    const arenaObj = activeArenas.find((a) => (a.id as string) === slotArenaId);
    const companionNum = parseInt(slotCompanionCount, 10) || 0;

    setSlotSubmitting(true);
    try {
      await addSlotReservation({
        ownerId: user?.uid || "",
        ownerName: userData?.displayName || "",
        horseId: (firstHorse.id as string) || "",
        horseName: (firstHorse.name as string) || (firstHorse.displayName as string) || "",
        arenaId: slotArenaId,
        arenaName: (arenaObj?.name as string) || "",
        date: dateStr,
        startTime: slotStartTime,
        endTime: slotEndTime,
        companionCount: companionNum,
        status: "PENDING",
      });
      Alert.alert("Basarili", "Saat kapatma talebiniz gonderildi.");
      setSlotModalVisible(false);
      resetSlotModal();
    } catch {
      Alert.alert("Hata", "Talep gonderilemedi.");
    } finally {
      setSlotSubmitting(false);
    }
  };

  const onRefresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1000); };
  if (loading) return <LoadingScreen />;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <View style={st.section}>
          <View style={st.headerRow}>
            <Text style={st.greeting}>Hos Geldiniz, {userData?.displayName || "Uye"}</Text>
            {isHorseOwner && (
              <TouchableOpacity style={st.slotBtn} onPress={() => setSlotModalVisible(true)}>
                <Lock size={14} color="#FFFFFF" />
                <Text style={st.slotBtnText}>Saat Kapat</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={st.cardsRow}>
            <View style={st.summaryCard}><View style={st.cardIconRow}><CalendarCheck size={18} color="#1B4F72" /><Text style={st.cardLabel}>Yaklasan Ders</Text></View><Text style={st.cardValue} numberOfLines={1}>{nextLesson && nextLesson.date ? `${formatDateShort(nextLesson.date)} ${formatTimeStr(nextLesson.startTime)}` : "Randevu yok"}</Text></View>
            <View style={st.summaryCard}><View style={st.cardIconRow}><BookOpen size={18} color="#1B4F72" /><Text style={st.cardLabel}>Kalan Ders Hakki</Text></View><Text style={st.cardValue}>{packageInfo.remaining} / {packageInfo.total}</Text></View>
            <View style={st.summaryCard}><View style={st.cardIconRow}><Wallet size={18} color={pendingPaymentSum > 0 ? "#DC2626" : "#1B4F72"} /><Text style={st.cardLabel}>Odenmemis Tutar</Text></View><Text style={[st.cardValue, pendingPaymentSum > 0 && { color: "#DC2626" }]}>{formatCurrency(pendingPaymentSum)}</Text></View>
            <View style={st.summaryCard}><View style={st.cardIconRow}><Award size={18} color="#1B4F72" /><Text style={st.cardLabel}>Seviye</Text></View><Text style={st.cardValue}>{riderLevel ? RIDER_LEVEL_LABELS[riderLevel] || riderLevel : "Belirtilmemis"}</Text></View>
          </View>
        </View>

        <View style={st.section}>
          <Text style={st.sectionTitle}>Yaklasan Randevular</Text>
          {upcomingAppointments.length === 0 ? (
            <View style={st.emptyCard}><CalendarCheck size={36} color="#9CA3AF" /><Text style={st.emptyText}>Yaklasan randevunuz bulunmuyor.</Text></View>
          ) : upcomingAppointments.map((apt) => {
            const typeColors = TYPE_COLORS_HEX[apt.type] || { bg: "#F3F4F6", text: "#1F2937" };
            const typeLabel = apt.subType ? getAppointmentDisplayLabel(apt.type, apt.subType) : APPOINTMENT_TYPE_LABELS[apt.type] || apt.type;
            const canCancel = apt.status === "PENDING" || apt.status === "CONFIRMED";
            return (
              <View key={apt.id} style={st.aptCard}>
                <View style={st.aptTopRow}><View style={{ flexDirection: "row", alignItems: "center" }}><Clock size={14} color="#6B7280" /><Text style={st.aptTime}>{apt.date ? formatDateShort(apt.date) : "--"} {formatTimeStr(apt.startTime)}{apt.endTime ? ` - ${apt.endTime}` : ""}</Text></View><StatusBadge status={apt.status} /></View>
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}><View style={[st.typeBadge, { backgroundColor: typeColors.bg }]}><Text style={[st.typeBadgeText, { color: typeColors.text }]}>{typeLabel}</Text></View></View>
                <View style={st.detailsRow}>
                  {apt.horseId ? <View style={{ flexDirection: "row", alignItems: "center" }}><Text style={st.detailLabel}>At: </Text><Text style={st.detailValue}>{horseMap[apt.horseId] || "-"}</Text></View> : null}
                  {apt.arenaId ? <View style={{ flexDirection: "row", alignItems: "center" }}><MapPin size={12} color="#6B7280" /><Text style={[st.detailValue, { marginLeft: 2 }]}>{arenaMap[apt.arenaId] || "-"}</Text></View> : null}
                  {apt.trainerId ? <View style={{ flexDirection: "row", alignItems: "center" }}><Text style={st.detailLabel}>Antrenor: </Text><Text style={st.detailValue}>{userMap[apt.trainerId] || "-"}</Text></View> : null}
                </View>
                {canCancel && (
                  <TouchableOpacity style={st.cancelBtn} onPress={() => handleCancel(apt.id)} disabled={cancellingId === apt.id}>
                    <XCircle size={16} color="#DC2626" /><Text style={st.cancelText}>{cancellingId === apt.id ? "Iptal ediliyor..." : "Iptal Et"}</Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          })}
        </View>

        {/* Cancelled appointments toggle */}
        {cancelledAppointments.length > 0 && (
          <View style={st.section}>
            <Pressable style={st.cancelledToggle} onPress={() => setShowCancelled(!showCancelled)}>
              <XCircle size={16} color="#991B1B" />
              <Text style={st.cancelledToggleText}>Iptal edilenleri goster ({cancelledAppointments.length})</Text>
              {showCancelled ? <ChevronUp size={16} color="#991B1B" /> : <ChevronDown size={16} color="#991B1B" />}
            </Pressable>
            {showCancelled && cancelledAppointments.map((apt) => {
              const typeColors = TYPE_COLORS_HEX[apt.type] || { bg: "#F3F4F6", text: "#1F2937" };
              const typeLabel = apt.subType ? getAppointmentDisplayLabel(apt.type, apt.subType) : APPOINTMENT_TYPE_LABELS[apt.type] || apt.type;
              const cancelledByText = apt.cancelledBy === user?.uid ? "Sizin tarafinizdan" : "Yonetici tarafindan";
              return (
                <View key={apt.id} style={st.cancelledCard}>
                  <View style={st.aptTopRow}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Clock size={14} color="#9CA3AF" />
                      <Text style={st.cancelledTime}>{apt.date ? formatDateShort(apt.date) : "--"} {formatTimeStr(apt.startTime)}{apt.endTime ? ` - ${apt.endTime}` : ""}</Text>
                    </View>
                    <StatusBadge status={apt.status} />
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }}>
                    <View style={[st.typeBadge, { backgroundColor: typeColors.bg, opacity: 0.6 }]}>
                      <Text style={[st.typeBadgeText, { color: typeColors.text }]}>{typeLabel}</Text>
                    </View>
                  </View>
                  <View style={st.detailsRow}>
                    {apt.horseId ? <View style={{ flexDirection: "row", alignItems: "center" }}><Text style={st.detailLabel}>At: </Text><Text style={st.detailValue}>{horseMap[apt.horseId] || "-"}</Text></View> : null}
                    {apt.arenaId ? <View style={{ flexDirection: "row", alignItems: "center" }}><MapPin size={12} color="#9CA3AF" /><Text style={[st.detailValue, { marginLeft: 2 }]}>{arenaMap[apt.arenaId] || "-"}</Text></View> : null}
                  </View>
                  <View style={st.cancelInfoRow}>
                    <Text style={st.cancelInfoLabel}>Iptal eden: </Text>
                    <Text style={st.cancelInfoValue}>{cancelledByText}</Text>
                  </View>
                  {apt.cancelReason ? (
                    <View style={st.cancelReasonRow}>
                      <Text style={st.cancelInfoLabel}>Sebep: </Text>
                      <Text style={st.cancelInfoValue}>{apt.cancelReason}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}

        {/* Slot reservations section (horse owners only) */}
        {isHorseOwner && myReservations.length > 0 && (
          <View style={st.section}>
            <Text style={st.sectionTitle}>Kapatma Taleplerim</Text>
            {myReservations.map((res) => {
              const statusColors = RESERVATION_STATUS_COLORS[res.status] || { bg: "#F3F4F6", text: "#6B7280" };
              const statusLabel = SLOT_RESERVATION_STATUS_LABELS[res.status] || res.status;
              return (
                <View key={res.id} style={st.reservationCard}>
                  <View style={st.aptTopRow}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Lock size={14} color="#1B4F72" />
                      <Text style={st.aptTime}>{res.date ? res.date.split("-").reverse().join(".") : "--"}</Text>
                    </View>
                    <View style={[st.resBadge, { backgroundColor: statusColors.bg }]}>
                      <Text style={[st.resBadgeText, { color: statusColors.text }]}>{statusLabel}</Text>
                    </View>
                  </View>
                  <View style={st.detailsRow}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Clock size={12} color="#6B7280" />
                      <Text style={[st.detailValue, { marginLeft: 4 }]}>{res.startTime} - {res.endTime}</Text>
                    </View>
                    {res.arenaName ? (
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <MapPin size={12} color="#6B7280" />
                        <Text style={[st.detailValue, { marginLeft: 2 }]}>{res.arenaName}</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 4 }}>
                    <Users size={12} color="#6B7280" />
                    <Text style={[st.detailValue, { marginLeft: 4 }]}>{res.companionCount === 0 ? "Ozel (tek basina)" : `+${res.companionCount} kisi`}</Text>
                  </View>
                  {res.status === "REJECTED" && res.rejectionReason ? (
                    <View style={st.cancelReasonRow}>
                      <Text style={st.cancelInfoLabel}>Red sebebi: </Text>
                      <Text style={st.cancelInfoValue}>{res.rejectionReason}</Text>
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Slot Reservation Modal */}
      <Modal visible={slotModalVisible} animationType="slide" transparent>
        <View style={st.modalOverlay}>
          <View style={st.modalContent}>
            <View style={st.modalHeader}>
              <Text style={st.modalTitle}>Saat Kapat</Text>
              <TouchableOpacity onPress={() => { setSlotModalVisible(false); resetSlotModal(); }}>
                <X size={24} color="#374151" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 16 }}>
              {/* Date input */}
              <Text style={st.fieldLabel}>Tarih (GG.AA.YYYY)</Text>
              <TextInput
                style={st.textInput}
                placeholder="25.03.2026"
                placeholderTextColor="#9CA3AF"
                value={slotDate}
                onChangeText={setSlotDate}
                keyboardType="numbers-and-punctuation"
              />

              {/* Arena selector */}
              <Text style={st.fieldLabel}>Manej</Text>
              <Pressable style={st.dropdownTrigger} onPress={() => { setShowArenaDropdown(!showArenaDropdown); setShowStartTimeDropdown(false); setShowEndTimeDropdown(false); }}>
                <Text style={slotArenaId ? st.dropdownTriggerText : st.dropdownPlaceholder}>
                  {slotArenaId ? (activeArenas.find((a) => (a.id as string) === slotArenaId)?.name as string || "Sec") : "Manej secin"}
                </Text>
                <ChevronDown size={16} color="#6B7280" />
              </Pressable>
              {showArenaDropdown && (
                <View style={st.dropdownList}>
                  {activeArenas.map((arena) => (
                    <TouchableOpacity
                      key={arena.id as string}
                      style={[st.dropdownItem, slotArenaId === (arena.id as string) && st.dropdownItemSelected]}
                      onPress={() => { setSlotArenaId(arena.id as string); setShowArenaDropdown(false); }}
                    >
                      <Text style={[st.dropdownItemText, slotArenaId === (arena.id as string) && st.dropdownItemTextSelected]}>{arena.name as string}</Text>
                      {slotArenaId === (arena.id as string) && <Check size={14} color="#1B4F72" />}
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Start time selector */}
              <Text style={st.fieldLabel}>Baslangic Saati</Text>
              <Pressable style={st.dropdownTrigger} onPress={() => { setShowStartTimeDropdown(!showStartTimeDropdown); setShowArenaDropdown(false); setShowEndTimeDropdown(false); }}>
                <Text style={slotStartTime ? st.dropdownTriggerText : st.dropdownPlaceholder}>
                  {slotStartTime || "Saat secin"}
                </Text>
                <ChevronDown size={16} color="#6B7280" />
              </Pressable>
              {showStartTimeDropdown && (
                <View style={st.dropdownList}>
                  <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                    {TIME_SLOTS.map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={[st.dropdownItem, slotStartTime === t && st.dropdownItemSelected]}
                        onPress={() => { setSlotStartTime(t); setShowStartTimeDropdown(false); }}
                      >
                        <Text style={[st.dropdownItemText, slotStartTime === t && st.dropdownItemTextSelected]}>{t}</Text>
                        {slotStartTime === t && <Check size={14} color="#1B4F72" />}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* End time selector */}
              <Text style={st.fieldLabel}>Bitis Saati</Text>
              <Pressable style={st.dropdownTrigger} onPress={() => { setShowEndTimeDropdown(!showEndTimeDropdown); setShowArenaDropdown(false); setShowStartTimeDropdown(false); }}>
                <Text style={slotEndTime ? st.dropdownTriggerText : st.dropdownPlaceholder}>
                  {slotEndTime || "Saat secin"}
                </Text>
                <ChevronDown size={16} color="#6B7280" />
              </Pressable>
              {showEndTimeDropdown && (
                <View style={st.dropdownList}>
                  <ScrollView style={{ maxHeight: 200 }} nestedScrollEnabled>
                    {TIME_SLOTS.filter((t) => !slotStartTime || t > slotStartTime).map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={[st.dropdownItem, slotEndTime === t && st.dropdownItemSelected]}
                        onPress={() => { setSlotEndTime(t); setShowEndTimeDropdown(false); }}
                      >
                        <Text style={[st.dropdownItemText, slotEndTime === t && st.dropdownItemTextSelected]}>{t}</Text>
                        {slotEndTime === t && <Check size={14} color="#1B4F72" />}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Companion count */}
              <Text style={st.fieldLabel}>Yaninizda kac kisi? (0 = ozel)</Text>
              <TextInput
                style={st.textInput}
                placeholder="0"
                placeholderTextColor="#9CA3AF"
                value={slotCompanionCount}
                onChangeText={setSlotCompanionCount}
                keyboardType="number-pad"
              />

              {/* Submit button */}
              <TouchableOpacity style={st.submitBtn} onPress={handleSlotSubmit} disabled={slotSubmitting}>
                <Text style={st.submitBtnText}>{slotSubmitting ? "Gonderiliyor..." : "Talep Gonder"}</Text>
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
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  greeting: { fontSize: 18, fontWeight: "bold", color: "#1F2937", flex: 1 },
  slotBtn: { flexDirection: "row", alignItems: "center", backgroundColor: "#1B4F72", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, gap: 6 },
  slotBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "600" },
  cardsRow: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  summaryCard: { flex: 1, minWidth: "46%" as any, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1, borderWidth: 1, borderColor: "#F3F4F6" },
  cardIconRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  cardLabel: { fontSize: 12, color: "#6B7280", marginLeft: 6 },
  cardValue: { fontSize: 14, fontWeight: "600", color: "#1F2937" },
  sectionTitle: { fontSize: 16, fontWeight: "bold", color: "#1F2937", marginBottom: 12 },
  emptyCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 24, alignItems: "center", borderWidth: 1, borderColor: "#F3F4F6" },
  emptyText: { color: "#6B7280", marginTop: 8, textAlign: "center", fontSize: 14 },
  aptCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#F3F4F6", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  aptTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  aptTime: { fontSize: 14, fontWeight: "500", color: "#374151", marginLeft: 4 },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 },
  typeBadgeText: { fontSize: 12, fontWeight: "600" },
  detailsRow: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4 },
  detailLabel: { fontSize: 12, color: "#6B7280" },
  detailValue: { fontSize: 12, fontWeight: "500", color: "#374151" },
  cancelBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: "#FECACA", backgroundColor: "#FEF2F2" },
  cancelText: { color: "#DC2626", fontSize: 14, fontWeight: "500", marginLeft: 6 },

  // Cancelled appointments styles
  cancelledToggle: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 12, backgroundColor: "#FEF2F2", borderRadius: 8, gap: 8, marginBottom: 12 },
  cancelledToggleText: { fontSize: 14, fontWeight: "500", color: "#991B1B", flex: 1 },
  cancelledCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#FECACA", opacity: 0.85 },
  cancelledTime: { fontSize: 14, fontWeight: "500", color: "#9CA3AF", marginLeft: 4, textDecorationLine: "line-through" },
  cancelInfoRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  cancelReasonRow: { flexDirection: "row", alignItems: "flex-start", marginTop: 4 },
  cancelInfoLabel: { fontSize: 12, color: "#991B1B", fontWeight: "500" },
  cancelInfoValue: { fontSize: 12, color: "#6B7280", flex: 1 },

  // Slot reservation card
  reservationCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#E5E7EB", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  resBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 },
  resBadgeText: { fontSize: 12, fontWeight: "600" },

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: "#FFFFFF", borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingBottom: 32, maxHeight: "85%" as any },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: "#F3F4F6", marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: "bold", color: "#1F2937" },
  fieldLabel: { fontSize: 14, fontWeight: "500", color: "#374151", marginBottom: 6, marginTop: 12 },
  textInput: { borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: "#1F2937", backgroundColor: "#FFFFFF" },
  dropdownTrigger: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderWidth: 1, borderColor: "#D1D5DB", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFFFF" },
  dropdownTriggerText: { fontSize: 14, color: "#1F2937" },
  dropdownPlaceholder: { fontSize: 14, color: "#9CA3AF" },
  dropdownList: { borderWidth: 1, borderColor: "#E5E7EB", borderRadius: 8, marginTop: 4, backgroundColor: "#FFFFFF", overflow: "hidden" },
  dropdownItem: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  dropdownItemSelected: { backgroundColor: "#EBF5FB" },
  dropdownItemText: { fontSize: 14, color: "#374151" },
  dropdownItemTextSelected: { color: "#1B4F72", fontWeight: "600" },
  submitBtn: { backgroundColor: "#1B4F72", borderRadius: 8, paddingVertical: 14, alignItems: "center", marginTop: 20 },
  submitBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },
});
