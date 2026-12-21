import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, Alert, ActivityIndicator, StyleSheet, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CalendarDays, Calendar, Hexagon, ChevronLeft, ChevronRight, Clock, CheckCircle, MapPin, GraduationCap, AlertTriangle } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import { useAppointments, useHorses, useArenas, useClubUsers, useClubMutation, useClubDoc } from "@/lib/hooks/use-club-data";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { MEMBER_SELECTABLE_TYPES, APPOINTMENT_TYPE_LABELS, RIDER_LEVEL_LABELS, LEVEL_COMPATIBILITY_LABELS, generateTimeSlots, checkLevelCompatibility, WIZARD_START_MODE_LABELS, DEFAULT_APPOINTMENT_SETTINGS } from "@benimkulubum/shared";
import type { AppointmentType, RiderLevel, LevelCompatibility, WizardStartMode } from "@benimkulubum/shared";

const PRIMARY = "#1B4F72";

type StepId = "mode" | "datetime" | "horse" | "trainer" | "confirm";

const STEP_LABELS: Record<StepId, string> = {
  mode: "Mod",
  datetime: "Tarih / Saat",
  horse: "At Secimi",
  trainer: "Antrenor / Tur",
  confirm: "Onay",
};

const STEP_CONFIGS: Record<WizardStartMode, StepId[]> = {
  DATE_FIRST: ["mode", "datetime", "horse", "trainer", "confirm"],
  HORSE_FIRST: ["mode", "horse", "datetime", "trainer", "confirm"],
  TRAINER_FIRST: ["mode", "trainer", "datetime", "horse", "confirm"],
};

const MODE_CARDS: { mode: WizardStartMode; icon: "calendar" | "hexagon" | "graduationCap"; subtitle: string }[] = [
  { mode: "DATE_FIRST", icon: "calendar", subtitle: "Once tarih ve saat secin" },
  { mode: "HORSE_FIRST", icon: "hexagon", subtitle: "Once at secin, sonra tarih" },
  { mode: "TRAINER_FIRST", icon: "graduationCap", subtitle: "Once antrenor secin" },
];

const TURKISH_MONTHS = ["Ocak","Subat","Mart","Nisan","Mayis","Haziran","Temmuz","Agustos","Eylul","Ekim","Kasim","Aralik"];
const TURKISH_DAYS_SHORT = ["Paz","Pzt","Sal","Car","Per","Cum","Cmt"];
const TIME_SLOTS = generateTimeSlots();

const LEVEL_BADGE_HEX: Record<string, { bg: string; text: string }> = { BEGINNER: { bg: "#DCFCE7", text: "#166534" }, INTERMEDIATE: { bg: "#DBEAFE", text: "#1E40AF" }, ADVANCED: { bg: "#F3E8FF", text: "#7C3AED" } };
const COMPAT_HEX: Record<LevelCompatibility, { bg: string; text: string }> = { COMPATIBLE: { bg: "#F0FDF4", text: "#15803D" }, CONDITIONAL: { bg: "#FEFCE8", text: "#A16207" }, INCOMPATIBLE: { bg: "#FEF2F2", text: "#B91C1C" } };

