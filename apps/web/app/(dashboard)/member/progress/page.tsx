"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  TrendingUp,
  BookOpen,
  Star,
  Trophy,
  Calendar,
  ChevronDown,
  ChevronUp,
  User,
  Hexagon,
  Clock,
  MapPin,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { LevelProgression } from "@/components/member/level-progression";
import { cn } from "@/lib/utils";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { RIDER_LEVEL_LABELS } from "@benimkulubum/shared";
import type { RiderLevel } from "@benimkulubum/shared";
import { useAuth } from "@/lib/auth-context";
import { useTrainerNotes } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap, useArenaMap } from "@/lib/hooks/use-entity-maps";

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000);
  }
  return null;
}

interface Evaluation {
  id: string;
  date: Date;
  trainerName: string;
  horseName: string;
  arenaName: string;
  score: number;
  type: string;
  startTime: string;
  notes: string;
  levelUpRecommend: boolean;
}

const TYPE_LABELS: Record<string, string> = {
  LESSON: "Ders",
  TRAINING: "Antrenman",
  FREE_RIDE: "Serbest Biniş",
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatShortDate(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "short",
  });
}

function getScoreColor(score: number): string {
  if (score >= 8) return "text-green-600 bg-green-100 border-green-200";
  if (score >= 6) return "text-yellow-600 bg-yellow-100 border-yellow-200";
  return "text-red-600 bg-red-100 border-red-200";
}

function getScoreDotColor(score: number): string {
  if (score >= 8) return "bg-green-500";
  if (score >= 6) return "bg-yellow-500";
  return "bg-red-500";
}

