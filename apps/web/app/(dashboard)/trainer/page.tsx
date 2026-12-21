"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  CalendarCheck,
  Users,
  BarChart3,
  ClipboardList,
  Clock,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MapPin,
  FileText,
  Star,
  MessageSquare,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import {
  LessonCard,
  type LessonData,
  type LessonStatus,
  type EvaluationSummary,
} from "@/components/trainer/lesson-card";
import {
  EvaluationFormDialog,
  type LessonInfo,
  type EvaluationData,
} from "@/components/trainer/evaluation-form-dialog";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import {
  useAppointments,
  useClubUsers,
  useTrainerNotes,
  useTrainerFeedbacks,
  useLessonPackages,
  useClubMutation,
} from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap, useArenaMap } from "@/lib/hooks/use-entity-maps";

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(date: Date): string {
  const days = [
    "Pazar",
    "Pazartesi",
    "Salı",
    "Çarşamba",
    "Perşembe",
    "Cuma",
    "Cumartesi",
  ];
  const months = [
    "Ocak",
    "Şubat",
    "Mart",
    "Nisan",
    "Mayıs",
    "Haziran",
    "Temmuz",
    "Ağustos",
    "Eylül",
    "Ekim",
    "Kasım",
    "Aralık",
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}, ${days[date.getDay()]}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  // Firestore Timestamp
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate();
  }
  return null;
}

function getPerformanceColor(value: number): string {
  if (value <= 3) return "text-red-600";
  if (value <= 5) return "text-orange-600";
  if (value <= 7) return "text-yellow-600";
  if (value <= 9) return "text-green-600";
  return "text-blue-600";
}

