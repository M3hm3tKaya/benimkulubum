"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Users,
  Hexagon,
  MapPin,
  CalendarCheck,
  Ticket,
  CreditCard,
  Package,
  Wrench,
  Trophy,
  BadgeCheck,
  Megaphone,
  BarChart3,
  Settings,
  MessageSquarePlus,
  Footprints,
  Activity,
  BookOpen,
} from "lucide-react";
import { SidebarItem } from "@/components/layout/sidebar-item";
import { useAuth } from "@/lib/auth-context";
import { hasModulePermission } from "@benimkulubum/shared";
import type { PermissionModule } from "@benimkulubum/shared";

const navItems: {
  icon: typeof LayoutDashboard;
  label: string;
  href: string;
  module?: PermissionModule;
}[] = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/admin" },
  { icon: Users, label: "Kullanıcılar", href: "/admin/users", module: "users" },
  { icon: Hexagon, label: "Atlar", href: "/admin/horses", module: "horses" },
  { icon: Activity, label: "Gunluk Cikis", href: "/admin/horse-activity", module: "horses" },
  { icon: MapPin, label: "Manejler", href: "/admin/arenas" },
  { icon: CalendarCheck, label: "Randevular", href: "/admin/appointments", module: "appointments" },
  { icon: Footprints, label: "Misafir Gezinti", href: "/admin/guest-rides", module: "guestRides" },
  { icon: Ticket, label: "Ders Paketleri", href: "/admin/packages", module: "packages" },
  { icon: CreditCard, label: "Ödemeler", href: "/admin/payments", module: "payments" },
  { icon: Package, label: "Stok", href: "/admin/stock", module: "stock" },
  { icon: Wrench, label: "Ekipman", href: "/admin/equipment", module: "equipment" },
  { icon: Trophy, label: "Yarışlar", href: "/admin/competitions", module: "competitions" },
  { icon: BadgeCheck, label: "Üyelikler", href: "/admin/memberships", module: "memberships" },
  { icon: Megaphone, label: "Duyurular", href: "/admin/announcements", module: "announcements" },
  { icon: BookOpen, label: "Pansiyoner Kaynaklari", href: "/admin/boarder-resources", module: "boarderResources" },
  { icon: MessageSquarePlus, label: "Geri Bildirimler", href: "/admin/feedback" },
  { icon: BarChart3, label: "Raporlar", href: "/admin/reports", module: "reports" },
  { icon: Settings, label: "Ayarlar", href: "/admin/settings" },
];

const sidebarVariants = {
  hidden: { x: -256, opacity: 0 },
  visible: {
    x: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 30,
      staggerChildren: 0.04,
    },
  },
};

const itemVariants = {
  hidden: { x: -20, opacity: 0 },
  visible: { x: 0, opacity: 1 },
};

export function AdminSidebar() {
  const pathname = usePathname();
  const { userData } = useAuth();

  const visibleItems = navItems.filter(
    (item) => !item.module || hasModulePermission(userData?.permissions, item.module)
  );

  return (
    <motion.nav
      variants={sidebarVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col gap-1 p-4"
    >
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Yönetim Paneli
      </p>
      {visibleItems.map((item) => (
        <motion.div key={item.href} variants={itemVariants}>
          <SidebarItem
            icon={item.icon}
            label={item.label}
            href={item.href}
            isActive={
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href)
            }
          />
        </motion.div>
      ))}
    </motion.nav>
  );
}
