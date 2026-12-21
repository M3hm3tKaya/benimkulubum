"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  ClipboardList,
  Coffee,
  Clock,
  Dumbbell,
  FileText,
  Video,
  StickyNote,
  ExternalLink,
  Heart,
  BookOpen,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import { BOARDER_RESOURCE_TYPE_LABELS } from "@benimkulubum/shared";
import type { BoarderResourceType } from "@benimkulubum/shared";
import { useAuth } from "@/lib/auth-context";
import {
  useHorses,
  useTrainingPlans,
  useBoarderResources,
} from "@/lib/hooks/use-club-data";
import { useHorseMap } from "@/lib/hooks/use-entity-maps";

// ---------------------------------------------------------------------------
// Types (training plan data shape - see components/trainer/weekly-plan-view)
// ---------------------------------------------------------------------------

interface DayPlan {
  active: boolean;
  activityType?: string;
  duration?: number;
  horse?: string;
  focusNotes?: string;
}

type DayKey = "Pzt" | "Sal" | "Car" | "Per" | "Cum" | "Cmt" | "Paz";

const DAY_ORDER: DayKey[] = ["Pzt", "Sal", "Car", "Per", "Cum", "Cmt", "Paz"];

const DAY_LABELS: Record<DayKey, string> = {
  Pzt: "Pazartesi",
  Sal: "Sali",
  Car: "Carsamba",
  Per: "Persembe",
  Cum: "Cuma",
  Cmt: "Cumartesi",
  Paz: "Pazar",
};

