"use client";

import { motion } from "framer-motion";
import { Info } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { BoardingInvoiceSection } from "@/components/horses/boarding-invoice-section";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface HorseBoardingTabProps {
  horseId: string;
  horseName: string;
  isBoarder: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HorseBoardingTab({
  horseId,
  horseName,
  isBoarder,
}: HorseBoardingTabProps) {
  if (!isBoarder) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                  "bg-blue-100 text-blue-700"
                )}
              >
                <Info className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold">
                  Pansiyon Faturasi Uygulanmiyor
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Bu at kulube ait oldugu icin pansiyon faturasi uygulanmamaktadir.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <BoardingInvoiceSection horseId={horseId} horseName={horseName} />
    </motion.div>
  );
}
