"use client";

import { useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  NotificationList,
  type NotificationItem,
} from "@/components/notifications/notification-list";
import { cn } from "@/lib/utils";
import { useNotifications, useClubMutation } from "@/lib/hooks/use-club-data";

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function AdminNotificationsPage() {
  const { data: rawNotifications, loading: notificationsLoading } = useNotifications();
  const { updateItem } = useClubMutation("notifications");

  const notifications = useMemo(() => {
    return rawNotifications.map((n) => ({
      id: n.id as string,
      userId: (n.userId as string) ?? "",
      title: (n.title as string) ?? "",
      body: (n.body as string) ?? "",
      type: (n.type ?? "task"),
      isRead: (n.isRead as boolean) ?? false,
      createdAt: n.createdAt ? (n.createdAt as any).toDate?.() ?? new Date(n.createdAt as string) : new Date(),
      data: n.data as any,
      link: (n.link as string) ?? undefined,
    })) as NotificationItem[];
  }, [rawNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkRead = useCallback(async (id: string) => {
    try {
      await updateItem(id, { isRead: true });
    } catch {}
  }, [updateItem]);

  const handleMarkAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.isRead);
    for (const n of unread) {
      try { await updateItem(n.id, { isRead: true }); } catch {}
    }
  }, [notifications, updateItem]);

  if (notificationsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <motion.div
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
          className="flex items-center gap-3"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
            <Bell className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Bildirimler</h1>
            {unreadCount > 0 && (
              <p className="text-sm text-muted-foreground">
                {unreadCount} okunmamis bildirim
              </p>
            )}
          </div>
        </motion.div>

        {unreadCount > 0 && (
          <motion.div
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            whileTap={{ scale: 0.97 }}
          >
            <Button
              variant="outline"
              size="sm"
              onClick={handleMarkAllRead}
              className="gap-2"
            >
              <CheckCheck className="h-4 w-4" />
              Tumu Okundu Isaretle
            </Button>
          </motion.div>
        )}
      </div>

      {/* Notification List (full mode) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
      >
        <NotificationList
          notifications={notifications}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
          showFilters
          compact={false}
        />
      </motion.div>
    </motion.div>
  );
}