function getPerformanceBgColor(value: number): string {
  if (value <= 3) return "bg-red-100";
  if (value <= 5) return "bg-orange-100";
  if (value <= 7) return "bg-yellow-100";
  if (value <= 9) return "bg-green-100";
  return "bg-blue-100";
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface PastEvaluation {
  id: string;
  riderName: string;
  date: string;
  performance: number;
  notes: string;
  levelUpRecommend: boolean;
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function TrainerDashboardPage() {
  const { user, userData } = useAuth();
  const { data: rawAppointments, loading: appointmentsLoading } = useAppointments();
  const { data: rawUsers } = useClubUsers();
  const { data: rawTrainerNotes, loading: notesLoading } = useTrainerNotes();
  const { updateItem: updateAppointment } = useClubMutation("appointments");
  const { addItem: addTrainerNote, updateItem: updateTrainerNote } = useClubMutation("trainerNotes");
  const { data: lessonPackages } = useLessonPackages();
  const { updateItem: updatePackage } = useClubMutation("lessonPackages");
  const { addItem: addTask } = useClubMutation("tasks");
  const { addItem: addNotification } = useClubMutation("notifications");
  const { data: rawTrainerFeedbacks } = useTrainerFeedbacks();

  // trainerId: hem Firebase UID hem de Firestore doc ID ile eslestir
  const trainerIds = useMemo(() => {
    const ids = new Set<string>();
    if (user?.uid) ids.add(user.uid);
    if (userData?.id) ids.add(userData.id as string);
    return ids;
  }, [user?.uid, userData?.id]);

  const dataLoading = appointmentsLoading || notesLoading;

  const [currentDate, setCurrentDate] = useState(new Date());
  const [lessonOverrides, setLessonOverrides] = useState<
    Record<string, Partial<LessonData>>
  >({});
  const [evaluations, setEvaluations] = useState<
    Record<string, EvaluationSummary>
  >({});
  const [evaluationDialogOpen, setEvaluationDialogOpen] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState<LessonData | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [existingEvalData, setExistingEvalData] = useState<EvaluationData | undefined>(undefined);
  const [pastEvaluationsOpen, setPastEvaluationsOpen] = useState(false);
  const [feedbacksOpen, setFeedbacksOpen] = useState(false);
  const [showCancelled, setShowCancelled] = useState(false);
  const [expandedPastEvaluation, setExpandedPastEvaluation] = useState<
    string | null
  >(null);

  // ---------- Lookup maps (shared hooks) ----------
  const horseMap = useHorseMap();
  const userMap = useUserMap();
  const arenaMap = useArenaMap();

  // ---------- Build lessons from Firestore data ----------
  const lessons: LessonData[] = useMemo(() => {
    if (trainerIds.size === 0) return [];

    return rawAppointments
      .filter((apt) => {
        // Filter by trainer (support both Firebase UID and Firestore doc ID)
        if (!trainerIds.has(apt.trainerId as string)) return false;
        // Filter by current date
        const aptDate = toDate(apt.date) || toDate(apt.startTime);
        if (!aptDate) return false;
        return isSameDay(aptDate, currentDate);
      })
      .map((apt) => {
        const id = apt.id as string;
        const startTime = typeof apt.startTime === "string" ? apt.startTime : (() => { const d = toDate(apt.startTime); return d ? `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}` : ""; })();
        const endTime = typeof apt.endTime === "string" ? apt.endTime : (() => { const d = toDate(apt.endTime); return d ? `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}` : ""; })();
        // Calculate duration
        let duration = 60;
        if (apt.durationMinutes) {
          duration = apt.durationMinutes as number;
        } else if (startTime && endTime) {
          const [sh, sm] = startTime.split(":").map(Number);
          const [eh, em] = endTime.split(":").map(Number);
          duration = (eh * 60 + em) - (sh * 60 + sm);
        }

        const riderName =
          userMap[apt.riderId as string] ||
          "Bilinmeyen Binici";
        const horseName =
          horseMap[apt.horseId as string] ||
          "Bilinmeyen At";
        const arenaName =
          arenaMap[apt.arenaId as string] ||
          "Bilinmeyen Manej";

        // Map status
        let status: LessonStatus = "PENDING";
        const aptStatus = (apt.status as string || "").toUpperCase();
        if (aptStatus === "COMPLETED") status = "COMPLETED";
        else if (aptStatus === "CONFIRMED") status = "CONFIRMED";
        else if (aptStatus === "IN_PROGRESS") status = "IN_PROGRESS";
        else if (aptStatus === "NO_SHOW") status = "NO_SHOW";
        else if (aptStatus === "CANCELLED") status = "CANCELLED" as LessonStatus;

        // Find rider level from users
        const riderUser = rawUsers.find((u) => (u.id as string) === (apt.riderId as string));
        let riderLevel = "Başlangıç";
        if (riderUser) {
          const level = (riderUser.riderLevel as string || "").toUpperCase();
          if (level === "INTERMEDIATE") riderLevel = "Orta";
          else if (level === "ADVANCED") riderLevel = "İleri";
        }

        // Check if there's a trainer note (evaluation) for this appointment
        const hasEvaluation = rawTrainerNotes.some(
          (note) => (note.appointmentId as string) === id
        );

        const override = lessonOverrides[id] || {};

        return {
          id,
          startTime: startTime.slice(0, 5),
          endTime: endTime.slice(0, 5),
          duration,
          riderName,
          riderLevel,
          horseName,
          arenaName,
          status: override.status || status,
          hasEvaluation: override.hasEvaluation ?? hasEvaluation,
          cancelReason: (apt.cancelReason as string) || undefined,
          cancelledBy: (apt.cancelledBy as string) || undefined,
          riderId: (apt.riderId as string) || "",
        } as LessonData;
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [
    rawAppointments,
    currentDate,
    trainerIds,
    horseMap,
    userMap,
    arenaMap,
    rawUsers,
    rawTrainerNotes,
    lessonOverrides,
  ]);

  // ---------- Visible lessons (toggle cancelled) ----------
  const visibleLessons = useMemo(() => {
    if (showCancelled) return lessons;
    return lessons.filter((l) => l.status !== "CANCELLED");
  }, [lessons, showCancelled]);

  const hasCancelledLessons = useMemo(
    () => lessons.some((l) => l.status === "CANCELLED"),
    [lessons]
  );

  // ---------- Past evaluations from trainerNotes ----------
  const pastEvaluations: PastEvaluation[] = useMemo(() => {
    return rawTrainerNotes
      .filter((note) => {
        return trainerIds.has(note.trainerId as string) && note.performance;
      })
      .map((note) => {
        const riderId = note.riderId as string;
        const riderName =
          userMap[riderId] || "Bilinmeyen Binici";
        const noteDate = toDate(note.date) || toDate(note.createdAt);
        const dateStr = noteDate
          ? noteDate.toLocaleDateString("tr-TR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })
          : "";
        return {
          id: note.id as string,
          riderName,
          date: dateStr,
          performance: (note.performance as number) || 0,
          notes: (note.notes as string) || "",
          levelUpRecommend: (note.levelUpRecommend as boolean) || false,
        };
      })
      .slice(0, 10);
  }, [rawTrainerNotes, trainerIds, userMap]);

  // ---------- Trainer feedbacks from riders ----------
  const myFeedbacks = useMemo(() => {
    return rawTrainerFeedbacks
      .filter((fb) => trainerIds.has(fb.trainerId as string))
      .map((fb) => {
        const riderId = fb.riderId as string;
        const riderName = (fb.isAnonymous as boolean)
          ? "Anonim"
          : (userMap[riderId] || "Bilinmeyen Binici");
        const fbDate = toDate(fb.date) || toDate(fb.createdAt);
        const dateStr = fbDate
          ? fbDate.toLocaleDateString("tr-TR", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })
          : "";
        return {
          id: fb.id as string,
          riderName,
          date: dateStr,
          rating: (fb.rating as number) || 0,
          communication: (fb.communication as number) || 0,
          punctuality: (fb.punctuality as number) || 0,
          teaching: (fb.teaching as number) || 0,
          comment: (fb.comment as string) || "",
          isAnonymous: (fb.isAnonymous as boolean) || false,
          dateTimestamp: fbDate?.getTime() ?? 0,
        };
      })
      .sort((a, b) => b.dateTimestamp - a.dateTimestamp);
  }, [rawTrainerFeedbacks, trainerIds, userMap]);

  const feedbackAvgRating = useMemo(() => {
    if (myFeedbacks.length === 0) return 0;
    const sum = myFeedbacks.reduce((acc, fb) => acc + fb.rating, 0);
    return Math.round((sum / myFeedbacks.length) * 10) / 10;
  }, [myFeedbacks]);

  const recentFeedbacks = useMemo(() => myFeedbacks.slice(0, 5), [myFeedbacks]);

  // ---------- Build evaluations map from trainerNotes ----------
  useEffect(() => {
    const evalMap: Record<string, EvaluationSummary> = {};
    rawTrainerNotes.forEach((note) => {
      const aptId = note.appointmentId as string;
      if (aptId && note.performance) {
        evalMap[aptId] = {
          performance: (note.performance as number) || 0,
          notes: (note.notes as string) || "",
          levelUpRecommend: (note.levelUpRecommend as boolean) || false,
        };
      }
    });
    setEvaluations(evalMap);
  }, [rawTrainerNotes]);

  // ---------- Summary stats ----------
  const stats = useMemo(() => {
    const todayLessons = visibleLessons.length;
    const activeRiders = new Set(
      lessons
        .filter((l) => l.status !== "NO_SHOW" && l.status !== "CANCELLED")
        .map((l) => l.riderName)
    ).size;
    const pendingEvaluations = lessons.filter(
      (l) => l.status === "COMPLETED" && !l.hasEvaluation
    ).length;

    // Weekly lessons: count appointments for this week
    const now = new Date();
    const dayOfWeek = now.getDay();
    const monday = new Date(now);
    monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    monday.setHours(0, 0, 0, 0);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    sunday.setHours(23, 59, 59, 999);

    const weeklyLessons = rawAppointments.filter((apt) => {
      if (!trainerIds.has(apt.trainerId as string)) return false;
      const aptDate = toDate(apt.date) || toDate(apt.startTime);
      if (!aptDate) return false;
      return aptDate >= monday && aptDate <= sunday;
    }).length;

    return {
      todayLessons,
      activeRiders,
      weeklyLessons,
      pendingEvaluations,
    };
  }, [lessons, visibleLessons, rawAppointments, trainerIds]);

  const summaryCards = [
    {
      title: "Bugünün Dersleri",
      value: stats.todayLessons,
      icon: CalendarCheck,
      bgColor: "bg-blue-500/10",
      iconColor: "text-blue-500",
      borderColor: "border-blue-500/20",
    },
    {
      title: "Aktif Biniciler",
      value: stats.activeRiders,
      icon: Users,
      bgColor: "bg-green-500/10",
      iconColor: "text-green-500",
      borderColor: "border-green-500/20",
    },
    {
      title: "Haftalık Ders",
      value: stats.weeklyLessons,
      icon: BarChart3,
      bgColor: "bg-purple-500/10",
      iconColor: "text-purple-500",
      borderColor: "border-purple-500/20",
    },
    {
      title: "Değerlendirme Bekleyen",
      value: stats.pendingEvaluations,
      icon: ClipboardList,
      bgColor: "bg-orange-500/10",
      iconColor: "text-orange-500",
      borderColor: "border-orange-500/20",
    },
  ];

  // ---------- Actions ----------

  const handleStartLesson = useCallback(
    async (lessonId: string) => {
      try {
        await updateAppointment(lessonId, { status: "IN_PROGRESS" });
      } catch {}
      setLessonOverrides((prev) => ({
        ...prev,
        [lessonId]: {
          ...prev[lessonId],
          status: "IN_PROGRESS" as LessonStatus,
        },
      }));
    },
    [updateAppointment]
  );

  const handleFinishLesson = useCallback(
    (lessonId: string) => {
      const lesson = lessons.find((l) => l.id === lessonId);
      if (!lesson) return;

      if (lesson.status === "IN_PROGRESS") {
        setLessonOverrides((prev) => ({
          ...prev,
          [lessonId]: {
            ...prev[lessonId],
            status: "COMPLETED" as LessonStatus,
          },
        }));
      }

      setEditingNoteId(null);
      setExistingEvalData(undefined);
      setSelectedLesson(lesson);
      setEvaluationDialogOpen(true);
    },
    [lessons]
  );

  const handleViewEvaluation = useCallback(
    (lessonId: string) => {
      const lesson = lessons.find((l) => l.id === lessonId);
      if (!lesson) return;

      // Find existing trainerNote for this appointment
      const existingNote = rawTrainerNotes.find(
        (note) => (note.appointmentId as string) === lessonId
      );

      if (existingNote) {
        setEditingNoteId(existingNote.id as string);
        setExistingEvalData({
          performance: (existingNote.performance as number) || 0,
          notes: (existingNote.notes as string) || (existingNote.content as string) || "",
          levelUpRecommend: (existingNote.levelUpRecommend as boolean) || false,
          levelUpReason: (existingNote.levelUpReason as string) || undefined,
        });
      } else {
        setEditingNoteId(null);
        setExistingEvalData(undefined);
      }

      setSelectedLesson(lesson);
      setEvaluationDialogOpen(true);
    },
    [lessons, rawTrainerNotes]
  );

  const handleEvaluationSubmit = useCallback(
    async (data: EvaluationData) => {
      if (!selectedLesson) return;

      try {
        const apt = rawAppointments.find((a) => (a.id as string) === selectedLesson.id);

        if (editingNoteId) {
          // ── Mevcut notu güncelle (düzenleme modu) ──
          await updateTrainerNote(editingNoteId, {
            performance: data.performance,
            notes: data.notes,
            levelUpRecommend: data.levelUpRecommend,
          });
        } else {
          // ── Yeni not oluştur (ilk değerlendirme) ──
          await addTrainerNote({
            appointmentId: selectedLesson.id,
            trainerId: userData?.id || user?.uid || "",
            riderId: (apt?.riderId as string) || "",
            horseId: (apt?.horseId as string) || "",
            performance: data.performance,
            notes: data.notes,
            levelUpRecommend: data.levelUpRecommend,
            date: new Date(),
          });
          await updateAppointment(selectedLesson.id, { status: "COMPLETED" });

          // Chain 1: Increment usedLessons in the related lesson package
          if (apt?.packageId) {
            try {
              const pkg = lessonPackages.find(
                (p) => (p.id as string) === (apt.packageId as string)
              );
              if (pkg) {
                const currentUsed = (pkg.usedLessons as number) || 0;
                await updatePackage(apt.packageId as string, {
                  usedLessons: currentUsed + 1,
                });
              }
            } catch (pkgErr) {
              console.error("Ders paketi güncellenemedi:", pkgErr);
            }
          }

          // Chain 2: Create groom task for post-lesson horse care
          if (apt?.horseId) {
            try {
              const taskHorseName = horseMap[(apt.horseId as string) || ""] || selectedLesson.horseName || "At";
              await addTask({
                title: `Ders sonrası bakım - ${taskHorseName}`,
                type: "POST_LESSON",
                horseId: apt.horseId,
                assignedTo: "",
                status: "PENDING",
                priority: "MEDIUM",
                dueDate: new Date(),
                description: `${taskHorseName} için ders sonrası soğutma ve bakım`,
              });
            } catch (taskErr) {
              console.error("Bakım görevi oluşturulamadı:", taskErr);
            }
          }

          // Chain 5: Notify admin about level-up recommendation
          if (data.levelUpRecommend) {
            try {
              await addNotification({
                type: "LEVEL_UP_RECOMMEND",
                title: "Seviye yükseltme önerisi",
                message: `${selectedLesson.riderName} için seviye yükseltme önerildi.`,
                targetRole: "ADMIN",
                isRead: false,
                relatedId: (apt?.riderId as string) || "",
                createdAt: new Date(),
              });
            } catch (notifErr) {
              console.error("Bildirim oluşturulamadı:", notifErr);
            }
          }
        }
      } catch (err) {
        console.error("Degerlendirme kaydedilemedi:", err);
      }

      setEvaluations((prev) => ({
        ...prev,
        [selectedLesson.id]: {
          performance: data.performance,
          notes: data.notes,
          levelUpRecommend: data.levelUpRecommend,
        },
      }));

      setLessonOverrides((prev) => ({
        ...prev,
        [selectedLesson.id]: {
          ...prev[selectedLesson.id],
          hasEvaluation: true,
          status: "COMPLETED" as LessonStatus,
        },
      }));

      setEvaluationDialogOpen(false);
      setSelectedLesson(null);
      setEditingNoteId(null);
      setExistingEvalData(undefined);
    },
    [selectedLesson, rawAppointments, editingNoteId, addTrainerNote, updateTrainerNote, updateAppointment, userData, user, lessonPackages, updatePackage, addTask, addNotification, horseMap]
  );

  // ---------- Date navigation ----------

  const goToPrevDay = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() - 1);
      return d;
    });
  };

  const goToNextDay = () => {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      d.setDate(d.getDate() + 1);
      return d;
    });
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  // ---------- Build lesson info for dialog ----------

  const dialogLessonInfo: LessonInfo | null = selectedLesson
    ? {
        id: selectedLesson.id,
        riderName: selectedLesson.riderName,
        riderLevel: selectedLesson.riderLevel,
        horseName: selectedLesson.horseName,
        arenaName: selectedLesson.arenaName,
        startTime: selectedLesson.startTime,
        endTime: selectedLesson.endTime,
      }
    : null;

  // ---------- Loading state ----------

  if (dataLoading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton
          variant="card"
          count={4}
          className="lg:grid-cols-4 sm:grid-cols-2"
        />
        <LoadingSkeleton variant="table" count={6} />
      </div>
    );
  }

  // ---------- Render ----------

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-8"
    >
      {/* Page Title */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <CalendarDays className="h-6 w-6" />
            Antrenör Paneli
          </h1>
          <p className="text-muted-foreground mt-1">
            Bugünün programını ve binicilerinizi yönetin
          </p>
        </div>

        {/* Date navigation */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 }}
          className="flex items-center gap-2"
        >
          <Button
            variant="outline"
            size="icon"
            onClick={goToPrevDay}
            className="h-9 w-9"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={goToToday}
            className="text-xs font-medium px-3"
          >
            Bugün
          </Button>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border bg-muted/30 min-w-[200px] justify-center">
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">
              {formatDate(currentDate)}
            </span>
          </div>
          <Button
            variant="outline"
            size="icon"
            onClick={goToNextDay}
            className="h-9 w-9"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </motion.div>
      </div>

      {/* Summary Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
      >
        {summaryCards.map((card) => (
          <motion.div
            key={card.title}
            variants={cardVariants}
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <Card
              className={cn(
                "border hover:shadow-md transition-shadow",
                card.borderColor
              )}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {card.title}
                    </p>
                    <p className="text-3xl font-bold mt-1">{card.value}</p>
                  </div>
                  <div className={cn("rounded-lg p-3", card.bgColor)}>
                    <card.icon className={cn("h-6 w-6", card.iconColor)} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Today's Schedule */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Clock className="h-5 w-5" />
              Bugünün Programı
              <Badge variant="secondary" className="ml-2 text-xs">
                {visibleLessons.length} Ders
              </Badge>
            </CardTitle>
            {hasCancelledLessons && (
              <label className="flex items-center gap-2 px-6 pb-2 cursor-pointer text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={showCancelled}
                  onChange={(e) => setShowCancelled(e.target.checked)}
                  className="rounded border-gray-300"
                />
                Iptal edilenleri goster
              </label>
            )}
          </CardHeader>
          <CardContent>
            {visibleLessons.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <CalendarDays className="h-10 w-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Bu tarihte ders bulunmamaktadır.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleLessons.map((lesson, index) => (
                  <LessonCard
                    key={lesson.id}
                    lesson={lesson}
                    evaluation={evaluations[lesson.id]}
                    onStart={handleStartLesson}
                    onFinish={handleFinishLesson}
                    onViewEvaluation={handleViewEvaluation}
                    index={index}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Past Evaluations - Collapsible */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
      >
        <Card>
          <CardHeader
            className="cursor-pointer select-none"
            onClick={() => setPastEvaluationsOpen(!pastEvaluationsOpen)}
          >
            <CardTitle className="flex items-center justify-between text-lg">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Son Değerlendirmeler
                <Badge variant="secondary" className="ml-2 text-xs">
                  {pastEvaluations.length}
                </Badge>
              </div>
              <motion.div
                animate={{ rotate: pastEvaluationsOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              </motion.div>
            </CardTitle>
          </CardHeader>

          <AnimatePresence>
            {pastEvaluationsOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <CardContent className="pt-0">
                  {pastEvaluations.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">
                      Henüz değerlendirme bulunmamaktadır.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {pastEvaluations.map((evaluation, index) => (
                        <motion.div
                          key={evaluation.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.06 }}
                          className={cn(
                            "rounded-lg border p-3 transition-colors cursor-pointer hover:bg-muted/30",
                            expandedPastEvaluation === evaluation.id && "bg-muted/20"
                          )}
                          onClick={() =>
                            setExpandedPastEvaluation(
                              expandedPastEvaluation === evaluation.id
                                ? null
                                : evaluation.id
                            )
                          }
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              {/* Avatar initials */}
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-xs font-bold">
                                {evaluation.riderName
                                  .split(" ")
                                  .map((w) => w[0])
                                  .join("")
                                  .toUpperCase()}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium">
                                    {evaluation.riderName}
                                  </p>
                                  <span className="text-xs text-muted-foreground">
                                    {evaluation.date}
                                  </span>
                                  {evaluation.levelUpRecommend && (
                                    <Badge
                                      variant="outline"
                                      className="text-[10px] bg-purple-100 text-purple-800 border-purple-200"
                                    >
                                      <ChevronUp className="h-3 w-3 mr-0.5" />
                                      Seviye Önerisi
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                                  {evaluation.notes}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              {/* Performance score circle */}
                              <div
                                className={cn(
                                  "flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold",
                                  getPerformanceBgColor(evaluation.performance),
                                  getPerformanceColor(evaluation.performance)
                                )}
                              >
                                {evaluation.performance}
                              </div>
                              {/* Star rating (out of 5) */}
                              <div className="flex items-center gap-0.5">
                                {Array.from({ length: 5 }).map((_, i) => (
                                  <Star
                                    key={i}
                                    className={cn(
                                      "h-3.5 w-3.5",
                                      i < Math.round(evaluation.performance / 2)
                                        ? "text-yellow-400 fill-yellow-400"
                                        : "text-muted"
                                    )}
                                  />
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Expanded content */}
                          <AnimatePresence>
                            {expandedPastEvaluation === evaluation.id && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <Separator className="my-3" />
                                <p className="text-sm text-muted-foreground">
                                  {evaluation.notes}
                                </p>
                                {evaluation.levelUpRecommend && (
                                  <div className="mt-2 flex items-center gap-1.5 text-xs text-purple-700 font-medium">
                                    <ChevronUp className="h-3.5 w-3.5" />
                                    Bu binici için seviye yükseltme önerildi
                                  </div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </motion.div>

      {/* Trainer Feedbacks from Riders - Collapsible */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
      >
        <Card>
          <CardHeader
            className="cursor-pointer select-none"
            onClick={() => setFeedbacksOpen(!feedbacksOpen)}
          >
            <CardTitle className="flex items-center justify-between text-lg">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Geri Bildirimler
                <Badge variant="secondary" className="ml-2 text-xs">
                  {myFeedbacks.length}
                </Badge>
                {feedbackAvgRating > 0 && (
                  <div className="flex items-center gap-1 ml-2">
                    <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                    <span className="text-sm font-medium">{feedbackAvgRating}</span>
                  </div>
                )}
              </div>
              <motion.div
                animate={{ rotate: feedbacksOpen ? 180 : 0 }}
                transition={{ duration: 0.2 }}
              >
                <ChevronDown className="h-5 w-5 text-muted-foreground" />
              </motion.div>
            </CardTitle>
          </CardHeader>

          <AnimatePresence>
            {feedbacksOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="overflow-hidden"
              >
                <CardContent className="pt-0">
                  {/* Average rating display */}
                  {feedbackAvgRating > 0 && (
                    <div className="flex items-center gap-3 mb-4 p-3 rounded-lg border bg-muted/30">
                      <div className="text-2xl font-bold text-yellow-600">
                        {feedbackAvgRating}
                      </div>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={cn(
                              "h-5 w-5",
                              i < Math.round(feedbackAvgRating)
                                ? "text-yellow-400 fill-yellow-400"
                                : "text-muted"
                            )}
                          />
                        ))}
                      </div>
                      <span className="text-sm text-muted-foreground">
                        ({myFeedbacks.length} degerlendirme)
                      </span>
                    </div>
                  )}

                  {recentFeedbacks.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">
                      Henuz geri bildirim bulunmamaktadir.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {recentFeedbacks.map((fb, index) => (
                        <motion.div
                          key={fb.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.06 }}
                          className="rounded-lg border p-3"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-xs font-bold">
                                {fb.isAnonymous
                                  ? "?"
                                  : fb.riderName
                                      .split(" ")
                                      .map((w) => w[0])
                                      .join("")
                                      .toUpperCase()}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium">
                                    {fb.riderName}
                                  </p>
                                  <span className="text-xs text-muted-foreground">
                                    {fb.date}
                                  </span>
                                </div>
                                {fb.comment && (
                                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                                    {fb.comment}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={cn(
                                    "h-3.5 w-3.5",
                                    i < fb.rating
                                      ? "text-yellow-400 fill-yellow-400"
                                      : "text-muted"
                                  )}
                                />
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>
      </motion.div>

      {/* Evaluation Form Dialog */}
      {dialogLessonInfo && (
        <EvaluationFormDialog
          open={evaluationDialogOpen}
          onOpenChange={setEvaluationDialogOpen}
          lesson={dialogLessonInfo}
          onSubmit={handleEvaluationSubmit}
          existingEvaluation={existingEvalData}
        />
      )}
    </motion.div>
  );
}
