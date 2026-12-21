"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  Search,
  ArrowUpCircle,
  Eye,
  Mail,
  Phone,
  Calendar,
  BookOpen,
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Check,
  X,
  Clock,
  Award,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { PerformanceChart } from "@/components/trainer/performance-chart";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import { useClubUsers, useTrainerNotes, useAppointments } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap } from "@/lib/hooks/use-entity-maps";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type RiderLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

const RIDER_LEVEL_LABELS: Record<RiderLevel, string> = {
  BEGINNER: "Başlangıç",
  INTERMEDIATE: "Orta",
  ADVANCED: "İleri",
};

const LEVEL_COLORS: Record<RiderLevel, string> = {
  BEGINNER: "bg-green-100 text-green-800 border-green-200",
  INTERMEDIATE: "bg-blue-100 text-blue-800 border-blue-200",
  ADVANCED: "bg-purple-100 text-purple-800 border-purple-200",
};

const LEVEL_AVATAR_COLORS: Record<RiderLevel, string> = {
  BEGINNER: "bg-green-100 text-green-700",
  INTERMEDIATE: "bg-blue-100 text-blue-700",
  ADVANCED: "bg-purple-100 text-purple-700",
};

interface Evaluation {
  id: string;
  date: string;
  performance: number;
  horseName: string;
  notes: string;
  levelUpRecommend: boolean;
  trainerName: string;
}

interface LevelChange {
  id: string;
  date: string;
  fromLevel: RiderLevel;
  toLevel: RiderLevel;
  approvedBy: string;
}

interface Rider {
  id: string;
  name: string;
  email: string;
  phone: string;
  level: RiderLevel;
  memberSince: string;
  totalLessons: number;
  avgPerformance: number;
  lastLessonDate: string;
  currentPackage: string;
  evaluations: Evaluation[];
  levelHistory: LevelChange[];
  hasLevelUpRecommend: boolean;
}

interface LevelUpRecommendation {
  riderId: string;
  riderName: string;
  currentLevel: RiderLevel;
  proposedLevel: RiderLevel;
  trainerName: string;
  reason: string;
  date: string;
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function getScoreColor(score: number): string {
  if (score <= 3) return "text-red-600 bg-red-100";
  if (score <= 5) return "text-orange-600 bg-orange-100";
  if (score <= 7) return "text-yellow-700 bg-yellow-100";
  return "text-green-600 bg-green-100";
}

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate();
  }
  return null;
}

