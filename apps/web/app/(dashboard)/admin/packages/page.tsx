"use client";

import { motion } from "framer-motion";
import { Ticket } from "lucide-react";
import { LessonPackageManager } from "@/components/admin/lesson-package-manager";
import { cn } from "@/lib/utils";

export default function AdminPackagesPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      <motion.h1
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex items-center gap-2 text-2xl font-bold"
      >
        <Ticket className="h-6 w-6" />
        Ders Paketleri
      </motion.h1>

      <LessonPackageManager />
    </motion.div>
  );
}
