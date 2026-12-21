"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Heart,
  Search,
  AlertTriangle,
  Eye,
  Wheat,
  Package,
  Wrench,
  Calendar,
  MapPin,
} from "lucide-react";
import { useHorses, useObservations, useHealthRecords, useFeedingPlans } from "@/lib/hooks/use-club-data";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { RIDER_LEVEL_LABELS } from "@benimkulubum/shared";
import type { RiderLevel } from "@benimkulubum/shared";
import { cn } from "@/lib/utils";

function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate();
  }
  return null;
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

const LEVEL_COLORS: Record<string, string> = {
  BEGINNER: "bg-green-100 text-green-800 border-green-200",
  INTERMEDIATE: "bg-blue-100 text-blue-800 border-blue-200",
  ADVANCED: "bg-purple-100 text-purple-800 border-purple-200",
};

const FLAG_COLORS: Record<string, string> = {
  NORMAL: "bg-green-100 text-green-700",
  ATTENTION: "bg-amber-100 text-amber-700",
  URGENT: "bg-red-100 text-red-700",
};

const FLAG_LABELS: Record<string, string> = {
  NORMAL: "Normal",
  ATTENTION: "Dikkat",
  URGENT: "Acil",
};

export default function GroomHorsesPage() {
  const { data: rawHorses, loading: horsesLoading } = useHorses();
  const { data: rawObservations, loading: obsLoading } = useObservations();
  const { data: rawHealth, loading: healthLoading } = useHealthRecords();
  const { data: rawFeeding } = useFeedingPlans();

  const [search, setSearch] = useState("");

  const loading = horsesLoading || obsLoading || healthLoading;

  const horses = useMemo(() => {
    const today = new Date();
    return rawHorses
      .filter((h) => (h.isActive as boolean) !== false)
      .map((h) => {
        const id = h.id as string;

        // Today's observation
        const todayObs = rawObservations.find((o) => {
          const oDate = toDate(o.date) || toDate(o.createdAt);
          return (o.horseId as string) === id && oDate && isSameDay(oDate, today);
        });

        // Last observation
        const lastObs = rawObservations
          .filter((o) => (o.horseId as string) === id)
          .sort((a, b) => {
            const ad = toDate(a.date) || toDate(a.createdAt);
            const bd = toDate(b.date) || toDate(b.createdAt);
            return (bd?.getTime() ?? 0) - (ad?.getTime() ?? 0);
          })[0];

        // Upcoming health (within 14 days)
        const fourteenDaysLater = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        const upcomingHealth = rawHealth
          .filter((r) => {
            if ((r.horseId as string) !== id) return false;
            const nd = toDate(r.nextDueDate);
            return nd && nd >= today && nd <= fourteenDaysLater;
          }).length;

        const hasPlan = rawFeeding.some((p) => (p.horseId as string) === id && (p.isActive as boolean) !== false);

        return {
          id,
          name: (h.name as string) || "",
          breed: (h.breed as string) || "",
          level: ((h.level as string) || "BEGINNER") as RiderLevel,
          color: (h.color as string) || "",
          todayObsFlag: (todayObs?.flag as string) || undefined,
          lastObsDate: (toDate(lastObs?.date) || toDate(lastObs?.createdAt)) ?? null,
          upcomingHealth,
          hasPlan,
          ownerId: (h.ownerId as string) || "",
          isClubOwned: (h.isClubOwned as boolean) !== false,
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [rawHorses, rawObservations, rawHealth, rawFeeding]);

  const filtered = useMemo(() => {
    if (!search.trim()) return horses;
    const q = search.toLowerCase().trim();
    return horses.filter((h) =>
      h.name.toLowerCase().includes(q) ||
      h.breed.toLowerCase().includes(q)
    );
  }, [horses, search]);

  const stats = useMemo(() => {
    return {
      total: horses.length,
      observedToday: horses.filter((h) => h.todayObsFlag).length,
      urgent: horses.filter((h) => h.todayObsFlag === "URGENT").length,
      healthAlert: horses.filter((h) => h.upcomingHealth > 0).length,
    };
  }, [horses]);

  if (loading) {
    return (
      <div className="p-4 md:p-6 space-y-4">
        <LoadingSkeleton variant="card" count={4} className="lg:grid-cols-4 sm:grid-cols-2" />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 md:p-6 space-y-6"
    >
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Heart className="h-6 w-6" />
          Atlar
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Kuluptekı tum atlar ve gunluk durumlari
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Toplam At</p>
            <p className="text-2xl font-bold mt-1">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Bugun Gozlem</p>
            <p className="text-2xl font-bold mt-1 text-blue-600">{stats.observedToday}/{stats.total}</p>
          </CardContent>
        </Card>
        <Card className="border-red-200">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Acil Durum</p>
            <p className="text-2xl font-bold mt-1 text-red-600">{stats.urgent}</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Saglik Uyarisi</p>
            <p className="text-2xl font-bold mt-1 text-amber-600">{stats.healthAlert}</p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="At ara..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Horses list */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            <Heart className="h-10 w-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">At bulunamadi.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((horse, idx) => (
            <motion.div
              key={horse.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.02 }}
            >
              <Card className={cn(
                "transition-shadow hover:shadow-md",
                horse.todayObsFlag === "URGENT" && "border-red-300",
                horse.todayObsFlag === "ATTENTION" && "border-amber-300"
              )}>
                <CardContent className="p-4 space-y-3">
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base truncate">{horse.name}</h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {horse.breed || "—"} {horse.color ? `· ${horse.color}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <Badge variant="outline" className={cn("text-[10px]", LEVEL_COLORS[horse.level])}>
                        {RIDER_LEVEL_LABELS[horse.level]}
                      </Badge>
                      {!horse.isClubOwned && horse.ownerId && (
                        <Badge variant="outline" className="text-[10px] bg-green-50 text-green-700 border-green-200">
                          Sahip Ati
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Today's observation */}
                  <div className="flex items-center gap-2 text-xs">
                    {horse.todayObsFlag ? (
                      <>
                        <div className={cn("px-2 py-1 rounded-full flex items-center gap-1", FLAG_COLORS[horse.todayObsFlag])}>
                          {horse.todayObsFlag === "URGENT" && <AlertTriangle className="h-3 w-3" />}
                          <span className="font-medium">{FLAG_LABELS[horse.todayObsFlag]}</span>
                        </div>
                        <span className="text-muted-foreground">bugun gozlendi</span>
                      </>
                    ) : (
                      <div className="flex items-center gap-1.5 text-amber-700">
                        <Eye className="h-3.5 w-3.5" />
                        <span>Bugun gozlem yok</span>
                      </div>
                    )}
                  </div>

                  {/* Info row */}
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground border-t pt-3">
                    <div className="flex items-center gap-1">
                      <Wheat className="h-3.5 w-3.5" />
                      <span>{horse.hasPlan ? "Plan mevcut" : "Plan yok"}</span>
                    </div>
                    {horse.upcomingHealth > 0 && (
                      <div className="flex items-center gap-1 text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>{horse.upcomingHealth} saglik vade</span>
                      </div>
                    )}
                    {horse.lastObsDate && !horse.todayObsFlag && (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>Son: {horse.lastObsDate.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit" })}</span>
                      </div>
                    )}
                  </div>

                  {/* Quick actions */}
                  <div className="flex gap-2 pt-2">
                    <Link
                      href="/groom/observations"
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-md border bg-background hover:bg-muted text-xs font-medium transition-colors"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Gozlem
                    </Link>
                    <Link
                      href="/groom/feeding"
                      className="flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-md border bg-background hover:bg-muted text-xs font-medium transition-colors"
                    >
                      <Wheat className="h-3.5 w-3.5" />
                      Beslenme
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}
