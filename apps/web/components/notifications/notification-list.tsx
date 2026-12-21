"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarCheck,
  CreditCard,
  Heart,
  Package,
  ClipboardCheck,
  Megaphone,
  CheckCheck,
  Clock,
  ExternalLink,
  BellOff,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type NotificationType =
  | "appointment"
  | "payment"
  | "health"
  | "stock"
  | "task"
  | "announcement"
  | "package"
  | "queue";

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: Date;
  data?: { entityType?: string; entityId?: string; [key: string]: string | undefined };
  link?: string;
}

interface NotificationListProps {
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigate?: (link: string) => void;
  maxItems?: number;
  showFilters?: boolean;
  compact?: boolean;
}

// ---------------------------------------------------------------------------
// Icon & Color Mapping
// ---------------------------------------------------------------------------

const typeIconMap: Record<NotificationType, LucideIcon> = {
  appointment: CalendarCheck,
  payment: CreditCard,
  health: Heart,
  stock: Package,
  task: ClipboardCheck,
  announcement: Megaphone,
  package: Package,
  queue: Clock,
};

const typeColorMap: Record<NotificationType, string> = {
  appointment: "text-blue-500 bg-blue-50 dark:bg-blue-950/40",
  payment: "text-green-500 bg-green-50 dark:bg-green-950/40",
  health: "text-red-500 bg-red-50 dark:bg-red-950/40",
  stock: "text-orange-500 bg-orange-50 dark:bg-orange-950/40",
  task: "text-purple-500 bg-purple-50 dark:bg-purple-950/40",
  announcement: "text-yellow-600 bg-yellow-50 dark:bg-yellow-950/40",
  package: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
  queue: "text-teal-600 bg-teal-50 dark:bg-teal-950/40",
};

const typeBorderMap: Record<NotificationType, string> = {
  appointment: "border-l-blue-500",
  payment: "border-l-green-500",
  health: "border-l-red-500",
  stock: "border-l-orange-500",
  task: "border-l-purple-500",
  announcement: "border-l-yellow-500",
  package: "border-l-amber-500",
  queue: "border-l-teal-500",
};

const typeLabels: Record<NotificationType, string> = {
  appointment: "Randevu",
  payment: "Odeme",
  health: "Saglik",
  stock: "Stok",
  task: "Gorev",
  announcement: "Duyuru",
  package: "Ders Paketi",
  queue: "Sira",
};

const filterTypes: { value: "all" | NotificationType; label: string }[] = [
  { value: "all", label: "Tumu" },
  { value: "appointment", label: "Randevu" },
  { value: "payment", label: "Odeme" },
  { value: "health", label: "Saglik" },
  { value: "stock", label: "Stok" },
  { value: "task", label: "Gorev" },
  { value: "announcement", label: "Duyuru" },
  { value: "package", label: "Ders Paketi" },
  { value: "queue", label: "Sira" },
];

// ---------------------------------------------------------------------------
// Relative Time Helper
// ---------------------------------------------------------------------------

export function getRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "Az once";
  if (diffMin < 60) return `${diffMin} dk once`;
  if (diffHour < 24) return `${diffHour} saat once`;
  if (diffDay === 1) return "Dun";
  if (diffDay < 7) return `${diffDay} gun once`;
  if (diffDay < 30) return `${Math.floor(diffDay / 7)} hafta once`;
  return `${Math.floor(diffDay / 30)} ay once`;
}

// ---------------------------------------------------------------------------
// Date Group Helper
// ---------------------------------------------------------------------------

function getDateGroup(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const itemDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (itemDate.getTime() === today.getTime()) return "Bugun";
  if (itemDate.getTime() === yesterday.getTime()) return "Dun";
  return "Daha Onceki";
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const listVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { type: "spring", stiffness: 300, damping: 24 },
  },
  exit: {
    opacity: 0,
    x: 12,
    transition: { duration: 0.15 },
  },
};

// ---------------------------------------------------------------------------
// Main Component
// ---------------------------------------------------------------------------

