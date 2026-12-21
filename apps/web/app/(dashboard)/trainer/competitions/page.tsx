"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Filter,
  BarChart3,
  TrendingUp,
  Award,
  Hash,
  Target,
  Loader2,
} from "lucide-react";
import { useCompetitions, useCompetitionEntries, useClubUsers } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap } from "@/lib/hooks/use-entity-maps";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { CompetitionCard } from "@/components/competitions/competition-card";
import { cn } from "@/lib/utils";
import type { Competition, CompetitionEntry, CompetitionType } from "@benimkulubum/shared";
import { COMPETITION_TYPE_LABELS } from "@benimkulubum/shared";

// ============================================================================
// Helper: convert Firestore Timestamp or Date-like to JS Date
// ============================================================================

function toDate(val: unknown): Date {
  if (!val) return new Date(0);
  if (val instanceof Date) return val;
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate();
  }
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  return new Date(0);
}

// ============================================================================
// Stagger animation variants
// ============================================================================

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const TYPE_BADGE_COLORS: Record<CompetitionType, string> = {
  showjumping: "bg-orange-100 text-orange-800 border-orange-200",
  dressage: "bg-purple-100 text-purple-800 border-purple-200",
  endurance: "bg-green-100 text-green-800 border-green-200",
  eventing: "bg-blue-100 text-blue-800 border-blue-200",
};

// ============================================================================
// Component
// ============================================================================

