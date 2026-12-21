"use client";

import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import type { LucideIcon } from "lucide-react";
import {
  LayoutDashboard,
  CalendarCheck,
  TrendingUp,
  Megaphone,
  User,
  CalendarDays,
  Users,
  Calendar,
  Trophy,
  ClipboardList,
  ClipboardCheck,
  Wheat,
  Eye,
  Package,
  Wrench,
  Hexagon,
  MoreHorizontal,
} from "lucide-react";

interface Tab {
  icon: LucideIcon;
  label: string;
  href: string;
}

const MEMBER_TABS: Tab[] = [
  { icon: LayoutDashboard, label: "Anasayfa", href: "/member" },
  { icon: CalendarCheck, label: "Randevu", href: "/member/packages" },
  { icon: TrendingUp, label: "Ilerleme", href: "/member/progress" },
  { icon: Megaphone, label: "Duyurular", href: "/member/announcements" },
  { icon: User, label: "Profil", href: "/member/my-horse" },
];

const TRAINER_TABS: Tab[] = [
  { icon: CalendarDays, label: "Program", href: "/trainer" },
  { icon: Users, label: "Biniciler", href: "/trainer/riders" },
  { icon: Calendar, label: "Takvim", href: "/trainer/calendar" },
  { icon: Trophy, label: "Yarislar", href: "/trainer/competitions" },
  { icon: ClipboardList, label: "Planlar", href: "/trainer/plans" },
];

const GROOM_TABS: Tab[] = [
  { icon: ClipboardCheck, label: "Gorevler", href: "/groom" },
  { icon: Wheat, label: "Beslenme", href: "/groom/feeding" },
  { icon: Eye, label: "Gozlem", href: "/groom/observations" },
  { icon: Package, label: "Stok", href: "/groom/stock" },
  { icon: Wrench, label: "Ekipman", href: "/groom/equipment" },
];

const ADMIN_TABS: Tab[] = [
  { icon: LayoutDashboard, label: "Panel", href: "/admin" },
  { icon: CalendarCheck, label: "Randevu", href: "/admin/appointments" },
  { icon: Hexagon, label: "Atlar", href: "/admin/horses" },
  { icon: Users, label: "Kullanici", href: "/admin/users" },
  { icon: MoreHorizontal, label: "Daha", href: "#more" },
];

const TABS_BY_ROLE: Record<string, Tab[]> = {
  MEMBER: MEMBER_TABS,
  TRAINER: TRAINER_TABS,
  GROOM: GROOM_TABS,
  ADMIN: ADMIN_TABS,
};

function isActive(pathname: string, href: string): boolean {
  if (href === "#more") return false;
  // For root role paths (e.g. /admin, /member), require exact match
  // to avoid /admin matching /admin/appointments
  const segments = href.split("/").filter(Boolean);
  if (segments.length === 1) {
    return pathname === href || pathname === href + "/";
  }
  return pathname.startsWith(href);
}

interface BottomNavProps {
  onMorePress?: () => void;
}

export function BottomNav({ onMorePress }: BottomNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { userData } = useAuth();

  const role = userData?.role;
  if (!role) return null;

  const tabs = TABS_BY_ROLE[role];
  if (!tabs) return null;

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden border-t bg-white dark:bg-card shadow-[0_-1px_3px_rgba(0,0,0,0.1)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="flex h-[60px] items-center justify-around">
        {tabs.map((tab) => {
          const active = isActive(pathname, tab.href);
          const Icon = tab.icon;

          const handlePress = () => {
            if (tab.href === "#more") {
              onMorePress?.();
            } else {
              router.push(tab.href);
            }
          };

          return (
            <button
              key={tab.href}
              onClick={handlePress}
              className="flex flex-1 flex-col items-center justify-center gap-0.5 py-1 transition-colors"
              aria-current={active ? "page" : undefined}
            >
              <Icon
                className="h-6 w-6"
                style={{ color: active ? "#1B4F72" : "#9CA3AF" }}
                strokeWidth={active ? 2.2 : 1.8}
              />
              <span
                className="text-[10px] leading-tight font-medium"
                style={{ color: active ? "#1B4F72" : "#9CA3AF" }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
