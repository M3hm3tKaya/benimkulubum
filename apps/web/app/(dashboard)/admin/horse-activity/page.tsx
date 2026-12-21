"use client";

import { motion } from "framer-motion";
import { Activity } from "lucide-react";
import { HorseActivityBoard } from "@/components/horses/horse-activity-board";

export default function AdminHorseActivityPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 sm:p-6 space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Activity className="h-6 w-6" />
          Gunluk Cikis Takibi
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Hangi atlar bugun cikti, lonj yapti mi - randevulardan otomatik takip
          edin ve manuel aktivite kaydi girin
        </p>
      </div>
      <HorseActivityBoard canEdit={true} />
    </motion.div>
  );
}
