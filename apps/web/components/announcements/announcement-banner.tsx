"use client";

import { useState, useMemo } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Announcement } from "@benimkulubum/shared";

interface AnnouncementBannerProps {
  announcements: Announcement[];
}

export function AnnouncementBanner({ announcements }: AnnouncementBannerProps) {
  const pathname = usePathname();
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(new Set());

  const bannerAnnouncement = useMemo(() => {
    const urgentOrHigh = announcements
      .filter(
        (a) =>
          (a.priority === "URGENT" || a.priority === "HIGH") &&
          a.isPublished &&
          !dismissedIds.has(a.id)
      )
      .sort((a, b) => {
        if (a.priority === "URGENT" && b.priority !== "URGENT") return -1;
        if (b.priority === "URGENT" && a.priority !== "URGENT") return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    return urgentOrHigh.length > 0 ? urgentOrHigh[0] : null;
  }, [announcements, dismissedIds]);

  const handleDismiss = (id: string) => {
    setDismissedIds((prev) => new Set([...prev, id]));
  };

  if (!bannerAnnouncement) {
    return null;
  }

  const isUrgent = bannerAnnouncement.priority === "URGENT";

  return (
    <AnimatePresence>
      {bannerAnnouncement && (
        <motion.div
          key={bannerAnnouncement.id}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
        >
          <motion.div
            className={cn(
              "flex items-center gap-3 px-4 py-3 text-sm",
              isUrgent
                ? "bg-red-500 text-white"
                : "bg-orange-500 text-white"
            )}
            animate={
              isUrgent
                ? {
                    backgroundColor: ["#ef4444", "#dc2626", "#ef4444"],
                  }
                : undefined
            }
            transition={
              isUrgent
                ? {
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }
                : undefined
            }
          >
            <motion.div
              animate={isUrgent ? { rotate: [0, -10, 10, -10, 0] } : undefined}
              transition={
                isUrgent
                  ? { duration: 0.5, repeat: Infinity, repeatDelay: 3 }
                  : undefined
              }
            >
              <AlertTriangle className="h-4 w-4 shrink-0" />
            </motion.div>

            <div className="flex-1 min-w-0">
              <span className="font-semibold">{bannerAnnouncement.title}</span>
              <span className="mx-2">-</span>
              <span className="opacity-90">
                {bannerAnnouncement.content.length > 80
                  ? bannerAnnouncement.content.substring(0, 80) + "..."
                  : bannerAnnouncement.content}
              </span>
            </div>

            <a
              href={
                pathname.includes("/admin")
                  ? "/admin/announcements"
                  : pathname.includes("/trainer")
                    ? "/trainer/announcements"
                    : pathname.includes("/groom")
                      ? "/groom/announcements"
                      : "/member/announcements"
              }
              className="flex items-center gap-1 text-xs font-medium opacity-90 hover:opacity-100 shrink-0 underline-offset-2 hover:underline"
            >
              Devamini oku
              <ChevronRight className="h-3 w-3" />
            </a>

            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-6 w-6 shrink-0 hover:bg-white/20",
                isUrgent
                  ? "text-white hover:text-white"
                  : "text-white hover:text-white"
              )}
              onClick={() => handleDismiss(bannerAnnouncement.id)}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
