"use client";

import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type SkeletonVariant = "card" | "table" | "form";

interface LoadingSkeletonProps {
  variant: SkeletonVariant;
  count?: number;
  className?: string;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
};

function CardSkeleton() {
  return (
    <motion.div
      variants={itemVariants}
      className="rounded-lg border bg-card p-6"
    >
      <Skeleton className="mb-4 h-4 w-3/4" />
      <Skeleton className="mb-2 h-3 w-full" />
      <Skeleton className="mb-2 h-3 w-5/6" />
      <Skeleton className="h-3 w-2/3" />
    </motion.div>
  );
}

function TableRowSkeleton() {
  return (
    <motion.div
      variants={itemVariants}
      className="flex items-center gap-4 border-b px-4 py-3"
    >
      <Skeleton className="h-4 w-8" />
      <Skeleton className="h-4 w-1/4" />
      <Skeleton className="h-4 w-1/5" />
      <Skeleton className="h-4 w-1/6" />
      <Skeleton className="ml-auto h-4 w-16" />
    </motion.div>
  );
}

function FormFieldSkeleton() {
  return (
    <motion.div variants={itemVariants} className="space-y-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-10 w-full" />
    </motion.div>
  );
}

export function LoadingSkeleton({
  variant,
  count = 3,
  className,
}: LoadingSkeletonProps) {
  const items = Array.from({ length: count }, (_, i) => i);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={cn(
        variant === "card" && "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
        variant === "table" && "rounded-lg border",
        variant === "form" && "space-y-6",
        className
      )}
    >
      {variant === "table" && (
        <motion.div
          variants={itemVariants}
          className="flex items-center gap-4 border-b bg-muted/50 px-4 py-3"
        >
          <Skeleton className="h-4 w-8" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-1/5" />
          <Skeleton className="h-4 w-1/6" />
          <Skeleton className="ml-auto h-4 w-16" />
        </motion.div>
      )}
      {items.map((i) => {
        switch (variant) {
          case "card":
            return <CardSkeleton key={i} />;
          case "table":
            return <TableRowSkeleton key={i} />;
          case "form":
            return <FormFieldSkeleton key={i} />;
          default:
            return null;
        }
      })}
    </motion.div>
  );
}