interface MappedResource {
  id: string;
  type: BoarderResourceType;
  title: string;
  description?: string;
  url?: string;
  content?: string;
  horseId?: string;
  horseName?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const RESOURCE_TYPE_COLORS: Record<BoarderResourceType, string> = {
  note: "bg-amber-100 text-amber-800 border-amber-200",
  video: "bg-red-100 text-red-800 border-red-200",
  guide: "bg-blue-100 text-blue-800 border-blue-200",
};

/**
 * YouTube linkini embed URL'ine cevirir.
 * Desteklenen formatlar: youtube.com/watch?v=<id> ve youtu.be/<id>
 */
function getYouTubeEmbedUrl(url: string): string | null {
  const watchMatch = url.match(
    /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([\w-]+)/
  );
  if (watchMatch) return `https://www.youtube.com/embed/${watchMatch[1]}`;

  const shortMatch = url.match(/(?:https?:\/\/)?(?:www\.)?youtu\.be\/([\w-]+)/);
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`;

  return null;
}

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.07 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Resource Card
// ---------------------------------------------------------------------------

function ResourceCard({ resource }: { resource: MappedResource }) {
  const embedUrl =
    resource.type === "video" && resource.url
      ? getYouTubeEmbedUrl(resource.url)
      : null;

  const TypeIcon =
    resource.type === "video"
      ? Video
      : resource.type === "guide"
        ? FileText
        : StickyNote;

  return (
    <Card className="hover:shadow-md transition-shadow h-full">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
              RESOURCE_TYPE_COLORS[resource.type]
            )}
          >
            <TypeIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-semibold text-sm">{resource.title}</h4>
              <Badge
                variant="outline"
                className={cn("text-xs", RESOURCE_TYPE_COLORS[resource.type])}
              >
                {BOARDER_RESOURCE_TYPE_LABELS[resource.type]}
              </Badge>
              {resource.horseName && (
                <Badge
                  variant="outline"
                  className="text-xs bg-green-100 text-green-800 border-green-200"
                >
                  <Heart className="mr-1 h-3 w-3" />
                  {resource.horseName}
                </Badge>
              )}
            </div>
            {resource.description && (
              <p className="text-xs text-muted-foreground mt-1">
                {resource.description}
              </p>
            )}
          </div>
        </div>

        {/* Video: embedded YouTube player or link button */}
        {resource.type === "video" &&
          (embedUrl ? (
            <div className="aspect-video w-full overflow-hidden rounded-lg border">
              <iframe
                src={embedUrl}
                title={resource.title}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            resource.url && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(resource.url, "_blank")}
              >
                <ExternalLink className="mr-1 h-3.5 w-3.5" />
                Videoyu Ac
              </Button>
            )
          ))}

        {/* Guide: open button */}
        {resource.type === "guide" && resource.url && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(resource.url, "_blank")}
          >
            <ExternalLink className="mr-1 h-3.5 w-3.5" />
            Ac
          </Button>
        )}

        {/* Note: content text */}
        {resource.type === "note" && resource.content && (
          <div className="rounded-lg bg-muted/50 p-3">
            <p className="text-sm text-muted-foreground whitespace-pre-line">
              {resource.content}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function MemberBoarderProgramPage() {
  const { user, userData } = useAuth();
  const { data: allHorses, loading: loadingHorses } = useHorses();
  const { data: allPlans, loading: loadingPlans } = useTrainingPlans();
  const { data: allResources, loading: loadingResources } = useBoarderResources();
  const horseMap = useHorseMap();

  const loading = loadingHorses || loadingPlans || loadingResources;

  // Horses owned by the current member
  const myHorseIds: string[] = useMemo(() => {
    if (!user?.uid && !userData?.id) return [];
    return allHorses
      .filter((h) => {
        const oid = h.ownerId as string | undefined;
        return oid && (oid === userData?.id || oid === user?.uid);
      })
      .map((h) => h.id as string);
  }, [allHorses, user?.uid, userData?.id]);

  // Most recent weekly training plan assigned to this rider
  const currentPlan = useMemo(() => {
    const myPlans = allPlans.filter(
      (p) => p.riderId === userData?.id || p.riderId === user?.uid
    );
    if (myPlans.length === 0) return null;
    const sorted = [...myPlans].sort((a, b) =>
      String(b.weekStart ?? "").localeCompare(String(a.weekStart ?? ""))
    );
    const plan = sorted[0];
    return {
      id: plan.id as string,
      weekStart: (plan.weekStart as string) || "",
      days: (plan.days as Partial<Record<DayKey, DayPlan>>) ?? {},
    };
  }, [allPlans, user?.uid, userData?.id]);

  // Resources: general (no horseId) or targeting one of my horses
  const resources: MappedResource[] = useMemo(() => {
    return allResources
      .filter((r) => {
        const hid = r.horseId as string | undefined;
        return !hid || myHorseIds.includes(hid);
      })
      .map((r) => ({
        id: r.id as string,
        type: ((r.type as string) || "note") as BoarderResourceType,
        title: (r.title as string) || "",
        description: (r.description as string) || undefined,
        url: (r.url as string) || undefined,
        content: (r.content as string) || undefined,
        horseId: (r.horseId as string) || undefined,
        horseName:
          (r.horseName as string) ||
          horseMap[(r.horseId as string) || ""] ||
          undefined,
      }));
  }, [allResources, myHorseIds, horseMap]);

  const resourcesByType = useMemo(() => {
    const groups: Record<BoarderResourceType, MappedResource[]> = {
      video: [],
      guide: [],
      note: [],
    };
    resources.forEach((r) => {
      groups[r.type]?.push(r);
    });
    return groups;
  }, [resources]);

  const RESOURCE_TYPE_ORDER: BoarderResourceType[] = ["video", "guide", "note"];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={1} />
        <LoadingSkeleton variant="table" count={3} />
      </div>
    );
  }

  // Only meaningful for horse owners (boarders)
  if (myHorseIds.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6"
      >
        <h1 className="text-2xl font-bold mb-6 flex items-center gap-2">
          <ClipboardList className="h-6 w-6" />
          Pansiyoner Programi
        </h1>
        <EmptyState
          icon={Heart}
          title="Bu sayfa at sahibi (pansiyoner) uyeler icindir"
          description="Kulupte kayitli bir atiniz bulunmamaktadir. Sorulariniz icin kulup yonetimi ile iletisime geciniz."
        />
      </motion.div>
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
        <ClipboardList className="h-6 w-6" />
        Pansiyoner Programi
      </motion.h1>

      {/* Section 1: Weekly Training Plan */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Dumbbell className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Haftalik Calisma Programi</h2>
          {currentPlan && (
            <Badge variant="secondary" className="ml-1">
              Hafta: {currentPlan.weekStart}
            </Badge>
          )}
        </div>

        {currentPlan ? (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-3"
          >
            {DAY_ORDER.map((dayKey) => {
              const day = currentPlan.days[dayKey];
              const isRest = !day?.active;

              return (
                <motion.div key={dayKey} variants={cardVariants}>
                  <Card
                    className={cn(
                      "h-full transition-shadow hover:shadow-md",
                      isRest
                        ? "border-dashed border-muted-foreground/30"
                        : "border-primary/20 bg-primary/5"
                    )}
                  >
                    <CardContent className="p-3">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase tracking-wide">
                          {dayKey}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          {DAY_LABELS[dayKey]}
                        </span>
                      </div>

                      {isRest ? (
                        <div className="flex flex-col items-center justify-center py-4 text-muted-foreground">
                          <Coffee className="h-5 w-5 mb-1 opacity-50" />
                          <span className="text-xs">Dinlenme</span>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {day?.activityType && (
                            <Badge
                              variant="outline"
                              className="text-[10px] font-medium w-full justify-center bg-blue-100 text-blue-800 border-blue-200"
                            >
                              {day.activityType}
                            </Badge>
                          )}
                          {day?.duration ? (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              {day.duration} dk
                            </div>
                          ) : null}
                          {day?.horse && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Heart className="h-3 w-3" />
                              {horseMap[day.horse] || day.horse}
                            </div>
                          )}
                          {day?.focusNotes && (
                            <p className="text-[10px] text-muted-foreground leading-tight mt-1 border-t pt-1">
                              {day.focusNotes}
                            </p>
                          )}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground text-center">
                Antrenorunuz henuz program olusturmamis.
              </p>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Section 2: Resources */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Kaynaklar</h2>
          <Badge variant="secondary" className="ml-1">
            {resources.length}
          </Badge>
        </div>

        {resources.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-6">
              <p className="text-sm text-muted-foreground text-center">
                Henuz kaynak eklenmemis.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {RESOURCE_TYPE_ORDER.map((type) => {
              const group = resourcesByType[type];
              if (group.length === 0) return null;

              return (
                <div key={type} className="space-y-3">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {BOARDER_RESOURCE_TYPE_LABELS[type]}
                  </h3>
                  <motion.div
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    className="grid grid-cols-1 md:grid-cols-2 gap-4"
                  >
                    {group.map((resource) => (
                      <motion.div key={resource.id} variants={cardVariants}>
                        <ResourceCard resource={resource} />
                      </motion.div>
                    ))}
                  </motion.div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </motion.div>
  );
}