// ---------------------------------------------------------------------------
// Custom Recharts Tooltip
// ---------------------------------------------------------------------------

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md text-sm">
      <p className="font-semibold">{data.fullDate}</p>
      <p className="text-muted-foreground text-xs mt-1">
        Puan: <span className="font-bold text-foreground">{data.score}/10</span>
      </p>
      <p className="text-muted-foreground text-xs">At: {data.horse}</p>
      {data.notes && (
        <p className="text-muted-foreground text-xs mt-1 max-w-[200px] line-clamp-2">
          {data.notes}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function MemberProgressPage() {
  const { user, userData } = useAuth();
  const { data: allNotes, loading: loadingNotes } = useTrainerNotes();
  const userLookup = useUserMap();
  const horseLookup = useHorseMap();
  const arenaLookup = useArenaMap();

  const [expandedEvalId, setExpandedEvalId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const loading = loadingNotes;

  // Map Firestore data to evaluations
  const evaluations: Evaluation[] = useMemo(() => {
    if (!user?.uid) return [];
    return allNotes
      .filter((n) => n.riderId === user.uid)
      .map((n) => {
        const date = toDate(n.createdAt || n.date) || new Date();
        return {
          id: n.id as string,
          date,
          trainerName: userLookup[(n.trainerId as string) || ""] || "-",
          horseName: horseLookup[(n.horseId as string) || ""] || "-",
          arenaName: arenaLookup[(n.arenaId as string) || ""] || "-",
          score: Number(n.performance) || 0,
          type: (n.type as string) || "LESSON",
          startTime: date ? date.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }) : "",
          notes: (n.notes as string) || "",
          levelUpRecommend: n.levelUpRecommend === true,
        };
      })
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [allNotes, user?.uid, horseLookup, arenaLookup, userLookup]);

  // Current level from userData
  const currentLevel: RiderLevel = (userData?.riderLevel as RiderLevel) || "BEGINNER";
  const hasLevelRecommendation = evaluations.some((e) => e.levelUpRecommend);

  // Compute stats
  const stats = useMemo(() => {
    const total = evaluations.length;
    if (total === 0) return { total: 0, avgScore: 0, maxScore: 0, thisMonth: 0 };
    const avgScore =
      evaluations.reduce((sum, e) => sum + e.score, 0) / total;
    const maxScore = Math.max(...evaluations.map((e) => e.score));
    const thisMonth = evaluations.filter((e) => {
      const now = new Date();
      return (
        e.date.getMonth() === now.getMonth() &&
        e.date.getFullYear() === now.getFullYear()
      );
    }).length;
    return { total, avgScore, maxScore, thisMonth };
  }, [evaluations]);

  // Chart data (chronological order)
  const chartData = useMemo(() => {
    return [...evaluations]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((e) => ({
        date: formatShortDate(e.date),
        fullDate: formatDate(e.date),
        score: e.score,
        horse: e.horseName,
        notes: e.notes,
      }));
  }, [evaluations]);

  // Recent evaluations (last 10, descending)
  const recentEvaluations = useMemo(() => {
    return evaluations.slice(0, 10);
  }, [evaluations]);

  // Full history (descending)
  const fullHistory = evaluations;

  const statCards = [
    {
      title: "Toplam Ders",
      value: stats.total.toString(),
      icon: BookOpen,
      bgColor: "bg-blue-500/10",
      iconColor: "text-blue-500",
      borderColor: "border-blue-500/20",
    },
    {
      title: "Ortalama Puan",
      value: stats.total > 0 ? `${stats.avgScore.toFixed(1)}/10` : "-",
      icon: Star,
      bgColor: "bg-yellow-500/10",
      iconColor: "text-yellow-500",
      borderColor: "border-yellow-500/20",
    },
    {
      title: "En Yüksek Puan",
      value: stats.total > 0 ? `${stats.maxScore}/10` : "-",
      icon: Trophy,
      bgColor: "bg-green-500/10",
      iconColor: "text-green-500",
      borderColor: "border-green-500/20",
    },
    {
      title: "Bu Ay Ders",
      value: stats.thisMonth.toString(),
      icon: Calendar,
      bgColor: "bg-purple-500/10",
      iconColor: "text-purple-500",
      borderColor: "border-purple-500/20",
    },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={4} className="lg:grid-cols-4 sm:grid-cols-2" />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-8"
    >
      {/* Page Title */}
      <motion.h1
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="text-2xl font-bold flex items-center gap-2"
      >
        <TrendingUp className="h-6 w-6" />
        İlerleme
      </motion.h1>

      {/* Level Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Seviye Bilgisi</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <Badge className="bg-primary text-primary-foreground px-4 py-1.5 text-sm font-semibold">
                {RIDER_LEVEL_LABELS[currentLevel] || currentLevel}
              </Badge>
              <span className="text-sm text-muted-foreground">
                Mevcut Seviye: {RIDER_LEVEL_LABELS[currentLevel] || currentLevel}
              </span>
            </div>

            <LevelProgression
              currentLevel={currentLevel}
              hasRecommendation={hasLevelRecommendation}
            />

            {hasLevelRecommendation && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="flex items-center gap-3 rounded-lg border border-green-200 bg-green-50 p-3"
              >
                <TrendingUp className="h-5 w-5 text-green-600 shrink-0" />
                <p className="text-sm font-medium text-green-800">
                  Antrenörünüz seviye yükseltme önerisinde bulundu!
                </p>
              </motion.div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {statCards.map((card) => (
          <motion.div
            key={card.title}
            variants={cardVariants}
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <Card className={cn("border", card.borderColor, "hover:shadow-md transition-shadow")}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">{card.title}</p>
                    <p className="text-2xl font-bold mt-1">{card.value}</p>
                  </div>
                  <div className={cn("rounded-lg p-3", card.bgColor)}>
                    <card.icon className={cn("h-5 w-5", card.iconColor)} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Performance Chart */}
      {chartData.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Performans Grafiği
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted/50" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                    />
                    <YAxis
                      domain={[0, 10]}
                      tick={{ fontSize: 11 }}
                      className="text-muted-foreground"
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine
                      y={stats.avgScore}
                      stroke="hsl(var(--muted-foreground))"
                      strokeDasharray="5 5"
                      label={{
                        value: `Ort: ${stats.avgScore.toFixed(1)}`,
                        position: "right",
                        fontSize: 11,
                        fill: "hsl(var(--muted-foreground))",
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ fill: "hsl(var(--primary))", strokeWidth: 0, r: 4 }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Recent Evaluations Timeline */}
      {recentEvaluations.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Star className="h-5 w-5" />
                Son Değerlendirmeler
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {recentEvaluations.map((ev, index) => {
                  const isExpanded = expandedEvalId === ev.id;
                  return (
                    <motion.div
                      key={ev.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.05 }}
                    >
                      <button
                        onClick={() =>
                          setExpandedEvalId(isExpanded ? null : ev.id)
                        }
                        className="w-full text-left"
                      >
                        <div
                          className={cn(
                            "flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 rounded-lg border p-3 transition-colors hover:bg-muted/50",
                            isExpanded && "bg-muted/30 border-primary/30"
                          )}
                        >
                          {/* Top row on mobile: dot + date + expand icon */}
                          <div className="flex items-center gap-3 sm:contents">
                            {/* Timeline dot */}
                            <div className="flex flex-col items-center shrink-0">
                              <div
                                className={cn(
                                  "h-3 w-3 rounded-full",
                                  getScoreDotColor(ev.score)
                                )}
                              />
                              {index < recentEvaluations.length - 1 && (
                                <div className="hidden sm:block w-px h-4 bg-muted-foreground/20 mt-1" />
                              )}
                            </div>

                            {/* Date */}
                            <div className="shrink-0 sm:w-20">
                              <p className="text-xs font-medium">
                                {formatDate(ev.date)}
                              </p>
                            </div>

                            {/* Expand icon - mobile only (right-aligned) */}
                            <div className="ml-auto sm:hidden">
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                              )}
                            </div>
                          </div>

                          {/* Trainer & Horse */}
                          <div className="flex-1 min-w-0 pl-6 sm:pl-0">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm">
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <User className="h-3 w-3 shrink-0" />
                                {ev.trainerName}
                              </span>
                              <span className="flex items-center gap-1 text-muted-foreground">
                                <Hexagon className="h-3 w-3 shrink-0" />
                                {ev.horseName}
                              </span>
                            </div>
                            {!isExpanded && (
                              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2 sm:truncate">
                                {ev.notes}
                              </p>
                            )}
                          </div>

                          {/* Score - own row on mobile */}
                          <div className="pl-6 sm:pl-0">
                            <Badge
                              variant="outline"
                              className={cn(
                                "shrink-0 font-bold",
                                getScoreColor(ev.score)
                              )}
                            >
                              {ev.score}/10
                            </Badge>
                          </div>

                          {/* Expand icon - desktop only */}
                          <div className="hidden sm:block">
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 text-muted-foreground shrink-0" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                            )}
                          </div>
                        </div>
                      </button>

                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="ml-7 mt-1 mb-2 rounded-lg border bg-muted/20 p-3 text-sm">
                              <p className="text-muted-foreground">{ev.notes}</p>
                              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {ev.startTime}
                                </span>
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3 w-3" />
                                  {ev.arenaName}
                                </span>
                                <Badge variant="outline" className="text-[10px]">
                                  {TYPE_LABELS[ev.type] ?? ev.type}
                                </Badge>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Lesson History (collapsible table) */}
      {fullHistory.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          <Card>
            <CardHeader className="pb-2">
              <button
                onClick={() => setHistoryOpen(!historyOpen)}
                className="flex items-center justify-between w-full"
              >
                <CardTitle className="text-lg flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  Ders Geçmişi
                </CardTitle>
                {historyOpen ? (
                  <ChevronUp className="h-5 w-5 text-muted-foreground" />
                ) : (
                  <ChevronDown className="h-5 w-5 text-muted-foreground" />
                )}
              </button>
            </CardHeader>

            <AnimatePresence>
              {historyOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b text-left">
                            <th className="py-2 pr-4 font-medium text-muted-foreground">Tarih</th>
                            <th className="py-2 pr-4 font-medium text-muted-foreground">Saat</th>
                            <th className="py-2 pr-4 font-medium text-muted-foreground">Antrenör</th>
                            <th className="py-2 pr-4 font-medium text-muted-foreground">At</th>
                            <th className="py-2 pr-4 font-medium text-muted-foreground">Manej</th>
                            <th className="py-2 pr-4 font-medium text-muted-foreground">Puan</th>
                            <th className="py-2 font-medium text-muted-foreground">Tür</th>
                          </tr>
                        </thead>
                        <tbody>
                          {fullHistory.map((ev, index) => (
                            <motion.tr
                              key={ev.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: index * 0.03 }}
                              className="border-b last:border-0 hover:bg-muted/30 transition-colors"
                            >
                              <td className="py-2.5 pr-4">{formatDate(ev.date)}</td>
                              <td className="py-2.5 pr-4">{ev.startTime}</td>
                              <td className="py-2.5 pr-4">{ev.trainerName}</td>
                              <td className="py-2.5 pr-4">{ev.horseName}</td>
                              <td className="py-2.5 pr-4">{ev.arenaName}</td>
                              <td className="py-2.5 pr-4">
                                <span
                                  className={cn(
                                    "inline-flex items-center justify-center h-6 w-10 rounded text-xs font-bold border",
                                    getScoreColor(ev.score)
                                  )}
                                >
                                  {ev.score}
                                </span>
                              </td>
                              <td className="py-2.5">
                                <Badge variant="outline" className="text-[10px]">
                                  {TYPE_LABELS[ev.type] ?? ev.type}
                                </Badge>
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>
        </motion.div>
      )}

      {/* Empty state when no evaluations */}
      {evaluations.length === 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center py-16 border rounded-lg"
        >
          <Star className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold text-muted-foreground">
            Henüz değerlendirme bulunmamaktadır
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Dersleriniz tamamlandıkça antrenörünüz değerlendirme ekleyecektir.
          </p>
        </motion.div>
      )}
    </motion.div>
  );
}
