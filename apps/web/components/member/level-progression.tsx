"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RiderLevel } from "@benimkulubum/shared";

interface LevelProgressionProps {
  currentLevel: RiderLevel;
  hasRecommendation?: boolean;
  className?: string;
}

const LEVELS: { key: RiderLevel; label: string }[] = [
  { key: "BEGINNER", label: "Baslangic" },
  { key: "INTERMEDIATE", label: "Orta" },
  { key: "ADVANCED", label: "Ileri" },
];

function getLevelIndex(level: RiderLevel): number {
  return LEVELS.findIndex((l) => l.key === level);
}

export function LevelProgression({
  currentLevel,
  hasRecommendation = false,
  className,
}: LevelProgressionProps) {
  const currentIndex = getLevelIndex(currentLevel);

  return (
    <div className={cn("flex items-center justify-center gap-0", className)}>
      {LEVELS.map((level, index) => {
        const isPast = index < currentIndex;
        const isCurrent = index === currentIndex;
        const isNext = index === currentIndex + 1;
        const isFuture = index > currentIndex;

        return (
          <div key={level.key} className="flex items-center">
            {/* Circle */}
            <div className="flex flex-col items-center">
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  delay: index * 0.3,
                  type: "spring",
                  stiffness: 300,
                  damping: 20,
                }}
                className={cn(
                  "relative flex items-center justify-center rounded-full border-2 transition-all",
                  isCurrent && "h-14 w-14 border-primary bg-primary text-primary-foreground shadow-lg",
                  isPast && "h-11 w-11 border-green-500 bg-green-500 text-white",
                  isFuture && !isNext && "h-11 w-11 border-muted-foreground/30 bg-muted/50 text-muted-foreground",
                  isNext && !hasRecommendation && "h-11 w-11 border-muted-foreground/30 bg-muted/50 text-muted-foreground",
                  isNext && hasRecommendation && "h-11 w-11 border-green-500 bg-muted/50 text-green-600"
                )}
              >
                {isPast ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: index * 0.3 + 0.2 }}
                  >
                    <Check className="h-5 w-5" />
                  </motion.div>
                ) : (
                  <span className={cn("text-sm font-bold", isCurrent && "text-base")}>
                    {index + 1}
                  </span>
                )}

                {/* Pulsing ring for recommendation */}
                {isNext && hasRecommendation && (
                  <motion.div
                    className="absolute inset-0 rounded-full border-2 border-green-500"
                    animate={{
                      scale: [1, 1.3, 1],
                      opacity: [0.8, 0, 0.8],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                )}
              </motion.div>

              {/* Label */}
              <motion.span
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.3 + 0.15 }}
                className={cn(
                  "mt-2 text-xs font-medium",
                  isCurrent && "text-primary font-semibold text-sm",
                  isPast && "text-green-600",
                  isFuture && "text-muted-foreground"
                )}
              >
                {level.label}
              </motion.span>
            </div>

            {/* Connecting line */}
            {index < LEVELS.length - 1 && (
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ delay: index * 0.3 + 0.1, duration: 0.4 }}
                className={cn(
                  "mx-2 mb-6 h-0.5 w-16 origin-left",
                  index < currentIndex
                    ? "bg-green-500"
                    : "bg-muted-foreground/20"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
