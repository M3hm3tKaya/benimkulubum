"use client";

import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import {
  CalendarCheck,
  Ticket,
  CreditCard,
  TrendingUp,
  Heart,
  Megaphone,
  MessageSquare,
  FileText,
  BookOpen,
  Globe,
} from "lucide-react";
import { SidebarItem } from "@/components/layout/sidebar-item";

const navItems = [
  { icon: CalendarCheck, label: "Dashboard", href: "/member" },
  { icon: Ticket, label: "Paketlerim", href: "/member/packages" },
  { icon: CreditCard, label: "Ödemeler", href: "/member/payments" },
  { icon: TrendingUp, label: "İlerleme", href: "/member/progress" },
  { icon: Heart, label: "Atım", href: "/member/my-horse" },
  { icon: BookOpen, label: "Pansiyoner Programi", href: "/member/boarder-program" },
  { icon: FileText, label: "Belgelerim", href: "/member/documents" },
  { icon: Megaphone, label: "Duyurular", href: "/member/announcements" },
  { icon: MessageSquare, label: "Geri Bildirim", href: "/member/feedback" },
  { icon: Globe, label: "Federasyon", href: "/member/federation" },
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

export function MemberSidebar() {
  const pathname = usePathname();

  return (
    <motion.nav
      variants={sidebarVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col gap-1 p-4"
    >
      <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Üye Paneli
      </p>
      {navItems.map((item) => (
        <motion.div key={item.href} variants={itemVariants}>
          <SidebarItem
            icon={item.icon}
            label={item.label}
            href={item.href}
            isActive={
              item.href === "/member"
                ? pathname === "/member"
                : pathname.startsWith(item.href)
            }
          />
        </motion.div>
      ))}
    </motion.nav>
  );
}
