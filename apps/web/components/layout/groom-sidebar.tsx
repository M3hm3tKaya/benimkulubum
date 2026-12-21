"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  ClipboardCheck,
  Heart,
  Wheat,
  Eye,
  Wrench,
  Package,
  Activity,
} from "lucide-react";
import { SidebarItem } from "@/components/layout/sidebar-item";

const navItems = [
  { icon: ClipboardCheck, label: "Görevler", href: "/groom" },
  { icon: Heart, label: "Atlar", href: "/groom/horses" },
  { icon: Activity, label: "Gunluk Cikis", href: "/groom/activity" },
  { icon: Wheat, label: "Beslenme", href: "/groom/feeding" },
  { icon: Eye, label: "Gözlemler", href: "/groom/observations" },
  { icon: Wrench, label: "Ekipman", href: "/groom/equipment" },
  { icon: Package, label: "Stok", href: "/groom/stock" },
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

export function GroomSidebar() {
  const pathname = usePathname();

  return (
    <motion.nav
      variants={sidebarVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col gap-1 p-4"
    >
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Seyis Paneli
      </p>
      {navItems.map((item) => (
        <motion.div key={item.href} variants={itemVariants}>
          <SidebarItem
            icon={item.icon}
            label={item.label}
            href={item.href}
            isActive={
              item.href === "/groom"
                ? pathname === "/groom"
                : pathname.startsWith(item.href)
            }
          />
        </motion.div>
      ))}
    </motion.nav>
  );
}
