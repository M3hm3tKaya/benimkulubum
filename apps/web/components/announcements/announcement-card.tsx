"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pencil, Trash2, ChevronDown, ChevronUp, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Announcement, AnnouncementPriority, UserRole } from "@benimkulubum/shared";
import {
  ANNOUNCEMENT_PRIORITY_LABELS,
  USER_ROLE_LABELS,
} from "@benimkulubum/shared";

type AnnouncementWithAuthor = Announcement & { authorName?: string };

interface AnnouncementCardProps {
  announcement: AnnouncementWithAuthor;
  onEdit?: (announcement: AnnouncementWithAuthor) => void;
  onDelete?: (announcement: AnnouncementWithAuthor) => void;
  readOnly?: boolean;
  isNew?: boolean;
}

const priorityBorderColors: Record<AnnouncementPriority, string> = {
  LOW: "border-l-gray-400",
  NORMAL: "border-l-blue-500",
  HIGH: "border-l-orange-500",
  URGENT: "border-l-red-500",
};

const priorityBadgeColors: Record<AnnouncementPriority, string> = {
  LOW: "bg-gray-100 text-gray-700 border-gray-200",
  NORMAL: "bg-blue-100 text-blue-700 border-blue-200",
  HIGH: "bg-orange-100 text-orange-700 border-orange-200",
  URGENT: "bg-red-100 text-red-700 border-red-200",
};

const roleBadgeColors: Record<UserRole, string> = {
  ADMIN: "bg-purple-100 text-purple-700 border-purple-200",
  TRAINER: "bg-emerald-100 text-emerald-700 border-emerald-200",
  GROOM: "bg-amber-100 text-amber-700 border-amber-200",
  MEMBER: "bg-sky-100 text-sky-700 border-sky-200",
};

function formatRelativeDate(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "Az once";
  if (minutes < 60) return `${minutes} dakika once`;
  if (hours < 24) return `${hours} saat once`;
  if (days < 7) return `${days} gun once`;
  if (days < 30) return `${Math.floor(days / 7)} hafta once`;
  return `${Math.floor(days / 30)} ay once`;
}

function truncateContent(content: string, maxLength: number = 150): string {
  const lines = content.split("\n");
  if (lines.length > 2) {
    const twoLines = lines.slice(0, 2).join("\n");
    if (twoLines.length > maxLength) {
      return twoLines.substring(0, maxLength) + "...";
    }
    return twoLines + "...";
  }
  if (content.length > maxLength) {
    return content.substring(0, maxLength) + "...";
  }
  return content;
}

export function AnnouncementCard({
  announcement,
  onEdit,
  onDelete,
  readOnly = false,
  isNew = false,
}: AnnouncementCardProps) {
  const [expanded, setExpanded] = useState(false);
  const isUrgent = announcement.priority === "URGENT";
  const needsTruncation =
    announcement.content.length > 150 || announcement.content.split("\n").length > 2;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      whileHover={{ scale: 1.005 }}
      transition={{ duration: 0.2 }}
      className={cn(
        "relative rounded-lg border border-l-4 bg-card shadow-sm transition-shadow hover:shadow-md",
        priorityBorderColors[announcement.priority],
        isUrgent && "bg-red-50/50 border-red-200 animate-pulse-subtle"
      )}
    >
      {isNew && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-blue-500 ring-2 ring-white"
        />
      )}

      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge
                variant="outline"
                className={cn("text-xs font-medium", priorityBadgeColors[announcement.priority])}
              >
                {ANNOUNCEMENT_PRIORITY_LABELS[announcement.priority]}
              </Badge>
              {announcement.targetRoles && announcement.targetRoles.length > 0 && (
                <>
                  {announcement.targetRoles.map((role) => (
                    <Badge
                      key={role}
                      variant="outline"
                      className={cn("text-xs", roleBadgeColors[role])}
                    >
                      {USER_ROLE_LABELS[role]}
                    </Badge>
                  ))}
                </>
              )}
            </div>

            <h3
              className="text-lg font-bold text-foreground cursor-pointer"
              onClick={() => setExpanded(!expanded)}
            >
              {announcement.title}
            </h3>

            <AnimatePresence mode="wait">
              {expanded ? (
                <motion.div
                  key="full"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="overflow-hidden"
                >
                  <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                    {announcement.content}
                  </p>
                </motion.div>
              ) : (
                <motion.p
                  key="truncated"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mt-2 text-sm text-muted-foreground leading-relaxed"
                >
                  {truncateContent(announcement.content)}
                </motion.p>
              )}
            </AnimatePresence>

            {needsTruncation && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="mt-1 flex items-center gap-1 text-xs text-primary hover:underline font-medium"
              >
                {expanded ? (
                  <>
                    Daralt <ChevronUp className="h-3 w-3" />
                  </>
                ) : (
                  <>
                    Devamini oku <ChevronDown className="h-3 w-3" />
                  </>
                )}
              </button>
            )}

            <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {announcement.authorName}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatRelativeDate(announcement.createdAt)}
              </span>
            </div>
          </div>

          {!readOnly && (onEdit || onDelete) && (
            <div className="flex items-center gap-1 shrink-0">
              {onEdit && (
                <motion.div whileTap={{ scale: 0.9 }}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => onEdit(announcement)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                </motion.div>
              )}
              {onDelete && (
                <motion.div whileTap={{ scale: 0.9 }}>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => onDelete(announcement)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