function getDaysInMonth(y: number, m: number): number { return new Date(y, m + 1, 0).getDate(); }
function getFirstDayOfMonth(y: number, m: number): number { const d = new Date(y, m, 1).getDay(); return d === 0 ? 6 : d - 1; }
function isSameDay(a: Date, b: Date): boolean { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function formatDateStr(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }
function formatDateShort(d: Date): string { return `${d.getDate()} ${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`; }
function addMinutesToTime(time: string, minutes: number): string { const [h, m] = time.split(":").map(Number); const total = h * 60 + m + minutes; return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`; }

function ModeIcon({ icon, color, size }: { icon: "calendar" | "hexagon" | "graduationCap"; color: string; size: number }) {
  if (icon === "calendar") return <Calendar size={size} color={color} />;
  if (icon === "hexagon") return <Hexagon size={size} color={color} />;
  return <GraduationCap size={size} color={color} />;
}

export default function BookingScreen() {
  const { user, userData } = useAuth();
  const { data: rawAppointments, loading: loadAppts } = useAppointments();
  const { data: rawHorses, loading: loadHorses } = useHorses();
  const { data: rawArenas, loading: loadArenas } = useArenas();
  const { data: rawUsers, loading: loadUsers } = useClubUsers();
  const { addItem: addAppointment } = useClubMutation("appointments");
  const { data: clubDoc } = useClubDoc();

  const ownerPriorityWindow = useMemo(() => {
    const settings = (clubDoc as Record<string, unknown>)?.settings as Record<string, unknown> | undefined;
    const start = (settings?.ownerPriorityStart as string) || DEFAULT_APPOINTMENT_SETTINGS.ownerPriorityStart;
    const end = (settings?.ownerPriorityEnd as string) || DEFAULT_APPOINTMENT_SETTINGS.ownerPriorityEnd;
    return { start, end };
  }, [clubDoc]);

  const [wizardMode, setWizardMode] = useState<WizardStartMode>("DATE_FIRST");
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const today = new Date();
  const [calYear, setCalYear] = useState(today.getFullYear());
  const [calMonth, setCalMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [selectedArenaId, setSelectedArenaId] = useState<string | null>(null);
  const [duration, setDuration] = useState(60);
  const [selectedHorseId, setSelectedHorseId] = useState<string | null>(null);
  const [selectedTrainerId, setSelectedTrainerId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<AppointmentType>("LESSON");

  const activeSteps = STEP_CONFIGS[wizardMode];
  const currentStepId = activeSteps[step];
  const visibleSteps = activeSteps.slice(1); // Steps shown in indicator (exclude "mode")

  const loading = loadAppts || loadHorses || loadArenas || loadUsers;
  const riderLevel = ((userData as Record<string, unknown>)?.riderLevel as RiderLevel) || "BEGINNER";

  const arenas = useMemo(() => rawArenas.filter((a) => (a.isActive as boolean) !== false).map((a) => ({ id: a.id as string, name: (a.name as string) || "", type: (a.type as string) || "" })), [rawArenas]);
  const horses = useMemo(() => rawHorses.filter((h) => (h.isActive as boolean) !== false).map((h) => ({ id: h.id as string, name: (h.name as string) || "", breed: (h.breed as string) || "", level: ((h.level as string) || "BEGINNER") as RiderLevel, ownerId: (h.ownerId as string) || "" })), [rawHorses]);
  const trainers = useMemo(() => rawUsers.filter((u) => (u.role as string) === "TRAINER").map((u) => ({ id: u.id as string, name: (u.displayName as string) || `${(u.firstName as string) || ""} ${(u.lastName as string) || ""}`.trim() || "" })), [rawUsers]);
  const existingAppointments = useMemo(() => rawAppointments.filter((a) => (a.status as string) !== "CANCELLED").map((a) => ({ date: formatDateStr(toDate(a.date) || new Date()), startTime: (a.startTime as string) || "", endTime: (a.endTime as string) || "", arenaId: (a.arenaId as string) || "", horseId: (a.horseId as string) || "", trainerId: (a.trainerId as string) || "" })), [rawAppointments]);
  const occupiedSlots = useMemo(() => { if (!selectedDate || !selectedArenaId) return new Set<string>(); const dateStr = formatDateStr(selectedDate); const slots = new Set<string>(); existingAppointments.forEach((a) => { if (a.date === dateStr && a.arenaId === selectedArenaId) slots.add(a.startTime); }); return slots; }, [existingAppointments, selectedDate, selectedArenaId]);
  const isInOwnerWindow = useMemo(() => {
    if (!selectedTime) return false;
    const slotEnd = addMinutesToTime(selectedTime, duration);
    return selectedTime < ownerPriorityWindow.end && slotEnd > ownerPriorityWindow.start;
  }, [selectedTime, duration, ownerPriorityWindow]);

  const filteredHorses = useMemo(() => {
    const baseHorses = selectedDate && selectedTime ? (() => {
      const dateStr = formatDateStr(selectedDate);
      const busyHorseIds = new Set<string>();
      existingAppointments.forEach((a) => { if (a.date === dateStr && a.startTime === selectedTime) busyHorseIds.add(a.horseId); });
      return horses.filter((h) => !busyHorseIds.has(h.id));
    })() : horses;

    return baseHorses
      .filter((h) => {
        // Filter out INCOMPATIBLE
        if (checkLevelCompatibility(riderLevel, h.level) === "INCOMPATIBLE") return false;
        // In owner priority window, hide horses owned by OTHER owners (not club horses, not user's own)
        if (isInOwnerWindow && h.ownerId && h.ownerId !== user?.uid) return false;
        return true;
      })
      .sort((a, b) => {
        // Owner's horses first
        const aOwned = a.ownerId === user?.uid ? 0 : 1;
        const bOwned = b.ownerId === user?.uid ? 0 : 1;
        if (aOwned !== bOwned) return aOwned - bOwned;
        // Then by compatibility
        const compatOrder: Record<string, number> = { COMPATIBLE: 0, CONDITIONAL: 1 };
        const aCompat = compatOrder[checkLevelCompatibility(riderLevel, a.level)] ?? 2;
        const bCompat = compatOrder[checkLevelCompatibility(riderLevel, b.level)] ?? 2;
        return aCompat - bCompat;
      });
  }, [horses, selectedDate, selectedTime, existingAppointments, riderLevel, isInOwnerWindow, user?.uid]);

  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay = getFirstDayOfMonth(calYear, calMonth);
  const goPrevMonth = () => { if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else setCalMonth(calMonth - 1); };
  const goNextMonth = () => { if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else setCalMonth(calMonth + 1); };

  const canGoNext = (): boolean => {
    if (currentStepId === "mode") return true;
    if (currentStepId === "datetime") return !!selectedDate && !!selectedTime && !!selectedArenaId;
    if (currentStepId === "horse") return !!selectedHorseId;
    if (currentStepId === "trainer") return !!selectedType;
    return false;
  };
  const isLastStep = currentStepId === "confirm";
  const goNext = () => { if (!isLastStep && canGoNext()) setStep(step + 1); };
  const goBack = () => { if (step > 0) setStep(step - 1); };
  const resetWizard = () => { setStep(0); setWizardMode("DATE_FIRST"); setSelectedDate(null); setSelectedTime(null); setSelectedArenaId(null); setSelectedHorseId(null); setSelectedTrainerId(null); setSelectedType("LESSON"); setDuration(60); };

  const selectMode = (mode: WizardStartMode) => {
    setWizardMode(mode);
    setSelectedDate(null);
    setSelectedTime(null);
    setSelectedArenaId(null);
    setSelectedHorseId(null);
    setSelectedTrainerId(null);
    setSelectedType("LESSON");
    setDuration(60);
    setStep(1);
  };

  const handleSubmit = async () => {
    if (!selectedDate || !selectedTime || !selectedArenaId || !selectedHorseId || !user) return;
    setSubmitting(true);
    try {
      const endTime = addMinutesToTime(selectedTime, duration);
      const selectedHorse = horses.find((h) => h.id === selectedHorseId);
      const needsOwnerApproval = !!(selectedHorse?.ownerId && selectedHorse.ownerId !== user.uid);
      const appointmentStatus = needsOwnerApproval ? "PENDING_OWNER_APPROVAL" : "PENDING";
      await addAppointment({
        type: selectedType,
        status: appointmentStatus,
        ...(needsOwnerApproval ? { ownerApprovalStatus: "PENDING" } : {}),
        date: selectedDate,
        startTime: selectedTime,
        endTime,
        durationMinutes: duration,
        arenaId: selectedArenaId,
        horseId: selectedHorseId,
        riderId: user.uid,
        trainerId: selectedTrainerId || "",
        clubId: userData?.clubId || "",
      });
      Alert.alert(
        "Basarili",
        needsOwnerApproval
          ? "Randevu talebiniz olusturuldu. At sahibinin onayi bekleniyor."
          : "Randevu talebiniz olusturuldu.",
        [{ text: "Tamam", onPress: resetWizard }]
      );
    } catch { Alert.alert("Hata", "Randevu olusturulamadi."); } finally { setSubmitting(false); }
  };

  if (loading) return <LoadingScreen />;
  const selectedHorseName = horses.find((h) => h.id === selectedHorseId)?.name || "-";
  const selectedArenaName = arenas.find((a) => a.id === selectedArenaId)?.name || "-";
  const selectedTrainerName = trainers.find((t) => t.id === selectedTrainerId)?.name || "Secilmedi";

  // Step indicator index (0-based within visible steps, -1 when on mode step)
  const visibleStepIndex = step - 1;

  return (
    <SafeAreaView style={st.container} edges={["bottom"]}>
      {/* Step Indicator - only show when past mode selection */}
      {currentStepId !== "mode" && (
        <View style={st.stepBar}>
          <View style={st.stepRow}>
            {visibleSteps.map((sid, i) => {
              const isActive = i === visibleStepIndex;
              const isCompleted = i < visibleStepIndex;
              return (
                <View key={sid} style={st.stepItem}>
                  <View style={[st.stepCircle, { backgroundColor: isActive ? PRIMARY : isCompleted ? "#22C55E" : "#E5E7EB" }]}>
                    {isCompleted ? <CheckCircle size={16} color="#fff" /> : <Text style={[st.stepNum, { color: isActive ? "#FFFFFF" : "#6B7280" }]}>{i + 1}</Text>}
                  </View>
                  <Text style={[st.stepLabel, isActive && { color: PRIMARY, fontWeight: "600" }]} numberOfLines={1}>{STEP_LABELS[sid]}</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 100 }} keyboardShouldPersistTaps="handled">
        {/* Mode Selection */}
        {currentStepId === "mode" && (
          <View style={st.section}>
            <Text style={st.modeTitle}>Randevu Olustur</Text>
            <Text style={st.modeSubtitle}>Nasil baslamak istersiniz?</Text>
            {MODE_CARDS.map((card) => {
              const isSelected = wizardMode === card.mode;
              return (
                <Pressable
                  key={card.mode}
                  style={[st.modeCard, isSelected && st.modeCardSelected]}
                  onPress={() => selectMode(card.mode)}
                >
                  <View style={[st.modeIconContainer, isSelected && st.modeIconContainerSelected]}>
                    <ModeIcon icon={card.icon} color={isSelected ? "#FFFFFF" : PRIMARY} size={28} />
                  </View>
                  <View style={st.modeCardContent}>
                    <Text style={[st.modeCardTitle, isSelected && st.modeCardTitleSelected]}>
                      {WIZARD_START_MODE_LABELS[card.mode]}
                    </Text>
                    <Text style={[st.modeCardSubtitle, isSelected && st.modeCardSubtitleSelected]}>
                      {card.subtitle}
                    </Text>
                  </View>
                  <ChevronRight size={20} color={isSelected ? PRIMARY : "#D1D5DB"} />
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Date/Time Step */}
        {currentStepId === "datetime" && (
          <View style={st.section}>
            <View style={st.calHeader}><TouchableOpacity onPress={goPrevMonth} style={{ padding: 8 }}><ChevronLeft size={20} color={PRIMARY} /></TouchableOpacity><Text style={st.calTitle}>{TURKISH_MONTHS[calMonth]} {calYear}</Text><TouchableOpacity onPress={goNextMonth} style={{ padding: 8 }}><ChevronRight size={20} color={PRIMARY} /></TouchableOpacity></View>
            <View style={st.dayHeaderRow}>{TURKISH_DAYS_SHORT.slice(1).concat(TURKISH_DAYS_SHORT.slice(0, 1)).map((d) => (<View key={d} style={st.dayHeaderCell}><Text style={st.dayHeaderText}>{d}</Text></View>))}</View>
            <View style={st.calGrid}>
              {Array.from({ length: firstDay }).map((_, i) => <View key={`e-${i}`} style={st.calCell} />)}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const dayNum = i + 1; const cellDate = new Date(calYear, calMonth, dayNum);
                const isPast = cellDate < new Date(today.getFullYear(), today.getMonth(), today.getDate());
                const isSelected = selectedDate !== null && isSameDay(cellDate, selectedDate);
                const isCurrentDay = isSameDay(cellDate, today);
                return (
                  <TouchableOpacity key={dayNum} style={[st.calCell, st.calCellRounded, isSelected && { backgroundColor: PRIMARY }, isCurrentDay && !isSelected && { backgroundColor: "#EFF6FF" }]} disabled={isPast} onPress={() => { setSelectedDate(cellDate); setSelectedTime(null); }}>
                    <Text style={[st.calDayText, isSelected && { color: "#FFFFFF", fontWeight: "bold" }, isPast && { color: "#D1D5DB" }, isCurrentDay && !isSelected && { color: PRIMARY, fontWeight: "600" }]}>{dayNum}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={st.fieldLabel}>Manej Secimi</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}><View style={{ flexDirection: "row", gap: 8 }}>{arenas.map((arena) => { const isSel = selectedArenaId === arena.id; return (<TouchableOpacity key={arena.id} style={[st.chip, isSel ? st.chipActive : st.chipDefault]} onPress={() => { setSelectedArenaId(arena.id); setSelectedTime(null); }}><Text style={[st.chipText, { color: isSel ? "#FFFFFF" : "#374151" }]}>{arena.name}</Text></TouchableOpacity>); })}</View></ScrollView>
            {selectedDate && selectedArenaId && (<View style={{ marginTop: 20 }}><Text style={st.fieldLabel}>Saat Secimi</Text><View style={st.wrapRow}>{TIME_SLOTS.map((slot) => { const isOcc = occupiedSlots.has(slot); const isSel = selectedTime === slot; return (<TouchableOpacity key={slot} style={[st.chip, isSel ? st.chipActive : isOcc ? st.chipDisabled : st.chipDefault]} disabled={isOcc} onPress={() => setSelectedTime(slot)}><Text style={[st.chipText, { color: isSel ? "#FFFFFF" : isOcc ? "#9CA3AF" : "#374151" }]}>{slot}</Text></TouchableOpacity>); })}</View></View>)}
            {selectedTime && (<View style={{ marginTop: 20 }}><Text style={st.fieldLabel}>Sure</Text><View style={{ flexDirection: "row", gap: 8 }}>{[30,45,60,90,120].map((d) => { const isSel = duration === d; return (<TouchableOpacity key={d} style={[st.chip, isSel ? st.chipActive : st.chipDefault]} onPress={() => setDuration(d)}><Text style={[st.chipText, { color: isSel ? "#FFFFFF" : "#374151" }]}>{d} dk</Text></TouchableOpacity>); })}</View></View>)}
          </View>
        )}

        {/* Horse Step */}
        {currentStepId === "horse" && (
          <View style={st.section}>
            <Text style={st.fieldLabel}>At Secimi</Text><Text style={{ fontSize: 12, color: "#9CA3AF", marginBottom: 12 }}>Seviyenize uygun atlar listelenmistir.</Text>
            {filteredHorses.length === 0 ? (<View style={{ alignItems: "center", paddingVertical: 40 }}><AlertTriangle size={36} color="#9CA3AF" /><Text style={{ color: "#6B7280", marginTop: 8, textAlign: "center", fontSize: 14 }}>Uygun at bulunamadi.</Text></View>) :
              filteredHorses.map((horse) => {
                const compat = checkLevelCompatibility(riderLevel, horse.level);
                const compatC = COMPAT_HEX[compat]; const levelC = LEVEL_BADGE_HEX[horse.level] || LEVEL_BADGE_HEX.BEGINNER;
                const isSel = selectedHorseId === horse.id;
                return (
                  <TouchableOpacity key={horse.id} style={[st.listCard, isSel && { borderColor: PRIMARY, borderWidth: 2 }]} onPress={() => setSelectedHorseId(horse.id)}>
                    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Text style={st.listCardTitle}>{horse.name}</Text>
                          {horse.ownerId === user?.uid && (
                            <View style={{ backgroundColor: "#DCFCE7", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                              <Text style={{ fontSize: 10, color: "#15803D", fontWeight: "600" }}>Kendi Atiniz</Text>
                            </View>
                          )}
                        </View>
                        {horse.breed ? <Text style={st.listCardSub}>{horse.breed}</Text> : null}
                      </View>
                      <View style={{ alignItems: "flex-end", gap: 4 }}><View style={[st.smallBadge, { backgroundColor: levelC.bg }]}><Text style={[st.smallBadgeText, { color: levelC.text }]}>{RIDER_LEVEL_LABELS[horse.level] || horse.level}</Text></View><View style={[st.smallBadge, { backgroundColor: compatC.bg }]}><Text style={[st.smallBadgeText, { color: compatC.text }]}>{LEVEL_COMPATIBILITY_LABELS[compat]}</Text></View></View>
                    </View>
                    {isSel && (<View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}><CheckCircle size={14} color={PRIMARY} /><Text style={{ fontSize: 12, color: PRIMARY, fontWeight: "500", marginLeft: 4 }}>Secildi</Text></View>)}
                  </TouchableOpacity>
                );
              })}
          </View>
        )}

        {/* Trainer/Type Step */}
        {currentStepId === "trainer" && (
          <View style={st.section}>
            <Text style={st.fieldLabel}>Randevu Turu</Text>
            <View style={[st.wrapRow, { marginBottom: 20 }]}>{MEMBER_SELECTABLE_TYPES.map((t) => { const isSel = selectedType === t; return (<TouchableOpacity key={t} style={[st.chip, isSel ? st.chipActive : st.chipDefault]} onPress={() => setSelectedType(t)}><Text style={[st.chipText, { color: isSel ? "#FFFFFF" : "#374151" }]}>{APPOINTMENT_TYPE_LABELS[t]}</Text></TouchableOpacity>); })}</View>
            <Text style={st.fieldLabel}>Antrenor Secimi (Opsiyonel)</Text><Text style={{ fontSize: 12, color: "#9CA3AF", marginBottom: 12 }}>Antrenor secmeden de randevu olusturabilirsiniz.</Text>
            <TouchableOpacity style={[st.listCard, selectedTrainerId === null && { borderColor: PRIMARY, borderWidth: 2 }]} onPress={() => setSelectedTrainerId(null)}><Text style={{ fontSize: 14, fontWeight: "500", color: "#374151" }}>Antrenor Secme</Text></TouchableOpacity>
            {trainers.map((trainer) => { const isSel = selectedTrainerId === trainer.id; return (
              <TouchableOpacity key={trainer.id} style={[st.listCard, isSel && { borderColor: PRIMARY, borderWidth: 2 }]} onPress={() => setSelectedTrainerId(trainer.id)}>
                <View style={{ flexDirection: "row", alignItems: "center" }}><GraduationCap size={18} color={isSel ? PRIMARY : "#6B7280"} /><Text style={[st.listCardTitle, { marginLeft: 8, color: isSel ? PRIMARY : "#374151" }]}>{trainer.name}</Text></View>
                {isSel && (<View style={{ flexDirection: "row", alignItems: "center", marginTop: 6 }}><CheckCircle size={14} color={PRIMARY} /><Text style={{ fontSize: 12, color: PRIMARY, fontWeight: "500", marginLeft: 4 }}>Secildi</Text></View>)}
              </TouchableOpacity>
            ); })}
          </View>
        )}

        {/* Confirm Step */}
        {currentStepId === "confirm" && (
          <View style={st.section}>
            <Text style={{ fontSize: 16, fontWeight: "bold", color: "#1F2937", marginBottom: 16 }}>Randevu Ozeti</Text>
            <View style={st.confirmCard}>
              <View style={st.confirmRow}><CalendarDays size={18} color={PRIMARY} /><Text style={st.confirmText}>{selectedDate ? formatDateShort(selectedDate) : "-"}</Text></View>
              <View style={st.confirmRow}><Clock size={18} color={PRIMARY} /><Text style={st.confirmText}>{selectedTime || "-"} - {selectedTime ? addMinutesToTime(selectedTime, duration) : "-"} ({duration} dk)</Text></View>
              <View style={st.confirmRow}><MapPin size={18} color={PRIMARY} /><Text style={st.confirmText}>{selectedArenaName}</Text></View>
              <View style={st.confirmRow}><View style={{ width: 18, height: 18, alignItems: "center", justifyContent: "center" }}><Text style={{ fontSize: 14 }}>🐴</Text></View><Text style={st.confirmText}>{selectedHorseName}</Text></View>
              <View style={st.confirmRow}><GraduationCap size={18} color={PRIMARY} /><Text style={st.confirmText}>{selectedTrainerName}</Text></View>
              <View style={st.confirmRow}><CheckCircle size={18} color={PRIMARY} /><Text style={st.confirmText}>{APPOINTMENT_TYPE_LABELS[selectedType]}</Text></View>
            </View>
            {(() => {
              const horse = horses.find((h) => h.id === selectedHorseId);
              const isOtherOwnerHorse = !!(horse?.ownerId && horse.ownerId !== user?.uid);
              return isOtherOwnerHorse ? (
                <View style={[st.warningBox, { borderColor: "#F59E0B", backgroundColor: "#FFFBEB" }]}><View style={{ flexDirection: "row", alignItems: "flex-start" }}><AlertTriangle size={16} color="#D97706" /><Text style={st.warningText}>Bu at baska bir sahibe aittir. Randevu olusturulursa once at sahibinin onayi gerekecektir.</Text></View></View>
              ) : (
                <View style={st.warningBox}><View style={{ flexDirection: "row", alignItems: "flex-start" }}><AlertTriangle size={16} color="#CA8A04" /><Text style={st.warningText}>Randevunuz olusturulduktan sonra admin onayi bekleyecektir.</Text></View></View>
              );
            })()}
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation - hidden on mode selection */}
      {currentStepId !== "mode" && (
        <View style={st.bottomBar}>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity style={st.backBtn} onPress={goBack}><Text style={st.backBtnText}>{step === 1 ? "Mod Secimi" : "Geri"}</Text></TouchableOpacity>
            {!isLastStep ? (
              <TouchableOpacity style={[st.nextBtn, { backgroundColor: canGoNext() ? PRIMARY : "#E5E7EB" }]} disabled={!canGoNext()} onPress={goNext}><Text style={[st.nextBtnText, { color: canGoNext() ? "#FFFFFF" : "#9CA3AF" }]}>Ileri</Text></TouchableOpacity>
            ) : (
              <TouchableOpacity style={[st.nextBtn, { backgroundColor: submitting ? "#D1D5DB" : PRIMARY }]} disabled={submitting} onPress={handleSubmit}>{submitting ? <ActivityIndicator size="small" color="#fff" /> : <Text style={st.nextBtnText}>Randevu Olustur</Text>}</TouchableOpacity>
            )}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  stepBar: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  stepRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepItem: { alignItems: "center", flex: 1 },
  stepCircle: { width: 28, height: 28, borderRadius: 9999, alignItems: "center", justifyContent: "center" },
  stepNum: { fontSize: 12, fontWeight: "bold" },
  stepLabel: { fontSize: 10, marginTop: 4, color: "#9CA3AF" },
  section: { paddingHorizontal: 16, paddingTop: 16 },
  modeTitle: { fontSize: 22, fontWeight: "bold", color: "#1F2937", marginBottom: 4, marginTop: 8 },
  modeSubtitle: { fontSize: 14, color: "#6B7280", marginBottom: 24 },
  modeCard: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 2, borderColor: "#F3F4F6", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  modeCardSelected: { borderColor: PRIMARY, backgroundColor: "#F0F7FC" },
  modeIconContainer: { width: 52, height: 52, borderRadius: 12, backgroundColor: "#EFF6FF", alignItems: "center", justifyContent: "center", marginRight: 14 },
  modeIconContainerSelected: { backgroundColor: PRIMARY },
  modeCardContent: { flex: 1 },
  modeCardTitle: { fontSize: 16, fontWeight: "600", color: "#374151", marginBottom: 2 },
  modeCardTitleSelected: { color: PRIMARY },
  modeCardSubtitle: { fontSize: 12, color: "#9CA3AF" },
  modeCardSubtitleSelected: { color: "#6B7280" },
  calHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  calTitle: { fontSize: 16, fontWeight: "bold", color: "#1F2937" },
  dayHeaderRow: { flexDirection: "row", marginBottom: 4 },
  dayHeaderCell: { flex: 1, alignItems: "center" },
  dayHeaderText: { fontSize: 12, color: "#9CA3AF", fontWeight: "500" },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: { width: "14.28%" as any, height: 40, alignItems: "center", justifyContent: "center" },
  calCellRounded: { borderRadius: 8 },
  calDayText: { fontSize: 14, color: "#374151" },
  fieldLabel: { fontSize: 14, fontWeight: "600", color: "#374151", marginTop: 20, marginBottom: 8 },
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1 },
  chipActive: { backgroundColor: PRIMARY, borderColor: PRIMARY },
  chipDefault: { backgroundColor: "#FFFFFF", borderColor: "#E5E7EB" },
  chipDisabled: { backgroundColor: "#F3F4F6", borderColor: "#F3F4F6" },
  chipText: { fontSize: 14, fontWeight: "500" },
  listCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: "#F3F4F6", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  listCardTitle: { fontSize: 16, fontWeight: "600", color: "#1F2937" },
  listCardSub: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  smallBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 },
  smallBadgeText: { fontSize: 10, fontWeight: "600" },
  confirmCard: { backgroundColor: "#FFFFFF", borderRadius: 12, padding: 20, borderWidth: 1, borderColor: "#F3F4F6", shadowColor: "#000", shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 2, elevation: 1 },
  confirmRow: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  confirmText: { fontSize: 14, color: "#374151", marginLeft: 8, fontWeight: "500" },
  warningBox: { marginTop: 16, backgroundColor: "#FEFCE8", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: "#FDE68A" },
  warningText: { fontSize: 12, color: "#854D0E", marginLeft: 8, flex: 1 },
  bottomBar: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderTopColor: "#F3F4F6" },
  backBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: "#E5E7EB", alignItems: "center" },
  backBtnText: { fontSize: 14, fontWeight: "600", color: "#374151" },
  nextBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: "center" },
  nextBtnText: { fontSize: 14, fontWeight: "600", color: "#FFFFFF" },
});
