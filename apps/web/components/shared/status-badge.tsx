"use client";

import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusColorMap: Record<string, string> = {
  // Genel durumlar
  PENDING_OWNER_APPROVAL: "bg-amber-100 text-amber-800 border-amber-200",
  PENDING: "bg-yellow-100 text-yellow-800 border-yellow-200",
  CONFIRMED: "bg-green-100 text-green-800 border-green-200",
  ACTIVE: "bg-green-100 text-green-800 border-green-200",
  PAID: "bg-green-100 text-green-800 border-green-200",
  COMPLETED: "bg-green-100 text-green-800 border-green-200",
  CANCELLED: "bg-red-100 text-red-800 border-red-200",
  RETIRED: "bg-red-100 text-red-800 border-red-200",
  MAINTENANCE: "bg-yellow-100 text-yellow-800 border-yellow-200",
  IN_PROGRESS: "bg-blue-100 text-blue-800 border-blue-200",
  PARTIAL: "bg-blue-100 text-blue-800 border-blue-200",
  OVERDUE: "bg-red-100 text-red-800 border-red-200",
  URGENT: "bg-red-100 text-red-800 border-red-200",
  DRAFT: "bg-gray-100 text-gray-800 border-gray-200",
  ARCHIVED: "bg-gray-100 text-gray-800 border-gray-200",
  SUSPENDED: "bg-orange-100 text-orange-800 border-orange-200",
  EXPIRED: "bg-orange-100 text-orange-800 border-orange-200",
  APPROVED: "bg-green-100 text-green-800 border-green-200",
  REJECTED: "bg-red-100 text-red-800 border-red-200",
};

const statusLabelMap: Record<string, string> = {
  PENDING_OWNER_APPROVAL: "Sahip Onayi",
  PENDING: "Beklemede",
  CONFIRMED: "Onaylandi",
  ACTIVE: "Aktif",
  PAID: "Odendi",
  COMPLETED: "Tamamlandi",
  CANCELLED: "Iptal",
  RETIRED: "Emekli",
  MAINTENANCE: "Bakimda",
  IN_PROGRESS: "Devam Ediyor",
  PARTIAL: "Kismi",
  OVERDUE: "Gecikti",
  URGENT: "Acil",
  DRAFT: "Taslak",
  ARCHIVED: "Arsivlendi",
  SUSPENDED: "Askiya Alindi",
  EXPIRED: "Suresi Doldu",
  APPROVED: "Onaylandi",
  REJECTED: "Reddedildi",
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colorClass = statusColorMap[status] ?? "bg-gray-100 text-gray-800 border-gray-200";
  const label = statusLabelMap[status] ?? status;

  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      className="inline-flex"
    >
      <Badge
        variant="outline"
        className={cn("font-medium min-h-[24px] flex items-center", colorClass, className)}
      >
        {label}
      </Badge>
    </motion.div>
  );
}
