"use client";

import { AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "min-h-screen flex items-center justify-center",
        "bg-gradient-to-br from-primary/5 via-background to-primary/10"
      )}
    >
      <AnimatePresence mode="wait">{children}</AnimatePresence>
    </div>
  );
}