function formatDateStr(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getNextLevel(current: RiderLevel): RiderLevel {
  if (current === "BEGINNER") return "INTERMEDIATE";
  return "ADVANCED";
}

// ---------------------------------------------------------------------------
// Level Filter Tabs
// ---------------------------------------------------------------------------

type LevelFilter = "ALL" | RiderLevel;

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function TrainerRidersPage() {
  const { data: rawUsers, loading: usersLoading } = useClubUsers();
  const { data: rawTrainerNotes, loading: notesLoading } = useTrainerNotes();
  const { data: rawAppointments, loading: appointmentsLoading } = useAppointments();

  const userMap = useUserMap();
  const horseMap = useHorseMap();

  const dataLoading = usersLoading || notesLoading || appointmentsLoading;

  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("ALL");
  const [selectedRider, setSelectedRider] = useState<Rider | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [detailTab, setDetailTab] = useState("genel");
  const [recommendationsOpen, setRecommendationsOpen] = useState(true);

  // Build riders from Firestore users
  const riders: Rider[] = useMemo(() => {
    return rawUsers
      .filter((u) => {
        const role = ((u.role as string) || "").toUpperCase();
        return role === "MEMBER";
      })
      .map((u) => {
        const userId = u.id as string;
        const displayName = (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim() || "Bilinmeyen";
        const email = (u.email as string) || "";
        const phone = (u.phone as string) || "";
        const rawLevel = ((u.riderLevel as string) || "BEGINNER").toUpperCase() as RiderLevel;
        const level: RiderLevel = ["BEGINNER", "INTERMEDIATE", "ADVANCED"].includes(rawLevel)
          ? rawLevel
          : "BEGINNER";

        const createdAt = toDate(u.createdAt);
        const memberSince = createdAt ? formatDateStr(createdAt) : "";

        // Build evaluations from trainerNotes
        const userNotes = rawTrainerNotes.filter(
          (note) => (note.riderId as string) === userId
        );
        const evaluations: Evaluation[] = userNotes
          .filter((note) => note.performance)
          .map((note) => {
            const noteDate = toDate(note.date) || toDate(note.createdAt);
            return {
              id: note.id as string,
              date: noteDate ? formatDateStr(noteDate) : "",
              performance: (note.performance as number) || 0,
              horseName: horseMap[(note.horseId as string) || ""] || "",
              notes: (note.notes as string) || "",
              levelUpRecommend: (note.levelUpRecommend as boolean) || false,
              trainerName: userMap[(note.trainerId as string) || ""] || "",
            };
          });

        // Count total lessons from appointments
        const userAppointments = rawAppointments.filter(
          (apt) => (apt.riderId as string) === userId
        );
        const totalLessons = userAppointments.length;

        // Average performance
        const perfScores = evaluations.map((e) => e.performance).filter((p) => p > 0);
        const avgPerformance =
          perfScores.length > 0
            ? Math.round((perfScores.reduce((a, b) => a + b, 0) / perfScores.length) * 10) / 10
            : 0;

        // Last lesson date
        let lastLessonDate = "";
        if (userAppointments.length > 0) {
          const dates = userAppointments
            .map((a) => toDate(a.date) || toDate(a.startTime))
            .filter(Boolean) as Date[];
          if (dates.length > 0) {
            dates.sort((a, b) => b.getTime() - a.getTime());
            lastLessonDate = formatDateStr(dates[0]);
          }
        }

        // Level up recommendation
        const hasLevelUpRecommend = evaluations.some((e) => e.levelUpRecommend);

        return {
          id: userId,
          name: displayName,
          email,
          phone,
          level,
          memberSince,
          totalLessons,
          avgPerformance,
          lastLessonDate,
          currentPackage: "",
          evaluations,
          levelHistory: [],
          hasLevelUpRecommend,
        };
      });
  }, [rawUsers, rawTrainerNotes, rawAppointments, userMap, horseMap]);

  // Build level up recommendations
  const levelUpRecommendations: LevelUpRecommendation[] = useMemo(() => {
    return riders
      .filter((r) => r.hasLevelUpRecommend)
      .map((r) => {
        const lastRecommendEval = r.evaluations.find((e) => e.levelUpRecommend);
        return {
          riderId: r.id,
          riderName: r.name,
          currentLevel: r.level,
          proposedLevel: getNextLevel(r.level),
          trainerName: lastRecommendEval?.trainerName || "",
          reason: lastRecommendEval?.notes || "",
          date: lastRecommendEval?.date || "",
        };
      });
  }, [riders]);

  // Filtering
  const filteredRiders = useMemo(() => {
    return riders.filter((rider) => {
      const matchesSearch = rider.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      const matchesLevel =
        levelFilter === "ALL" || rider.level === levelFilter;
      return matchesSearch && matchesLevel;
    });
  }, [riders, searchQuery, levelFilter]);

  const openRiderDetail = (rider: Rider) => {
    setSelectedRider(rider);
    setDetailTab("genel");
    setDetailDialogOpen(true);
  };

  if (dataLoading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton
          variant="card"
          count={6}
          className="lg:grid-cols-3 sm:grid-cols-2"
        />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Users className="h-6 w-6" />
          Biniciler
        </h1>
        <p className="text-muted-foreground mt-1">
          Tüm binicilerinizi yönetin ve ilerlemelerini takip edin
        </p>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Binici ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          {(
            [
              { key: "ALL" as LevelFilter, label: "Tümü" },
              { key: "BEGINNER" as LevelFilter, label: "Başlangıç" },
              { key: "INTERMEDIATE" as LevelFilter, label: "Orta" },
              { key: "ADVANCED" as LevelFilter, label: "İleri" },
            ] as const
          ).map((item) => (
            <motion.button
              key={item.key}
              whileTap={{ scale: 0.95 }}
              onClick={() => setLevelFilter(item.key)}
              className={cn(
                "px-3 py-1.5 text-sm font-medium rounded-md transition-colors",
                levelFilter === item.key
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.label}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Rider Count */}
      <p className="text-sm text-muted-foreground">
        {filteredRiders.length} binici listeleniyor
      </p>

      {/* Rider Grid */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        key={`${levelFilter}-${searchQuery}`}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {filteredRiders.map((rider) => (
          <motion.div
            key={rider.id}
            variants={cardVariants}
            whileHover={{ scale: 1.02, y: -2 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <Card className="relative h-full hover:shadow-md transition-shadow cursor-pointer">
              {/* Level Up Indicator */}
              {rider.hasLevelUpRecommend && (
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute top-3 right-3"
                >
                  <div className="flex items-center gap-1 bg-orange-100 text-orange-700 rounded-full px-2 py-0.5">
                    <ArrowUpCircle className="h-3.5 w-3.5" />
                    <span className="text-[10px] font-medium">Seviye Önerisi</span>
                  </div>
                </motion.div>
              )}

              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <Avatar className={cn("h-14 w-14", LEVEL_AVATAR_COLORS[rider.level])}>
                    <AvatarFallback
                      className={cn("text-lg font-bold", LEVEL_AVATAR_COLORS[rider.level])}
                    >
                      {getInitials(rider.name)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base truncate">{rider.name}</h3>
                    <Badge
                      variant="outline"
                      className={cn("text-[10px] mt-1", LEVEL_COLORS[rider.level])}
                    >
                      {RIDER_LEVEL_LABELS[rider.level]}
                    </Badge>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t">
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Toplam Ders</p>
                    <p className="text-sm font-bold mt-0.5">{rider.totalLessons}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Ort. Puan</p>
                    <p className="text-sm font-bold mt-0.5">{rider.avgPerformance}/10</p>
                  </div>
                  <div className="text-center">
                    <p className="text-xs text-muted-foreground">Son Ders</p>
                    <p className="text-sm font-bold mt-0.5">{rider.lastLessonDate ? rider.lastLessonDate.slice(0, 5) : "-"}</p>
                  </div>
                </div>

                {/* View Button */}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full mt-4"
                  onClick={() => openRiderDetail(rider)}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  Profili Gör
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {filteredRiders.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-12 text-muted-foreground"
        >
          <Users className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>Aramanızla eşleşen binici bulunamadı.</p>
        </motion.div>
      )}

      {/* ---------- Level Up Recommendations Section ---------- */}
      {levelUpRecommendations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardHeader
              className="cursor-pointer"
              onClick={() => setRecommendationsOpen(!recommendationsOpen)}
            >
              <CardTitle className="flex items-center justify-between text-lg">
                <div className="flex items-center gap-2">
                  <ArrowUpCircle className="h-5 w-5 text-orange-500" />
                  Seviye Yükseltme Önerileri
                  <Badge variant="secondary" className="ml-1">
                    {levelUpRecommendations.length}
                  </Badge>
                </div>
                {recommendationsOpen ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </CardTitle>
            </CardHeader>
            <AnimatePresence>
              {recommendationsOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <CardContent className="pt-0">
                    <div className="space-y-3">
                      {levelUpRecommendations.map((rec) => (
                        <motion.div
                          key={rec.riderId}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="flex items-center justify-between rounded-lg border p-4"
                        >
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-orange-100 text-orange-700 text-sm font-bold">
                                {getInitials(rec.riderName)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="font-medium text-sm">{rec.riderName}</p>
                              <div className="flex items-center gap-1 mt-0.5">
                                <Badge
                                  variant="outline"
                                  className={cn("text-[10px]", LEVEL_COLORS[rec.currentLevel])}
                                >
                                  {RIDER_LEVEL_LABELS[rec.currentLevel]}
                                </Badge>
                                <TrendingUp className="h-3 w-3 text-orange-500" />
                                <Badge
                                  variant="outline"
                                  className={cn("text-[10px]", LEVEL_COLORS[rec.proposedLevel])}
                                >
                                  {RIDER_LEVEL_LABELS[rec.proposedLevel]}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground mt-1 truncate">
                                {rec.trainerName}: {rec.reason}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 ml-3 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 border-green-200 hover:bg-green-50"
                              disabled
                              title="Sadece admin onaylayabilir"
                            >
                              <Check className="h-4 w-4 mr-1" />
                              Onayla
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-200 hover:bg-red-50"
                              disabled
                              title="Sadece admin reddedebilir"
                            >
                              <X className="h-4 w-4 mr-1" />
                              Reddet
                            </Button>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-3">
                      Not: Seviye değişiklikleri yalnızca admin tarafından onaylanabilir.
                    </p>
                  </CardContent>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </motion.div>
      )}

      {/* ---------- Rider Detail Dialog ---------- */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          {selectedRider && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4">
                  <Avatar className={cn("h-16 w-16", LEVEL_AVATAR_COLORS[selectedRider.level])}>
                    <AvatarFallback
                      className={cn("text-xl font-bold", LEVEL_AVATAR_COLORS[selectedRider.level])}
                    >
                      {getInitials(selectedRider.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <DialogTitle className="text-xl">{selectedRider.name}</DialogTitle>
                    <DialogDescription className="mt-1">
                      <Badge
                        variant="outline"
                        className={cn("text-xs", LEVEL_COLORS[selectedRider.level])}
                      >
                        {RIDER_LEVEL_LABELS[selectedRider.level]}
                      </Badge>
                    </DialogDescription>
                    <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                      {selectedRider.email && (
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {selectedRider.email}
                        </span>
                      )}
                      {selectedRider.phone && (
                        <span className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {selectedRider.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </DialogHeader>

              <Tabs value={detailTab} onValueChange={setDetailTab} className="mt-4">
                <TabsList className="w-full grid grid-cols-3">
                  <TabsTrigger value="genel">Genel</TabsTrigger>
                  <TabsTrigger value="degerlendirmeler">Değerlendirmeler</TabsTrigger>
                  <TabsTrigger value="ilerleme">İlerleme</TabsTrigger>
                </TabsList>

                {/* Genel Tab */}
                <AnimatePresence mode="wait">
                  <TabsContent value="genel" key="genel">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-4 pt-2"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">Üyelik Tarihi</p>
                          <p className="text-sm font-medium flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {selectedRider.memberSince || "-"}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">Mevcut Paket</p>
                          <p className="text-sm font-medium flex items-center gap-1">
                            <BookOpen className="h-3.5 w-3.5" />
                            {selectedRider.currentPackage || "-"}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">Toplam Ders</p>
                          <p className="text-sm font-medium">{selectedRider.totalLessons}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">Ortalama Performans</p>
                          <p className="text-sm font-medium">{selectedRider.avgPerformance}/10</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">Son Ders</p>
                          <p className="text-sm font-medium">{selectedRider.lastLessonDate || "-"}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-xs text-muted-foreground">Seviye</p>
                          <Badge
                            variant="outline"
                            className={cn("text-xs", LEVEL_COLORS[selectedRider.level])}
                          >
                            {RIDER_LEVEL_LABELS[selectedRider.level]}
                          </Badge>
                        </div>
                      </div>
                      <Separator />
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">İletişim Bilgileri</p>
                        <div className="space-y-1">
                          {selectedRider.email && (
                            <p className="text-sm flex items-center gap-2">
                              <Mail className="h-4 w-4 text-muted-foreground" />
                              {selectedRider.email}
                            </p>
                          )}
                          {selectedRider.phone && (
                            <p className="text-sm flex items-center gap-2">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              {selectedRider.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  </TabsContent>

                  {/* Değerlendirmeler Tab */}
                  <TabsContent value="degerlendirmeler" key="degerlendirmeler">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-3 pt-2"
                    >
                      {selectedRider.evaluations.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-8">
                          Henüz değerlendirme yok.
                        </p>
                      ) : (
                        selectedRider.evaluations.map((ev, idx) => (
                          <motion.div
                            key={ev.id}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            className="flex items-start gap-3 border rounded-lg p-3"
                          >
                            {/* Score Circle */}
                            <div
                              className={cn(
                                "flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold shrink-0",
                                getScoreColor(ev.performance)
                              )}
                            >
                              {ev.performance}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {ev.date}
                                </span>
                                {ev.horseName && (
                                  <span className="text-xs text-muted-foreground">
                                    At: {ev.horseName}
                                  </span>
                                )}
                                {ev.trainerName && (
                                  <span className="text-xs text-muted-foreground">
                                    - {ev.trainerName}
                                  </span>
                                )}
                                {ev.levelUpRecommend && (
                                  <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-[10px]">
                                    <ArrowUpCircle className="h-3 w-3 mr-0.5" />
                                    Seviye Önerisi
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm mt-1">{ev.notes}</p>
                            </div>
                          </motion.div>
                        ))
                      )}
                    </motion.div>
                  </TabsContent>

                  {/* İlerleme Tab */}
                  <TabsContent value="ilerleme" key="ilerleme">
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="pt-2"
                    >
                      {selectedRider.evaluations.length > 0 ? (
                        <PerformanceChart
                          evaluations={selectedRider.evaluations.map((ev) => ({
                            date: ev.date,
                            performance: ev.performance,
                            horseName: ev.horseName,
                          }))}
                        />
                      ) : (
                        <div className="text-center py-8">
                          <Award className="h-10 w-10 mx-auto mb-2 text-muted-foreground opacity-30" />
                          <p className="text-sm text-muted-foreground">
                            Henüz yeterli veri yok.
                          </p>
                        </div>
                      )}
                    </motion.div>
                  </TabsContent>
                </AnimatePresence>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
