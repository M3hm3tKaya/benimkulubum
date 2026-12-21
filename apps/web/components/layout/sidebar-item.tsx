"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  href: string;
  isActive: boolean;
}

export function SidebarItem({ icon: Icon, label, href, isActive }: SidebarItemProps) {
  return (
    <Link href={href} className="block">
      <motion.div
        whileHover={{ scale: 1.02, backgroundColor: "hsl(var(--accent))" }}
        whileTap={{ scale: 0.97 }}
        transition={{ duration: 0.15 }}
        className={cn(
          "flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors",
          isActive
            ? "border-l-2 border-primary bg-primary/10 text-primary"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Icon className="h-5 w-5 shrink-0" />
        <span>{label}</span>
      </motion.div>
    </Link>
  );
}
