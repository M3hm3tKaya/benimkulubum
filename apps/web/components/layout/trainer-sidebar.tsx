"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  CalendarDays,
  Users,
  ClipboardList,
  Calendar,
  Trophy,
} from "lucide-react";
import { SidebarItem } from "@/components/layout/sidebar-item";

const navItems = [
  { icon: CalendarDays, label: "Dashboard", href: "/trainer" },
  { icon: Users, label: "Biniciler", href: "/trainer/riders" },
  { icon: ClipboardList, label: "Planlar", href: "/trainer/plans" },
  { icon: Calendar, label: "Takvim", href: "/trainer/calendar" },
  { icon: Trophy, label: "Yarışlar", href: "/trainer/competitions" },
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

export function TrainerSidebar() {
  const pathname = usePathname();

  return (
    <motion.nav
      variants={sidebarVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col gap-1 p-4"
    >
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Eğitmen Paneli
      </p>
      {navItems.map((item) => (
        <motion.div key={item.href} variants={itemVariants}>
          <SidebarItem
            icon={item.icon}
            label={item.label}
            href={item.href}
            isActive={
              item.href === "/trainer"
                ? pathname === "/trainer"
                : pathname.startsWith(item.href)
            }
          />
        </motion.div>
      ))}
    </motion.nav>
  );
}