export function NotificationList({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onNavigate,
  maxItems,
  showFilters = false,
  compact = false,
}: NotificationListProps) {
  const [activeFilter, setActiveFilter] = useState<"all" | NotificationType>("all");
  const [readFilter, setReadFilter] = useState<"all" | "unread">("all");

  const filtered = useMemo(() => {
    let result = [...notifications];

    if (activeFilter !== "all") {
      result = result.filter((n) => n.type === activeFilter);
    }

    if (readFilter === "unread") {
      result = result.filter((n) => !n.isRead);
    }

    result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    if (maxItems) {
      result = result.slice(0, maxItems);
    }

    return result;
  }, [notifications, activeFilter, readFilter, maxItems]);

  // Group by date for full mode
  const grouped = useMemo(() => {
    if (compact) return null;

    const groups: Record<string, NotificationItem[]> = {};
    const order = ["Bugun", "Dun", "Daha Onceki"];

    for (const item of filtered) {
      const group = getDateGroup(item.createdAt);
      if (!groups[group]) groups[group] = [];
      groups[group].push(item);
    }

    return order
      .filter((g) => groups[g]?.length)
      .map((g) => ({ label: g, items: groups[g] }));
  }, [filtered, compact]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="flex flex-col">
      {/* Filters */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="mb-4 space-y-3"
        >
          {/* Read filter */}
          <div className="flex items-center gap-2">
            <Button
              variant={readFilter === "all" ? "default" : "outline"}
              size="sm"
              onClick={() => setReadFilter("all")}
            >
              Tumu
            </Button>
            <Button
              variant={readFilter === "unread" ? "default" : "outline"}
              size="sm"
              onClick={() => setReadFilter("unread")}
            >
              Okunmamis
              {unreadCount > 0 && (
                <Badge variant="destructive" className="ml-1.5 px-1.5 py-0 text-[10px]">
                  {unreadCount}
                </Badge>
              )}
            </Button>
          </div>

          {/* Type filter */}
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            {filterTypes.map((ft) => (
              <Button
                key={ft.value}
                variant={activeFilter === ft.value ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveFilter(ft.value)}
                className="text-xs"
              >
                {ft.value !== "all" && (() => {
                  const Icon = typeIconMap[ft.value as NotificationType];
                  return <Icon className="mr-1 h-3 w-3" />;
                })()}
                {ft.label}
              </Button>
            ))}
          </div>
        </motion.div>
      )}

      {/* Empty state */}
      {filtered.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3 }}
          className={cn(
            "flex flex-col items-center justify-center text-center",
            compact ? "py-8" : "py-16"
          )}
        >
          <motion.div
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, type: "spring", stiffness: 200, damping: 15 }}
          >
            <BellOff className={cn(
              "text-muted-foreground/50",
              compact ? "h-10 w-10" : "h-16 w-16"
            )} />
          </motion.div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className={cn(
              "mt-3 text-muted-foreground",
              compact ? "text-xs" : "text-sm"
            )}
          >
            Bildirim bulunamadi
          </motion.p>
        </motion.div>
      )}

      {/* Compact mode (dropdown) */}
      {compact && filtered.length > 0 && (
        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="visible"
          className="flex flex-col"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                compact
                onMarkRead={onMarkRead}
                onNavigate={onNavigate}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Full mode (page) with date groups */}
      {!compact && grouped && grouped.length > 0 && (
        <div className="space-y-6">
          {grouped.map((group) => (
            <div key={group.label}>
              <motion.h3
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="mb-3 text-sm font-semibold text-muted-foreground"
              >
                {group.label}
              </motion.h3>
              <motion.div
                variants={listVariants}
                initial="hidden"
                animate="visible"
                className="space-y-2"
              >
                <AnimatePresence mode="popLayout">
                  {group.items.map((notification) => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      compact={false}
                      onMarkRead={onMarkRead}
                      onNavigate={onNavigate}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Single Notification Row
// ---------------------------------------------------------------------------

interface NotificationRowProps {
  notification: NotificationItem;
  compact: boolean;
  onMarkRead: (id: string) => void;
  onNavigate?: (link: string) => void;
}

function NotificationRow({ notification, compact, onMarkRead, onNavigate }: NotificationRowProps) {
  const Icon = typeIconMap[notification.type];
  const colorClass = typeColorMap[notification.type];
  const borderClass = typeBorderMap[notification.type];

  const goToLink = (link: string) => {
    if (onNavigate) {
      onNavigate(link);
    } else {
      window.location.href = link;
    }
  };

  const handleClick = () => {
    if (!notification.isRead) {
      onMarkRead(notification.id);
    }
    if (notification.link) {
      goToLink(notification.link);
    }
  };

  return (
    <motion.div
      layout
      variants={itemVariants}
      exit="exit"
      onClick={handleClick}
      className={cn(
        "group flex cursor-pointer items-start gap-3 border-l-4 transition-colors",
        compact ? "px-3 py-2.5" : "rounded-lg border bg-card p-4 shadow-sm",
        notification.isRead
          ? cn("border-l-transparent bg-muted/30", !compact && "border-l-transparent")
          : cn(borderClass, "bg-white dark:bg-card"),
        compact ? "hover:bg-accent/50" : "hover:shadow-md"
      )}
    >
      {/* Icon */}
      <motion.div
        whileHover={{ scale: 1.1 }}
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full",
          colorClass,
          compact ? "h-8 w-8" : "h-10 w-10"
        )}
      >
        <Icon className={compact ? "h-4 w-4" : "h-5 w-5"} />
      </motion.div>

      {/* Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "leading-snug",
              compact ? "text-xs" : "text-sm",
              !notification.isRead ? "font-semibold" : "font-medium text-muted-foreground"
            )}
          >
            {notification.title}
          </p>
          <span
            className={cn(
              "shrink-0 text-muted-foreground",
              compact ? "text-[10px]" : "text-xs"
            )}
          >
            {getRelativeTime(notification.createdAt)}
          </span>
        </div>

        <p
          className={cn(
            "mt-0.5 text-muted-foreground",
            compact ? "line-clamp-1 text-[11px]" : "text-sm",
            !compact && notification.isRead && "text-muted-foreground/70"
          )}
        >
          {notification.body}
        </p>

        {/* Detail link for full mode */}
        {!compact && notification.data?.entityType && notification.data?.entityId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.1 }}
            className="mt-2"
          >
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-primary"
              onClick={(e) => {
                e.stopPropagation();
                if (notification.link) {
                  goToLink(notification.link);
                }
              }}
            >
              <ExternalLink className="mr-1 h-3 w-3" />
              Detay
            </Button>
          </motion.div>
        )}
      </div>

      {/* Unread indicator */}
      {!notification.isRead && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
          className={cn(
            "shrink-0 rounded-full bg-blue-500",
            compact ? "mt-1 h-2 w-2" : "mt-1.5 h-2.5 w-2.5"
          )}
        />
      )}
    </motion.div>
  );
}
