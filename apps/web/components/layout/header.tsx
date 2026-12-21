"use client";

import { useState, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  Menu,
  LogOut,
  User,
  ChevronDown,
  CheckCheck,
  ArrowRight,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useAuth } from "@/lib/auth-context";
import { signOutUser } from "@benimkulubum/firebase/auth";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  NotificationList,
  type NotificationItem,
  type NotificationType,
} from "@/components/notifications/notification-list";
import { useNotifications, useClubMutation } from "@/lib/hooks/use-club-data";
import { toSafeDate } from "@/lib/date-utils";

// ---------------------------------------------------------------------------
// Firestore -> NotificationItem mapping helpers
// ---------------------------------------------------------------------------

const VALID_NOTIFICATION_TYPES: NotificationType[] = [
  "appointment",
  "payment",
  "health",
  "stock",
  "task",
  "announcement",
  "package",
  "queue",
];

function toNotificationType(value: unknown): NotificationType {
  return VALID_NOTIFICATION_TYPES.includes(value as NotificationType)
    ? (value as NotificationType)
    : "announcement";
}

// ---------------------------------------------------------------------------
// Header Props
// ---------------------------------------------------------------------------

interface HeaderProps {
  onMenuToggle?: () => void;
}

// ---------------------------------------------------------------------------
// Header Component
// ---------------------------------------------------------------------------

export function Header({ onMenuToggle }: HeaderProps) {
  const { user, userData } = useAuth();
  const router = useRouter();
  const { data: rawNotifications, loading: notificationsLoading } =
    useNotifications();
  const { updateItem: updateNotification } = useClubMutation("notifications");

  const handleLogout = async () => {
    try {
      await signOutUser();
      router.push("/login");
    } catch (error) {
      console.error("Çıkış hatası:", error);
    }
  };
  const [isNotifOpen, setIsNotifOpen] = useState(false);

  // Firestore kayitlarini kullaniciya gore filtrele ve NotificationItem'a cevir
  const notifications = useMemo<NotificationItem[]>(() => {
    const currentIds = [userData?.id, user?.uid].filter(Boolean) as string[];
    if (currentIds.length === 0) return [];

    return rawNotifications
      .filter((n) => {
        const targetId = (n.userId ?? n.recipientId) as string | undefined;
        return targetId !== undefined && currentIds.includes(targetId);
      })
      .map((n) => ({
        id: String(n.id ?? ""),
        userId: String(n.userId ?? n.recipientId ?? ""),
        title: String(n.title ?? ""),
        body: String(n.body ?? n.message ?? ""),
        type: toNotificationType(n.type),
        // Eski (read) ve yeni (isRead) sema uyumu: biri false ise okunmamis
        isRead: !(n.isRead === false || n.read === false),
        createdAt: toSafeDate(n.createdAt),
        data: n.data as NotificationItem["data"],
        link: typeof n.link === "string" ? n.link : undefined,
      }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 20);
  }, [rawNotifications, userData?.id, user?.uid]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const initials = userData?.displayName
    ? userData.displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "KU";

  const handleMarkRead = useCallback(
    async (id: string) => {
      try {
        await updateNotification(id, {
          isRead: true,
          read: true,
          readAt: new Date(),
        });
      } catch (error) {
        console.error("Bildirim okundu isaretlenemedi:", error);
      }
    },
    [updateNotification]
  );

  const handleMarkAllRead = useCallback(async () => {
    const unread = notifications.filter((n) => !n.isRead);
    try {
      await Promise.all(
        unread.map((n) =>
          updateNotification(n.id, {
            isRead: true,
            read: true,
            readAt: new Date(),
          })
        )
      );
    } catch (error) {
      console.error("Bildirimler okundu isaretlenemedi:", error);
    }
  }, [notifications, updateNotification]);

  const handleNotificationNavigate = useCallback(
    (link: string) => {
      setIsNotifOpen(false);
      router.push(link);
    },
    [router]
  );

  return (
    <motion.header
      initial={{ y: -64 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="fixed top-0 left-0 right-0 z-50 flex h-16 items-center justify-between border-b bg-background px-4 md:px-6"
    >
      {/* Left: Mobile menu + Branding */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden min-h-[44px] min-w-[44px]"
          onClick={onMenuToggle}
        >
          <Menu className="h-5 w-5" />
          <span className="sr-only">Menu</span>
        </Button>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-lg font-bold text-primary"
        >
          BenimKulübüm
        </motion.span>
      </div>

      {/* Right: Notifications + User dropdown */}
      <div className="flex items-center gap-2">
        {/* Notification Bell with Popover */}
        <Popover open={isNotifOpen} onOpenChange={setIsNotifOpen}>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative min-h-[44px] min-w-[44px]">
              <Bell className="h-5 w-5" />
              <AnimatePresence>
                {unreadCount > 0 && (
                  <motion.span
                    key="badge"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 20 }}
                    className="absolute -right-0.5 -top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white"
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </motion.span>
                )}
              </AnimatePresence>
              <span className="sr-only">Bildirimler</span>
            </Button>
          </PopoverTrigger>

          <PopoverContent
            align="end"
            sideOffset={8}
            className="w-[calc(100vw-2rem)] sm:w-[380px] p-0 overflow-hidden"
          >
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {/* Dropdown Header */}
              <div className="flex items-center justify-between border-b px-4 py-3">
                <h4 className="text-sm font-semibold">Bildirimler</h4>
                {unreadCount > 0 && (
                  <motion.div whileTap={{ scale: 0.95 }}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-primary"
                      onClick={handleMarkAllRead}
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Tümü Okundu
                    </Button>
                  </motion.div>
                )}
              </div>

              {/* Notification List (compact) */}
              <div className="max-h-[360px] overflow-y-auto">
                {notificationsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : notifications.length === 0 ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Bildirim yok
                  </p>
                ) : (
                  <NotificationList
                    notifications={notifications}
                    onMarkRead={handleMarkRead}
                    onMarkAllRead={handleMarkAllRead}
                    onNavigate={handleNotificationNavigate}
                    maxItems={5}
                    compact
                  />
                )}
              </div>

              {/* Dropdown Footer */}
              <div className="border-t px-4 py-2.5">
                <Link
                  href="/admin/notifications"
                  onClick={() => setIsNotifOpen(false)}
                  className="flex items-center justify-center gap-1.5 text-xs font-medium text-primary hover:underline"
                >
                  Tüm Bildirimleri Gör
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </motion.div>
          </PopoverContent>
        </Popover>

        {/* User Avatar Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 px-2">
              <Avatar className="h-8 w-8">
                <AvatarImage
                  src={userData?.photoURL ?? undefined}
                  alt={userData?.displayName ?? "Kullanıcı"}
                />
                <AvatarFallback className="text-xs">{initials}</AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium md:inline-block">
                {userData?.displayName ?? "Kullanıcı"}
              </span>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <AnimatePresence>
            <DropdownMenuContent align="end" className="w-48" asChild>
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
              >
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-medium">
                    {userData?.displayName ?? "Kullanıcı"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {userData?.email ?? ""}
                  </p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer">
                  <User className="mr-2 h-4 w-4" />
                  Profil
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="cursor-pointer text-destructive focus:text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  Çıkış Yap
                </DropdownMenuItem>
              </motion.div>
            </DropdownMenuContent>
          </AnimatePresence>
        </DropdownMenu>
      </div>
    </motion.header>
  );
}
