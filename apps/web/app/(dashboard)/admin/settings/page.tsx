"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Settings,
  Building2,
  SlidersHorizontal,
  Bell,
  Save,
  Clock,
  Timer,
  ShieldCheck,
  Puzzle,
  Loader2,
  Banknote,
  Route,
  Layers,
  ShieldAlert,
  Ban,
  Footprints,
  MessageCircle,
  Globe,
} from "lucide-react";
import { useClubDoc } from "@/lib/hooks/use-club-data";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  DEFAULT_APPOINTMENT_SETTINGS,
  APPOINTMENT_TYPE_LABELS,
  RIDER_LEVEL_LABELS,
  LEVEL_COMPATIBILITY_LABELS,
  LESSON_CATEGORIES,
  LESSON_CATEGORY_LABELS,
  WIZARD_START_MODE_LABELS,
  ARENA_LEVEL_MIX_POLICY_LABELS,
} from "@benimkulubum/shared";
import type {
  AppointmentType,
  RiderLevel,
  LevelCompatibility,
  LessonCategory,
  WizardStartMode,
  ArenaLevelMixPolicy,
} from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ClubSettings {
  name: string;
  address: string;
  phone: string;
  logoUrl: string;
}

interface DefaultSettings {
  boardingBasePrice: number;
  defaultLessonDuration: string;
  ownerPriorityStart: string;
  ownerPriorityEnd: string;
  lessonPriorityStart: string;
  lessonPriorityEnd: string;
}

interface NotificationSettings {
  emailEnabled: boolean;
  pushEnabled: boolean;
  paymentReminderDays: number;
  packageLowThreshold: number;
}

interface BookingFlowSettings {
  memberCanChooseHorse: boolean;
  defaultWizardMode: WizardStartMode;
  beginnerIntroText: string;
}

interface ArenaRuleSettings {
  blockStallionMareMix: boolean;
  levelMixPolicy: ArenaLevelMixPolicy;
  groupRideQuota: number;
}

interface PenaltySettings {
  cancellationPenaltyEnabled: boolean;
  cancellationPenaltyAmount: number;
}

interface GuestRideSettings {
  guestRidePrice: number;
  guestRideDurationMinutes: number;
}

interface WhatsappSettings {
  whatsappEnabled: boolean;
  whatsappNumber: string;
}

interface TimeSlotSettings {
  timeSlotStart: string;
  timeSlotEnd: string;
  timeSlotIntervalMinutes: number;
}

interface DurationSettings {
  adminDurationOptions: number[];
  memberDurationOptions: number[];
  defaultDuration: number;
}

interface BookingRuleSettings {
  bookingLeadTimeHours: number;
  cancellationDeadlineHours: number;
  maxRidersPerLesson: number;
  defaultMaxDailyLessons: number;
  defaultMaxDailyWorkMinutes: number;
  dailyLimitEnforcement: "SOFT" | "HARD";
  memberSelectableTypes: AppointmentType[];
}

type CompatMatrix = Record<RiderLevel, Record<RiderLevel, LevelCompatibility>>;
type LevelTypeMatrix = Record<RiderLevel, AppointmentType[]>;
type LessonPricing = Record<LessonCategory, number>;

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ALL_DURATION_OPTIONS = [15, 20, 30, 45, 60, 75, 90, 120];
const INTERVAL_OPTIONS = [10, 15, 20, 30, 60];
const ALL_MEMBER_TYPES: AppointmentType[] = ["LESSON", "FREE_RIDE", "TRAINING", "COMPETITION_PREP"];
const RIDER_LEVELS: RiderLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
const COMPAT_VALUES: LevelCompatibility[] = ["COMPATIBLE", "CONDITIONAL", "INCOMPATIBLE"];
const LEVEL_TYPE_OPTIONS: AppointmentType[] = [
  "LESSON",
  "FREE_RIDE",
  "TRAINING",
  "COMPETITION_PREP",
  "TRAIL_RIDE",
  "GROUP_RIDE",
];
const WIZARD_MODES: WizardStartMode[] = ["DATE_FIRST", "HORSE_FIRST", "TRAINER_FIRST"];
const MIX_POLICIES: ArenaLevelMixPolicy[] = ["ALLOW", "WARN", "BLOCK"];

