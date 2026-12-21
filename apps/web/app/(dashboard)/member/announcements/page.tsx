"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Megaphone,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AnnouncementCard } from "@/components/announcements/announcement-card";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import type { Announcement, AnnouncementPriority } from "@benimkulubum/shared";
import {
  ANNOUNCEMENT_PRIORITY_LABELS,
  ANNOUNCEMENT_PRIORITIES,
} from "@benimkulubum/shared";
import { useAuth } from "@/lib/auth-context";
import { useAnnouncements } from "@/lib/hooks/use-club-data";
import { useUserMap } from "@/lib/hooks/use-entity-maps";

// Simulate last visit timestamp (2 days ago)
const LAST_VISIT = new Date(Date.now() - 2 * 24 * 3600000);

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDate(val: unknown): Date {
  if (!val) return new Date(0);
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000);
  }
  return new Date(0);
}

export default function MemberAnnouncementsPage() {
  const { user } = useAuth();
  const { data: allAnnouncements, loading } = useAnnouncements();
  const userMap = useUserMap();

  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [urgentBannerExpanded, setUrgentBannerExpanded] = useState(false);

  // Filter announcements for MEMBER role and map Firestore data
  const memberAnnouncements = useMemo(() => {
    return allAnnouncements
      .filter((a) => {
        const isPublished = a.isPublished !== false;
        const roles = a.targetRoles;
        const hasMemberRole =
          Array.isArray(roles) && roles.includes("MEMBER");
        return isPublished && hasMemberRole;
      })
      .map((a) => ({
        id: a.id as string,
        clubId: (a.clubId as string) || "",
        title: (a.title as string) || "",
        content: (a.content as string) || "",
        priority: ((a.priority as string) || "NORMAL") as AnnouncementPriority,
        authorId: (a.authorId as string) || "",
        authorName: userMap[(a.authorId as string) || ""] || "",
        targetRoles: (a.targetRoles as string[]) || [],
        isPublished: a.isPublished !== false,
        publishedAt: toDate(a.publishedAt || a.createdAt),
        createdAt: toDate(a.createdAt),
        updatedAt: a.updatedAt ? toDate(a.updatedAt) : undefined,
      }) as Announcement & { authorName: string })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [allAnnouncements, userMap]);

  // Get urgent announcement for banner
  const urgentAnnouncement = useMemo(() => {
    return memberAnnouncements.find((a) => a.priority === "URGENT") ?? null;
  }, [memberAnnouncements]);

  // Filter by priority
  const filteredAnnouncements = useMemo(() => {
    if (priorityFilter === "ALL") return memberAnnouncements;
    return memberAnnouncements.filter((a) => a.priority === priorityFilter);
  }, [memberAnnouncements, priorityFilter]);

  // Check if announcement is new (after last visit)
  const isNewAnnouncement = (announcement: Announcement): boolean => {
    return new Date(announcement.createdAt).getTime() > LAST_VISIT.getTime();
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="card" count={3} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Megaphone className="h-6 w-6" />
          Duyurular
        </h1>
        <p className="text-muted-foreground mt-1">
          Kulüp duyurularını takip edin
        </p>
      </div>

      {/* Urgent Banner */}
      <AnimatePresence>
        {urgentAnnouncement && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="overflow-hidden rounded-lg border border-red-200"
          >
            <motion.div
              className="bg-red-50 p-4"
              animate={{
                backgroundColor: ["#fef2f2", "#fee2e2", "#fef2f2"],
              }}
              transition={{
                duration: 3,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <div
                className="flex items-start gap-3 cursor-pointer"
                onClick={() => setUrgentBannerExpanded(!urgentBannerExpanded)}
              >
                <motion.div
                  animate={{ rotate: [0, -10, 10, -10, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 4 }}
                >
                  <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                </motion.div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-red-800">
                    {urgentAnnouncement.title}
                  </h3>
                  <AnimatePresence mode="wait">
                    {urgentBannerExpanded ? (
                      <motion.p
                        key="full"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="mt-2 text-sm text-red-700 whitespace-pre-wrap overflow-hidden"
                      >
                        {urgentAnnouncement.content}
                      </motion.p>
                    ) : (
                      <motion.p
                        key="short"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="mt-1 text-sm text-red-600 line-clamp-1"
                      >
                        {urgentAnnouncement.content}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
                <div className="shrink-0 mt-0.5">
                  {urgentBannerExpanded ? (
                    <ChevronUp className="h-4 w-4 text-red-500" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-red-500" />
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Öncelik" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tümü</SelectItem>
            {ANNOUNCEMENT_PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {ANNOUNCEMENT_PRIORITY_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground">
          {filteredAnnouncements.length} duyuru
        </span>
      </div>

      {/* Announcement Cards */}
      {filteredAnnouncements.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-center"
        >
          <Megaphone className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold text-muted-foreground">
            Duyuru bulunamadı
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Seçilen filtreye uygun duyuru yok.
          </p>
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredAnnouncements.map((announcement) => (
              <AnnouncementCard
                key={announcement.id}
                announcement={announcement}
                readOnly
                isNew={isNewAnnouncement(announcement)}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </motion.div>
  );
}