export default function TrainerCompetitionsPage() {
  // ---------- Firestore data ----------
  const { data: rawCompetitions, loading: compsLoading } = useCompetitions();
  const { data: rawEntries } = useCompetitionEntries();
  const { data: rawUsers } = useClubUsers();
  const { user, userData, clubId } = useAuth();

  const [showOwnRidersOnly, setShowOwnRidersOnly] = useState(false);

  // Shared lookup maps for horses & riders
  const userMap = useUserMap();
  const horseMap = useHorseMap();

  // trainerId: hem Firebase UID hem de Firestore doc ID ile eslestir
  const trainerIdSet = useMemo(() => {
    const ids = new Set<string>();
    if (user?.uid) ids.add(user.uid);
    if (userData?.id) ids.add(userData.id as string);
    return ids;
  }, [user?.uid, userData?.id]);

  // IDs of riders that belong to the current trainer
  const trainerRiderIds = useMemo(() => {
    if (trainerIdSet.size === 0) return [] as string[];
    // Riders whose assignedTrainerId matches the logged-in trainer
    return rawUsers
      .filter(
        (u) =>
          (u.role as string) === "MEMBER" &&
          trainerIdSet.has(u.assignedTrainerId as string)
      )
      .map((u) => u.id as string);
  }, [rawUsers, trainerIdSet]);

  // Map Firestore competitions to typed objects
  const competitions: Competition[] = useMemo(
    () =>
      rawCompetitions.map((c) => ({
        id: c.id as string,
        clubId: (c.clubId as string) ?? clubId ?? "",
        name: (c.name as string) ?? "",
        type: (c.type as CompetitionType) ?? "showjumping",
        location: (c.location as string) ?? "",
        startDate: toDate(c.startDate),
        endDate: c.endDate ? toDate(c.endDate) : undefined,
        organizer: (c.organizer as string) ?? undefined,
        description: (c.description as string) ?? undefined,
        isActive: (c.isActive as boolean) ?? true,
        createdAt: toDate(c.createdAt),
      })),
    [rawCompetitions, clubId]
  );

  // Map Firestore entries to typed objects, resolving rider/horse names
  const allEntries: CompetitionEntry[] = useMemo(
    () =>
      rawEntries.map((e) => {
        const riderId = (e.riderId as string) ?? "";
        const horseId = (e.horseId as string) ?? "";
        const compId = (e.competitionId as string) ?? "";
        const comp = rawCompetitions.find((c) => (c.id as string) === compId);
        return {
          id: e.id as string,
          clubId: (e.clubId as string) ?? clubId ?? "",
          competitionId: compId,
          competitionName: comp ? (comp.name as string) : "",
          riderId,
          riderName: userMap[riderId] ?? "",
          horseId,
          horseName: horseMap[horseId] ?? "",
          category: (e.category as string) ?? undefined,
          ranking: e.ranking != null ? Number(e.ranking) : undefined,
          score: e.score != null ? Number(e.score) : undefined,
          result: (e.result as string) ?? undefined,
          notes: (e.notes as string) ?? undefined,
          isWithdrawn: (e.isWithdrawn as boolean) ?? false,
          createdAt: toDate(e.createdAt),
        };
      }),
    [rawEntries, rawCompetitions, clubId, userMap, horseMap]
  );

  const now = useMemo(() => new Date(), []);

  // Split competitions
  const upcomingCompetitions = useMemo(
    () =>
      competitions
        .filter((c) => new Date(c.startDate) >= now)
        .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()),
    [competitions, now]
  );

  const pastCompetitions = useMemo(
    () =>
      competitions
        .filter((c) => new Date(c.startDate) < now)
        .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()),
    [competitions, now]
  );

  const getEntries = (compId: string) => {
    const compEntries = allEntries.filter((e) => e.competitionId === compId);
    if (showOwnRidersOnly) {
      return compEntries.filter((e) => trainerRiderIds.includes(e.riderId));
    }
    return compEntries;
  };

  // ---- Rider stats calculation ----
  const riderStats = useMemo(() => {
    const stats: Record<
      string,
      {
        id: string;
        name: string;
        totalCompetitions: number;
        rankings: number[];
        avgRanking: number;
        bestRanking: number;
        competitionTypes: Set<CompetitionType>;
      }
    > = {};

    // Use trainer's rider IDs; fall back to all member IDs if none assigned
    const riderIds = trainerRiderIds.length > 0 ? trainerRiderIds : rawUsers
      .filter((u) => (u.role as string) === "MEMBER")
      .map((u) => u.id as string);

    for (const riderId of riderIds) {
      const riderEntries = allEntries.filter(
        (e) => e.riderId === riderId && pastCompetitions.some((c) => c.id === e.competitionId)
      );

      const rankings = riderEntries
        .filter((e) => e.ranking !== undefined)
        .map((e) => e.ranking as number);

      const compIds = new Set(riderEntries.map((e) => e.competitionId));
      const types = new Set<CompetitionType>();
      for (const compId of compIds) {
        const comp = competitions.find((c) => c.id === compId);
        if (comp) types.add(comp.type);
      }

      stats[riderId] = {
        id: riderId,
        name: userMap[riderId] ?? riderId,
        totalCompetitions: compIds.size,
        rankings,
        avgRanking:
          rankings.length > 0
            ? Math.round((rankings.reduce((a, b) => a + b, 0) / rankings.length) * 10) / 10
            : 0,
        bestRanking: rankings.length > 0 ? Math.min(...rankings) : 0,
        competitionTypes: types,
      };
    }

    return Object.values(stats).filter((s) => s.totalCompetitions > 0);
  }, [allEntries, pastCompetitions, competitions, trainerRiderIds, rawUsers, userMap]);

  // Overall performance summary
  const performanceSummary = useMemo(() => {
    const riderIds = trainerRiderIds.length > 0 ? trainerRiderIds : rawUsers
      .filter((u) => (u.role as string) === "MEMBER")
      .map((u) => u.id as string);

    const ownPastEntries = allEntries.filter(
      (e) =>
        riderIds.includes(e.riderId) &&
        pastCompetitions.some((c) => c.id === e.competitionId)
    );
    const rankedEntries = ownPastEntries.filter((e) => e.ranking !== undefined);
    const rankings = rankedEntries.map((e) => e.ranking as number);

    return {
      totalEntries: ownPastEntries.length,
      avgRanking:
        rankings.length > 0
          ? Math.round((rankings.reduce((a, b) => a + b, 0) / rankings.length) * 10) / 10
          : 0,
      bestResult: rankings.length > 0 ? Math.min(...rankings) : 0,
      podiumCount: rankings.filter((r) => r <= 3).length,
    };
  }, [allEntries, pastCompetitions, trainerRiderIds, rawUsers]);

  if (compsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-8"
    >
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6" />
            Yarislar
          </h1>
          <p className="text-muted-foreground mt-1">
            Yaklasan ve gecmis yarislari takip edin, binicilerinizin performansini inceleyin
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button
            variant={showOwnRidersOnly ? "default" : "outline"}
            onClick={() => setShowOwnRidersOnly(!showOwnRidersOnly)}
          >
            <Filter className="mr-2 h-4 w-4" />
            {showOwnRidersOnly ? "Tum Katilimcilar" : "Binicilerimi Goster"}
          </Button>
        </motion.div>
      </div>

      {/* Performance summary cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 p-2.5">
                <BarChart3 className="h-5 w-5 text-blue-700" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Toplam Katilim</p>
                <p className="text-2xl font-bold">{performanceSummary.totalEntries}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-green-100 p-2.5">
                <TrendingUp className="h-5 w-5 text-green-700" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Ort. Siralama</p>
                <p className="text-2xl font-bold">{performanceSummary.avgRanking || "-"}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-yellow-100 p-2.5">
                <Award className="h-5 w-5 text-yellow-700" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">En Iyi Sonuc</p>
                <p className="text-2xl font-bold">
                  {performanceSummary.bestResult ? `${performanceSummary.bestResult}.` : "-"}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
        <motion.div variants={itemVariants}>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="rounded-lg bg-purple-100 p-2.5">
                <Trophy className="h-5 w-5 text-purple-700" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Podyum Sayisi</p>
                <p className="text-2xl font-bold">{performanceSummary.podiumCount}</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* ================================================================ */}
      {/* Upcoming Competitions                                           */}
      {/* ================================================================ */}
      <section>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Target className="h-5 w-5 text-muted-foreground" />
          Yaklasan Yarislar
        </h2>
        {upcomingCompetitions.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            Yaklasan yaris bulunmuyor.
          </p>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            {upcomingCompetitions.map((comp) => (
              <motion.div key={comp.id} variants={itemVariants}>
                <CompetitionCard
                  competition={comp}
                  entries={getEntries(comp.id)}
                  isPast={false}
                  readOnly
                  highlightRiderIds={trainerRiderIds}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      <Separator />

      {/* ================================================================ */}
      {/* Past Competitions                                               */}
      {/* ================================================================ */}
      <section>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-muted-foreground" />
          Gecmis Yarislar
        </h2>
        {pastCompetitions.length === 0 ? (
          <p className="text-sm text-muted-foreground italic">
            Gecmis yaris bulunmuyor.
          </p>
        ) : (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 lg:grid-cols-2 gap-4"
          >
            {pastCompetitions.map((comp) => (
              <motion.div key={comp.id} variants={itemVariants}>
                <CompetitionCard
                  competition={comp}
                  entries={getEntries(comp.id)}
                  isPast={true}
                  readOnly
                  highlightRiderIds={trainerRiderIds}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </section>

      <Separator />

      {/* ================================================================ */}
      {/* Rider stats section                                             */}
      {/* ================================================================ */}
      <section>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-muted-foreground" />
          Binici Yaris Istatistikleri
        </h2>
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {riderStats.map((rider) => (
            <motion.div key={rider.id} variants={itemVariants}>
              <Card className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{rider.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Stats grid */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="text-center rounded-lg bg-muted/50 p-2">
                      <div className="flex items-center justify-center gap-1 text-muted-foreground mb-0.5">
                        <Hash className="h-3 w-3" />
                        <span className="text-xs">Yarislar</span>
                      </div>
                      <p className="text-lg font-bold">{rider.totalCompetitions}</p>
                    </div>
                    <div className="text-center rounded-lg bg-muted/50 p-2">
                      <div className="flex items-center justify-center gap-1 text-muted-foreground mb-0.5">
                        <TrendingUp className="h-3 w-3" />
                        <span className="text-xs">Ort. Sira</span>
                      </div>
                      <p className="text-lg font-bold">{rider.avgRanking || "-"}</p>
                    </div>
                    <div className="text-center rounded-lg bg-muted/50 p-2">
                      <div className="flex items-center justify-center gap-1 text-muted-foreground mb-0.5">
                        <Award className="h-3 w-3" />
                        <span className="text-xs">En Iyi</span>
                      </div>
                      <p className="text-lg font-bold">
                        {rider.bestRanking ? `${rider.bestRanking}.` : "-"}
                      </p>
                    </div>
                  </div>

                  {/* Competition types */}
                  <div>
                    <span className="text-xs text-muted-foreground">Yaris Turleri:</span>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {Array.from(rider.competitionTypes).map((type) => (
                        <Badge
                          key={type}
                          variant="outline"
                          className={cn("text-xs", TYPE_BADGE_COLORS[type])}
                        >
                          {COMPETITION_TYPE_LABELS[type]}
                        </Badge>
                      ))}
                      {rider.competitionTypes.size === 0 && (
                        <span className="text-xs text-muted-foreground italic">
                          Henuz yaris yok
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      </section>
    </motion.div>
  );
}