const COMPAT_COLORS: Record<LevelCompatibility, string> = {
  COMPATIBLE: "bg-green-50 border-green-200",
  CONDITIONAL: "bg-yellow-50 border-yellow-200",
  INCOMPATIBLE: "bg-red-50 border-red-200",
};

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12 },
  },
};

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdminSettingsPage() {
  const { toast } = useToast();
  const { data: clubData, loading: clubLoading, updateClub } = useClubDoc();
  const D = DEFAULT_APPOINTMENT_SETTINGS;

  // ----- Club Settings -----
  const [club, setClub] = useState<ClubSettings>({
    name: "",
    address: "",
    phone: "",
    logoUrl: "",
  });

  // ----- Default Settings -----
  const [defaults, setDefaults] = useState<DefaultSettings>({
    boardingBasePrice: 0,
    defaultLessonDuration: "45",
    ownerPriorityStart: "",
    ownerPriorityEnd: "",
    lessonPriorityStart: "",
    lessonPriorityEnd: "",
  });

  // ----- Notification Settings -----
  const [notifications, setNotifications] = useState<NotificationSettings>({
    emailEnabled: true,
    pushEnabled: false,
    paymentReminderDays: 3,
    packageLowThreshold: D.packageLowThreshold,
  });

  // ----- Time Slot Settings -----
  const [timeSlots, setTimeSlots] = useState<TimeSlotSettings>({
    timeSlotStart: D.timeSlotStart,
    timeSlotEnd: D.timeSlotEnd,
    timeSlotIntervalMinutes: D.timeSlotIntervalMinutes,
  });

  // ----- Duration Settings -----
  const [durations, setDurations] = useState<DurationSettings>({
    adminDurationOptions: [...D.adminDurationOptions],
    memberDurationOptions: [...D.memberDurationOptions],
    defaultDuration: D.defaultDuration,
  });

  // ----- Booking Rule Settings -----
  const [bookingRules, setBookingRules] = useState<BookingRuleSettings>({
    bookingLeadTimeHours: D.bookingLeadTimeHours,
    cancellationDeadlineHours: D.cancellationDeadlineHours,
    maxRidersPerLesson: D.maxRidersPerLesson,
    defaultMaxDailyLessons: D.defaultMaxDailyLessons,
    dailyLimitEnforcement: D.dailyLimitEnforcement,
    defaultMaxDailyWorkMinutes: D.defaultMaxDailyWorkMinutes,
    memberSelectableTypes: [...D.memberSelectableTypes],
  });

  // ----- Level Compatibility Matrix -----
  const [compatMatrix, setCompatMatrix] = useState<CompatMatrix>(
    JSON.parse(JSON.stringify(D.levelCompatibility))
  );

  // ----- Lesson Category Pricing -----
  const [lessonPricing, setLessonPricing] = useState<LessonPricing>({
    ...D.lessonCategoryPricing,
  });

  // ----- Booking Flow Settings -----
  const [bookingFlow, setBookingFlow] = useState<BookingFlowSettings>({
    memberCanChooseHorse: D.memberCanChooseHorse,
    defaultWizardMode: D.defaultWizardMode,
    beginnerIntroText: D.beginnerIntroText,
  });

  // ----- Level Selectable Types Matrix -----
  const [levelTypes, setLevelTypes] = useState<LevelTypeMatrix>(
    JSON.parse(JSON.stringify(D.levelSelectableTypes))
  );

  // ----- Arena Coexistence Rules -----
  const [arenaRules, setArenaRules] = useState<ArenaRuleSettings>({
    blockStallionMareMix: D.blockStallionMareMix,
    levelMixPolicy: D.levelMixPolicy,
    groupRideQuota: D.groupRideQuota,
  });

  // ----- Cancellation Penalty -----
  const [penalty, setPenalty] = useState<PenaltySettings>({
    cancellationPenaltyEnabled: D.cancellationPenaltyEnabled,
    cancellationPenaltyAmount: D.cancellationPenaltyAmount,
  });

  // ----- Guest Ride -----
  const [guestRide, setGuestRide] = useState<GuestRideSettings>({
    guestRidePrice: D.guestRidePrice,
    guestRideDurationMinutes: D.guestRideDurationMinutes,
  });

  // ----- WhatsApp Assistant -----
  const [whatsapp, setWhatsapp] = useState<WhatsappSettings>({
    whatsappEnabled: D.whatsappEnabled,
    whatsappNumber: D.whatsappNumber,
  });

  // ----- Federation Iframe -----
  const [federationUrl, setFederationUrl] = useState<string>(D.federationIframeUrl);

  // ----- Load from Firestore -----
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (clubData && !initialized) {
      const settings = (clubData.settings as Record<string, unknown>) ?? {};
      setClub({
        name: (clubData.name as string) ?? "Benim Kulübüm Binicilik Merkezi",
        address: (clubData.address as string) ?? "",
        phone: (clubData.phone as string) ?? "",
        logoUrl: (clubData.logoUrl as string) ?? "",
      });
      setDefaults({
        boardingBasePrice: (settings.boardingBasePrice as number) ?? 8000,
        defaultLessonDuration: String((settings.defaultLessonDuration as number) ?? 45),
        ownerPriorityStart: (settings.ownerPriorityStart as string) ?? "08:00",
        ownerPriorityEnd: (settings.ownerPriorityEnd as string) ?? "10:00",
        lessonPriorityStart: (settings.lessonPriorityStart as string) ?? "10:00",
        lessonPriorityEnd: (settings.lessonPriorityEnd as string) ?? "18:00",
      });
      setNotifications({
        emailEnabled: (settings.emailNotifications as boolean) ?? true,
        pushEnabled: (settings.pushNotifications as boolean) ?? false,
        paymentReminderDays: (settings.paymentReminderDays as number) ?? 3,
        packageLowThreshold: (settings.packageLowThreshold as number) ?? D.packageLowThreshold,
      });
      setTimeSlots({
        timeSlotStart: (settings.timeSlotStart as string) ?? D.timeSlotStart,
        timeSlotEnd: (settings.timeSlotEnd as string) ?? D.timeSlotEnd,
        timeSlotIntervalMinutes: (settings.timeSlotIntervalMinutes as number) ?? D.timeSlotIntervalMinutes,
      });
      setDurations({
        adminDurationOptions: (settings.adminDurationOptions as number[]) ?? [...D.adminDurationOptions],
        memberDurationOptions: (settings.memberDurationOptions as number[]) ?? [...D.memberDurationOptions],
        defaultDuration: (settings.defaultDuration as number) ?? D.defaultDuration,
      });
      setBookingRules({
        bookingLeadTimeHours: (settings.bookingLeadTimeHours as number) ?? D.bookingLeadTimeHours,
        cancellationDeadlineHours: (settings.cancellationDeadlineHours as number) ?? D.cancellationDeadlineHours,
        maxRidersPerLesson: (settings.maxRidersPerLesson as number) ?? D.maxRidersPerLesson,
        defaultMaxDailyLessons: (settings.defaultMaxDailyLessons as number) ?? D.defaultMaxDailyLessons,
        defaultMaxDailyWorkMinutes: (settings.defaultMaxDailyWorkMinutes as number) ?? D.defaultMaxDailyWorkMinutes,
        dailyLimitEnforcement: (settings.dailyLimitEnforcement as "SOFT" | "HARD") ?? D.dailyLimitEnforcement,
        memberSelectableTypes: (settings.memberSelectableTypes as AppointmentType[]) ?? [...D.memberSelectableTypes],
      });
      setCompatMatrix(
        (settings.levelCompatibility as CompatMatrix) ?? JSON.parse(JSON.stringify(D.levelCompatibility))
      );
      setLessonPricing(
        (settings.lessonCategoryPricing as LessonPricing) ?? { ...D.lessonCategoryPricing }
      );
      setBookingFlow({
        memberCanChooseHorse: (settings.memberCanChooseHorse as boolean) ?? D.memberCanChooseHorse,
        defaultWizardMode: (settings.defaultWizardMode as WizardStartMode) ?? D.defaultWizardMode,
        beginnerIntroText: (settings.beginnerIntroText as string) ?? D.beginnerIntroText,
      });
      setLevelTypes(
        (settings.levelSelectableTypes as LevelTypeMatrix) ??
          JSON.parse(JSON.stringify(D.levelSelectableTypes))
      );
      setArenaRules({
        blockStallionMareMix: (settings.blockStallionMareMix as boolean) ?? D.blockStallionMareMix,
        levelMixPolicy: (settings.levelMixPolicy as ArenaLevelMixPolicy) ?? D.levelMixPolicy,
        groupRideQuota: (settings.groupRideQuota as number) ?? D.groupRideQuota,
      });
      setPenalty({
        cancellationPenaltyEnabled:
          (settings.cancellationPenaltyEnabled as boolean) ?? D.cancellationPenaltyEnabled,
        cancellationPenaltyAmount:
          (settings.cancellationPenaltyAmount as number) ?? D.cancellationPenaltyAmount,
      });
      setGuestRide({
        guestRidePrice: (settings.guestRidePrice as number) ?? D.guestRidePrice,
        guestRideDurationMinutes:
          (settings.guestRideDurationMinutes as number) ?? D.guestRideDurationMinutes,
      });
      setWhatsapp({
        whatsappEnabled: (settings.whatsappEnabled as boolean) ?? D.whatsappEnabled,
        whatsappNumber: (settings.whatsappNumber as string) ?? D.whatsappNumber,
      });
      setFederationUrl((settings.federationIframeUrl as string) ?? D.federationIframeUrl);
      setInitialized(true);
    }
  }, [clubData, initialized]);

  // ----- Handlers -----

  async function handleSaveClub() {
    try {
      await updateClub({
        name: club.name,
        address: club.address,
        phone: club.phone,
        logoUrl: club.logoUrl,
      });
      toast({ title: "Kulup bilgileri kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveDefaults() {
    try {
      await updateClub({
        "settings.boardingBasePrice": defaults.boardingBasePrice,
        "settings.defaultLessonDuration": Number(defaults.defaultLessonDuration),
        "settings.ownerPriorityStart": defaults.ownerPriorityStart,
        "settings.ownerPriorityEnd": defaults.ownerPriorityEnd,
        "settings.lessonPriorityStart": defaults.lessonPriorityStart,
        "settings.lessonPriorityEnd": defaults.lessonPriorityEnd,
      });
      toast({ title: "Varsayilan ayarlar kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveNotifications() {
    try {
      await updateClub({
        "settings.emailNotifications": notifications.emailEnabled,
        "settings.pushNotifications": notifications.pushEnabled,
        "settings.paymentReminderDays": notifications.paymentReminderDays,
        "settings.packageLowThreshold": notifications.packageLowThreshold,
      });
      toast({ title: "Bildirim ayarlari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveTimeSlots() {
    try {
      await updateClub({
        "settings.timeSlotStart": timeSlots.timeSlotStart,
        "settings.timeSlotEnd": timeSlots.timeSlotEnd,
        "settings.timeSlotIntervalMinutes": timeSlots.timeSlotIntervalMinutes,
      });
      toast({ title: "Zaman dilimi ayarlari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveDurations() {
    try {
      await updateClub({
        "settings.adminDurationOptions": durations.adminDurationOptions,
        "settings.memberDurationOptions": durations.memberDurationOptions,
        "settings.defaultDuration": durations.defaultDuration,
      });
      toast({ title: "Sure secenekleri kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveBookingRules() {
    try {
      await updateClub({
        "settings.bookingLeadTimeHours": bookingRules.bookingLeadTimeHours,
        "settings.cancellationDeadlineHours": bookingRules.cancellationDeadlineHours,
        "settings.maxRidersPerLesson": bookingRules.maxRidersPerLesson,
        "settings.defaultMaxDailyLessons": bookingRules.defaultMaxDailyLessons,
        "settings.defaultMaxDailyWorkMinutes": bookingRules.defaultMaxDailyWorkMinutes,
        "settings.dailyLimitEnforcement": bookingRules.dailyLimitEnforcement,
        "settings.memberSelectableTypes": bookingRules.memberSelectableTypes,
      });
      toast({ title: "Rezervasyon kurallari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveCompatMatrix() {
    try {
      await updateClub({
        "settings.levelCompatibility": compatMatrix,
      });
      toast({ title: "Uyumluluk matrisi kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveLessonPricing() {
    try {
      await updateClub({
        "settings.lessonCategoryPricing": lessonPricing,
      });
      toast({ title: "Ders fiyatlandirma kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveBookingFlow() {
    try {
      await updateClub({
        "settings.memberCanChooseHorse": bookingFlow.memberCanChooseHorse,
        "settings.defaultWizardMode": bookingFlow.defaultWizardMode,
        "settings.beginnerIntroText": bookingFlow.beginnerIntroText,
      });
      toast({ title: "Randevu akisi ayarlari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveLevelTypes() {
    try {
      await updateClub({
        "settings.levelSelectableTypes": levelTypes,
      });
      toast({ title: "Seviye randevu turleri kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveArenaRules() {
    try {
      await updateClub({
        "settings.blockStallionMareMix": arenaRules.blockStallionMareMix,
        "settings.levelMixPolicy": arenaRules.levelMixPolicy,
        "settings.groupRideQuota": arenaRules.groupRideQuota,
      });
      toast({ title: "Manej kurallari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSavePenalty() {
    try {
      await updateClub({
        "settings.cancellationPenaltyEnabled": penalty.cancellationPenaltyEnabled,
        "settings.cancellationPenaltyAmount": penalty.cancellationPenaltyAmount,
      });
      toast({ title: "Iptal cezasi ayarlari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveGuestRide() {
    try {
      await updateClub({
        "settings.guestRidePrice": guestRide.guestRidePrice,
        "settings.guestRideDurationMinutes": guestRide.guestRideDurationMinutes,
      });
      toast({ title: "Misafir gezinti ayarlari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveWhatsapp() {
    try {
      await updateClub({
        "settings.whatsappEnabled": whatsapp.whatsappEnabled,
        "settings.whatsappNumber": whatsapp.whatsappNumber,
      });
      toast({ title: "WhatsApp ayarlari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  async function handleSaveFederation() {
    try {
      await updateClub({
        "settings.federationIframeUrl": federationUrl,
      });
      toast({ title: "Federasyon ayarlari kaydedildi", description: "Degisiklikler basariyla uygulandi." });
    } catch {
      toast({ title: "Hata", description: "Kaydedilemedi.", variant: "destructive" });
    }
  }

  // Toggle helpers
  function toggleDuration(list: number[], val: number): number[] {
    return list.includes(val) ? list.filter((v) => v !== val) : [...list, val].sort((a, b) => a - b);
  }

  function toggleMemberType(val: AppointmentType) {
    setBookingRules((prev) => ({
      ...prev,
      memberSelectableTypes: prev.memberSelectableTypes.includes(val)
        ? prev.memberSelectableTypes.filter((t) => t !== val)
        : [...prev.memberSelectableTypes, val],
    }));
  }

  function toggleLevelType(level: RiderLevel, val: AppointmentType) {
    setLevelTypes((prev) => {
      const current = prev[level] ?? [];
      return {
        ...prev,
        [level]: current.includes(val)
          ? current.filter((t) => t !== val)
          : [...current, val],
      };
    });
  }

  // ----- Render -----

  if (clubLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-2">
        <Settings className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Ayarlar</h1>
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* ================================================================ */}
        {/* Kulup Bilgileri */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Kulup Bilgileri</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="club-name">Kulup Adi</Label>
                  <Input
                    id="club-name"
                    value={club.name}
                    onChange={(e) =>
                      setClub((prev) => ({ ...prev, name: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="club-phone">Telefon</Label>
                  <Input
                    id="club-phone"
                    value={club.phone}
                    onChange={(e) =>
                      setClub((prev) => ({ ...prev, phone: e.target.value }))
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="club-address">Adres</Label>
                <Input
                  id="club-address"
                  value={club.address}
                  onChange={(e) =>
                    setClub((prev) => ({ ...prev, address: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="club-logo">Logo URL</Label>
                <Input
                  id="club-logo"
                  value={club.logoUrl}
                  onChange={(e) =>
                    setClub((prev) => ({ ...prev, logoUrl: e.target.value }))
                  }
                  placeholder="/images/logo.png"
                />
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveClub}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Varsayilan Ayarlar */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Varsayilan Ayarlar</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="boarding-price">
                    Pansiyon Taban Ucreti (TL)
                  </Label>
                  <Input
                    id="boarding-price"
                    type="number"
                    min={0}
                    value={defaults.boardingBasePrice}
                    onChange={(e) =>
                      setDefaults((prev) => ({
                        ...prev,
                        boardingBasePrice: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Varsayilan Ders Suresi</Label>
                  <Select
                    value={defaults.defaultLessonDuration}
                    onValueChange={(v) =>
                      setDefaults((prev) => ({
                        ...prev,
                        defaultLessonDuration: v,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 dakika</SelectItem>
                      <SelectItem value="45">45 dakika</SelectItem>
                      <SelectItem value="60">60 dakika</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  Zaman Dilimleri
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-3 rounded-md border p-4">
                    <p className="text-sm font-medium">Sahip Onceligi</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="owner-start" className="text-xs text-muted-foreground">
                          Baslangic
                        </Label>
                        <Input
                          id="owner-start"
                          type="time"
                          value={defaults.ownerPriorityStart}
                          onChange={(e) =>
                            setDefaults((prev) => ({
                              ...prev,
                              ownerPriorityStart: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="owner-end" className="text-xs text-muted-foreground">
                          Bitis
                        </Label>
                        <Input
                          id="owner-end"
                          type="time"
                          value={defaults.ownerPriorityEnd}
                          onChange={(e) =>
                            setDefaults((prev) => ({
                              ...prev,
                              ownerPriorityEnd: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-3 rounded-md border p-4">
                    <p className="text-sm font-medium">Ders Onceligi</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="lesson-start" className="text-xs text-muted-foreground">
                          Baslangic
                        </Label>
                        <Input
                          id="lesson-start"
                          type="time"
                          value={defaults.lessonPriorityStart}
                          onChange={(e) =>
                            setDefaults((prev) => ({
                              ...prev,
                              lessonPriorityStart: e.target.value,
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="lesson-end" className="text-xs text-muted-foreground">
                          Bitis
                        </Label>
                        <Input
                          id="lesson-end"
                          type="time"
                          value={defaults.lessonPriorityEnd}
                          onChange={(e) =>
                            setDefaults((prev) => ({
                              ...prev,
                              lessonPriorityEnd: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveDefaults}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Bildirim Ayarlari */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Bildirim Ayarlari</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Email Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Email Bildirimleri</p>
                  <p className="text-xs text-muted-foreground">
                    Onemli islemler ve hatirlatmalar email ile gonderilir.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifications.emailEnabled}
                  onClick={() =>
                    setNotifications((prev) => ({
                      ...prev,
                      emailEnabled: !prev.emailEnabled,
                    }))
                  }
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors",
                    notifications.emailEnabled ? "bg-primary" : "bg-muted"
                  )}
                >
                  <motion.span
                    className="pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0"
                    animate={{ x: notifications.emailEnabled ? 20 : 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>

              <Separator />

              {/* Push Toggle */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Push Bildirimleri</p>
                  <p className="text-xs text-muted-foreground">
                    Tarayici uzerinden anlik bildirimler alinir.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifications.pushEnabled}
                  onClick={() =>
                    setNotifications((prev) => ({
                      ...prev,
                      pushEnabled: !prev.pushEnabled,
                    }))
                  }
                  className={cn(
                    "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors",
                    notifications.pushEnabled ? "bg-primary" : "bg-muted"
                  )}
                >
                  <motion.span
                    className="pointer-events-none block h-5 w-5 rounded-full bg-background shadow-lg ring-0"
                    animate={{ x: notifications.pushEnabled ? 20 : 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  />
                </button>
              </div>

              <Separator />

              {/* Payment Reminder */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Odeme Hatirlatma Gunu</p>
                  <p className="text-xs text-muted-foreground">
                    Vade tarihinden kac gun once hatirlatma gonderilsin.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    value={notifications.paymentReminderDays}
                    onChange={(e) =>
                      setNotifications((prev) => ({
                        ...prev,
                        paymentReminderDays: Number(e.target.value),
                      }))
                    }
                    className="w-20 text-center"
                  />
                  <span className="text-sm text-muted-foreground">gun once</span>
                </div>
              </div>

              <Separator />

              {/* Package Low Threshold */}
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Ders Paketi Azaldi Bildirimi Esigi</p>
                  <p className="text-xs text-muted-foreground">
                    Kalan ders sayisi bu esige dustugunde uyeye bildirim gonderilir.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={notifications.packageLowThreshold}
                    onChange={(e) =>
                      setNotifications((prev) => ({
                        ...prev,
                        packageLowThreshold: Number(e.target.value),
                      }))
                    }
                    className="w-20 text-center"
                  />
                  <span className="text-sm text-muted-foreground">kalan ders</span>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveNotifications}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Randevu Zaman Dilimleri */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Randevu Zaman Dilimleri</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="ts-start">Baslangic Saati</Label>
                  <Input
                    id="ts-start"
                    type="time"
                    value={timeSlots.timeSlotStart}
                    onChange={(e) =>
                      setTimeSlots((prev) => ({ ...prev, timeSlotStart: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ts-end">Bitis Saati</Label>
                  <Input
                    id="ts-end"
                    type="time"
                    value={timeSlots.timeSlotEnd}
                    onChange={(e) =>
                      setTimeSlots((prev) => ({ ...prev, timeSlotEnd: e.target.value }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Aralik</Label>
                  <Select
                    value={String(timeSlots.timeSlotIntervalMinutes)}
                    onValueChange={(v) =>
                      setTimeSlots((prev) => ({ ...prev, timeSlotIntervalMinutes: Number(v) }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INTERVAL_OPTIONS.map((m) => (
                        <SelectItem key={m} value={String(m)}>
                          {m} dakika
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveTimeSlots}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Sure Secenekleri */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Timer className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Sure Secenekleri</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Admin Duration Options */}
              <div className="space-y-2">
                <Label>Admin Sure Secenekleri</Label>
                <div className="flex flex-wrap gap-2">
                  {ALL_DURATION_OPTIONS.map((d) => (
                    <Button
                      key={d}
                      type="button"
                      variant={durations.adminDurationOptions.includes(d) ? "default" : "outline"}
                      size="sm"
                      onClick={() =>
                        setDurations((prev) => ({
                          ...prev,
                          adminDurationOptions: toggleDuration(prev.adminDurationOptions, d),
                        }))
                      }
                    >
                      {d} dk
                    </Button>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Member Duration Options */}
              <div className="space-y-2">
                <Label>Uye Sure Secenekleri</Label>
                <div className="flex flex-wrap gap-2">
                  {ALL_DURATION_OPTIONS.map((d) => (
                    <Button
                      key={d}
                      type="button"
                      variant={durations.memberDurationOptions.includes(d) ? "default" : "outline"}
                      size="sm"
                      onClick={() =>
                        setDurations((prev) => ({
                          ...prev,
                          memberDurationOptions: toggleDuration(prev.memberDurationOptions, d),
                        }))
                      }
                    >
                      {d} dk
                    </Button>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Default Duration */}
              <div className="space-y-2">
                <Label>Varsayilan Sure</Label>
                <Select
                  value={String(durations.defaultDuration)}
                  onValueChange={(v) =>
                    setDurations((prev) => ({ ...prev, defaultDuration: Number(v) }))
                  }
                >
                  <SelectTrigger className="w-[160px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ALL_DURATION_OPTIONS.map((d) => (
                      <SelectItem key={d} value={String(d)}>
                        {d} dakika
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveDurations}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Rezervasyon Kurallari */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Rezervasyon Kurallari</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="lead-time">Ön Süre (saat)</Label>
                  <p className="text-xs text-muted-foreground">Randevudan en az kac saat once olusturulabilir</p>
                  <Input
                    id="lead-time"
                    type="number"
                    min={0}
                    value={bookingRules.bookingLeadTimeHours}
                    onChange={(e) =>
                      setBookingRules((prev) => ({ ...prev, bookingLeadTimeHours: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cancel-deadline">Iptal Son Suresi (saat)</Label>
                  <p className="text-xs text-muted-foreground">Randevudan en az kac saat once iptal edilebilir</p>
                  <Input
                    id="cancel-deadline"
                    type="number"
                    min={0}
                    value={bookingRules.cancellationDeadlineHours}
                    onChange={(e) =>
                      setBookingRules((prev) => ({ ...prev, cancellationDeadlineHours: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-riders">Ders Basina Maks. Binici</Label>
                  <Input
                    id="max-riders"
                    type="number"
                    min={1}
                    max={20}
                    value={bookingRules.maxRidersPerLesson}
                    onChange={(e) =>
                      setBookingRules((prev) => ({ ...prev, maxRidersPerLesson: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-daily-lessons">At Gunluk Maks. Ders</Label>
                  <Input
                    id="max-daily-lessons"
                    type="number"
                    min={1}
                    max={10}
                    value={bookingRules.defaultMaxDailyLessons}
                    onChange={(e) =>
                      setBookingRules((prev) => ({ ...prev, defaultMaxDailyLessons: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="max-daily-work">At Gunluk Maks. Calisma (dk)</Label>
                  <Input
                    id="max-daily-work"
                    type="number"
                    min={30}
                    max={600}
                    step={30}
                    value={bookingRules.defaultMaxDailyWorkMinutes}
                    onChange={(e) =>
                      setBookingRules((prev) => ({ ...prev, defaultMaxDailyWorkMinutes: Number(e.target.value) }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="daily-limit-enforcement">Gunluk Limit Davranisi</Label>
                  <p className="text-xs text-muted-foreground">At gunluk limiti asildiysa ne olsun</p>
                  <Select
                    value={bookingRules.dailyLimitEnforcement}
                    onValueChange={(v) =>
                      setBookingRules((prev) => ({ ...prev, dailyLimitEnforcement: v as "SOFT" | "HARD" }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SOFT">Uyari (secilebilir)</SelectItem>
                      <SelectItem value="HARD">Engel (secilemez)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              {/* Member Selectable Types */}
              <div className="space-y-2">
                <Label>Uye Secilebilir Randevu Turleri</Label>
                <div className="flex flex-wrap gap-2">
                  {ALL_MEMBER_TYPES.map((type) => (
                    <Button
                      key={type}
                      type="button"
                      variant={bookingRules.memberSelectableTypes.includes(type) ? "default" : "outline"}
                      size="sm"
                      onClick={() => toggleMemberType(type)}
                    >
                      {APPOINTMENT_TYPE_LABELS[type]}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveBookingRules}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Seviye Uyumluluk Matrisi */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Puzzle className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Seviye Uyumluluk Matrisi</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Binici seviyesi (satir) ile at seviyesi (sutun) arasindaki uyumlulugu belirleyin.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="p-2 text-left text-xs text-muted-foreground">Binici / At</th>
                      {RIDER_LEVELS.map((hl) => (
                        <th key={hl} className="p-2 text-center text-xs font-medium">
                          {RIDER_LEVEL_LABELS[hl]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {RIDER_LEVELS.map((rl) => (
                      <tr key={rl}>
                        <td className="p-2 text-xs font-medium">{RIDER_LEVEL_LABELS[rl]}</td>
                        {RIDER_LEVELS.map((hl) => {
                          const val = compatMatrix[rl]?.[hl] ?? "COMPATIBLE";
                          return (
                            <td key={hl} className="p-1">
                              <Select
                                value={val}
                                onValueChange={(v) => {
                                  setCompatMatrix((prev) => ({
                                    ...prev,
                                    [rl]: {
                                      ...prev[rl],
                                      [hl]: v as LevelCompatibility,
                                    },
                                  }));
                                }}
                              >
                                <SelectTrigger
                                  className={cn(
                                    "h-8 text-xs border",
                                    COMPAT_COLORS[val]
                                  )}
                                >
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  {COMPAT_VALUES.map((cv) => (
                                    <SelectItem key={cv} value={cv}>
                                      {LEVEL_COMPATIBILITY_LABELS[cv]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveCompatMatrix}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Ders Fiyatlandirma */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Banknote className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Ders Fiyatlandirma</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Ders kategorisine gore saatlik fiyatlar. Randevu olusturulurken secilen kategoriye gore uygulanir.
              </p>
              <div className="grid gap-4 sm:grid-cols-3">
                {LESSON_CATEGORIES.map((cat) => (
                  <div key={cat} className="space-y-2">
                    <Label htmlFor={`price-${cat}`}>
                      {LESSON_CATEGORY_LABELS[cat]} (TL)
                    </Label>
                    <Input
                      id={`price-${cat}`}
                      type="number"
                      min={0}
                      value={lessonPricing[cat] ?? 0}
                      onChange={(e) =>
                        setLessonPricing((prev) => ({
                          ...prev,
                          [cat]: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveLessonPricing}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Randevu Akisi ve At Secimi */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Route className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Randevu Akisi ve At Secimi</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>At Secimi</Label>
                  <p className="text-xs text-muted-foreground">
                    Uye randevu alirken at secebilsin mi?
                  </p>
                  <Select
                    value={bookingFlow.memberCanChooseHorse ? "true" : "false"}
                    onValueChange={(v) =>
                      setBookingFlow((prev) => ({
                        ...prev,
                        memberCanChooseHorse: v === "true",
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Uye at secebilir</SelectItem>
                      <SelectItem value="false">At kulup tarafindan atanir</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Varsayilan Akis</Label>
                  <p className="text-xs text-muted-foreground">
                    Randevu olusturma varsayilan akisi (hangisi oncelikli).
                  </p>
                  <Select
                    value={bookingFlow.defaultWizardMode}
                    onValueChange={(v) =>
                      setBookingFlow((prev) => ({
                        ...prev,
                        defaultWizardMode: v as WizardStartMode,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {WIZARD_MODES.map((mode) => (
                        <SelectItem key={mode} value={mode}>
                          {WIZARD_START_MODE_LABELS[mode]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label htmlFor="beginner-intro">Ilk Baslayanlar Icin On Aciklama</Label>
                <p className="text-xs text-muted-foreground">
                  Baslangic (BEGINNER) seviyesindeki uyelere randevu alirken gosterilir.
                </p>
                <Textarea
                  id="beginner-intro"
                  rows={4}
                  value={bookingFlow.beginnerIntroText}
                  onChange={(e) =>
                    setBookingFlow((prev) => ({
                      ...prev,
                      beginnerIntroText: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveBookingFlow}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Seviyeye Gore Randevu Turleri */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Seviyeye Gore Randevu Turleri</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-xs text-muted-foreground">
                Her binici seviyesi icin secilebilir randevu turlerini belirleyin.
              </p>
              {RIDER_LEVELS.map((level, idx) => (
                <div key={level} className="space-y-2">
                  {idx > 0 && <Separator className="mb-4" />}
                  <Label>{RIDER_LEVEL_LABELS[level]}</Label>
                  <div className="flex flex-wrap gap-2">
                    {LEVEL_TYPE_OPTIONS.map((type) => (
                      <Button
                        key={type}
                        type="button"
                        variant={(levelTypes[level] ?? []).includes(type) ? "default" : "outline"}
                        size="sm"
                        onClick={() => toggleLevelType(level, type)}
                      >
                        {APPOINTMENT_TYPE_LABELS[type]}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveLevelTypes}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Manej Birliktelik Kurallari */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Manej Birliktelik Kurallari</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label>Aygir + Kisrak Engeli</Label>
                  <p className="text-xs text-muted-foreground">
                    Aygir ve kisrak ayni manejde bulunamaz.
                  </p>
                  <Select
                    value={arenaRules.blockStallionMareMix ? "true" : "false"}
                    onValueChange={(v) =>
                      setArenaRules((prev) => ({
                        ...prev,
                        blockStallionMareMix: v === "true",
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Acik</SelectItem>
                      <SelectItem value="false">Kapali</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Seviye Karisimi Politikasi</Label>
                  <p className="text-xs text-muted-foreground">
                    Baslangic + ileri seviye ayni manejde olursa ne olsun?
                  </p>
                  <Select
                    value={arenaRules.levelMixPolicy}
                    onValueChange={(v) =>
                      setArenaRules((prev) => ({
                        ...prev,
                        levelMixPolicy: v as ArenaLevelMixPolicy,
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {MIX_POLICIES.map((policy) => (
                        <SelectItem key={policy} value={policy}>
                          {ARENA_LEVEL_MIX_POLICY_LABELS[policy]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="group-quota">Gruplu Binis Kotasi</Label>
                  <p className="text-xs text-muted-foreground">
                    Gruplu binis saat basi kota (maks kisi).
                  </p>
                  <Input
                    id="group-quota"
                    type="number"
                    min={1}
                    max={30}
                    value={arenaRules.groupRideQuota}
                    onChange={(e) =>
                      setArenaRules((prev) => ({
                        ...prev,
                        groupRideQuota: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveArenaRules}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Iptal Cezasi */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Ban className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Iptal Cezasi</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Iptal suresi gectikten sonra yapilan uye iptallerinde uygulanir.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Iptal Cezasi</Label>
                  <Select
                    value={penalty.cancellationPenaltyEnabled ? "true" : "false"}
                    onValueChange={(v) =>
                      setPenalty((prev) => ({
                        ...prev,
                        cancellationPenaltyEnabled: v === "true",
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Acik</SelectItem>
                      <SelectItem value="false">Kapali</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="penalty-amount">Ceza Tutari (TL)</Label>
                  <Input
                    id="penalty-amount"
                    type="number"
                    min={0}
                    value={penalty.cancellationPenaltyAmount}
                    onChange={(e) =>
                      setPenalty((prev) => ({
                        ...prev,
                        cancellationPenaltyAmount: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSavePenalty}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Misafir Gezinti */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Footprints className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Misafir Gezinti</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="guest-price">Gezinti Ucreti (TL)</Label>
                  <Input
                    id="guest-price"
                    type="number"
                    min={0}
                    value={guestRide.guestRidePrice}
                    onChange={(e) =>
                      setGuestRide((prev) => ({
                        ...prev,
                        guestRidePrice: Number(e.target.value),
                      }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="guest-duration">Gezinti Suresi (dk)</Label>
                  <Input
                    id="guest-duration"
                    type="number"
                    min={5}
                    max={120}
                    value={guestRide.guestRideDurationMinutes}
                    onChange={(e) =>
                      setGuestRide((prev) => ({
                        ...prev,
                        guestRideDurationMinutes: Number(e.target.value),
                      }))
                    }
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveGuestRide}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* WhatsApp Asistan */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">WhatsApp Asistan</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Uye iletisim butonu ve misafir sira bildirimleri icin kullanilir.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>WhatsApp Asistan</Label>
                  <Select
                    value={whatsapp.whatsappEnabled ? "true" : "false"}
                    onValueChange={(v) =>
                      setWhatsapp((prev) => ({
                        ...prev,
                        whatsappEnabled: v === "true",
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Acik</SelectItem>
                      <SelectItem value="false">Kapali</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="whatsapp-number">WhatsApp Numarasi</Label>
                  <Input
                    id="whatsapp-number"
                    value={whatsapp.whatsappNumber}
                    onChange={(e) =>
                      setWhatsapp((prev) => ({
                        ...prev,
                        whatsappNumber: e.target.value,
                      }))
                    }
                    placeholder="+905xxxxxxxxx"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveWhatsapp}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ================================================================ */}
        {/* Federasyon */}
        {/* ================================================================ */}
        <motion.div variants={sectionVariants}>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-muted-foreground" />
                <CardTitle className="text-base">Federasyon</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="federation-url">Federasyon Sayfasi URL</Label>
                <p className="text-xs text-muted-foreground">
                  Uye panelindeki Federasyon sayfasinda gomulu gosterilir.
                </p>
                <Input
                  id="federation-url"
                  value={federationUrl}
                  onChange={(e) => setFederationUrl(e.target.value)}
                  placeholder="https://www.binicilik.org.tr"
                />
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveFederation}>
                  <Save className="mr-1 h-4 w-4" />
                  Kaydet
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
