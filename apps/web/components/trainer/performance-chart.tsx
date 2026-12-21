"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Evaluation {
  date: string;
  performance: number;
  horseName: string;
}

interface PerformanceChartProps {
  evaluations: Evaluation[];
  className?: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getScoreColor(score: number): string {
  if (score <= 3) return "#ef4444";
  if (score <= 5) return "#f97316";
  if (score <= 7) return "#eab308";
  return "#22c55e";
}

function CustomDot(props: any) {
  const { cx, cy, payload } = props;
  if (!cx || !cy) return null;
  const color = getScoreColor(payload.performance);
  return (
    <circle
      cx={cx}
      cy={cy}
      r={5}
      fill={color}
      stroke="#fff"
      strokeWidth={2}
    />
  );
}

function CustomTooltipContent({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0].payload;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md">
      <p className="text-sm font-semibold">{data.date}</p>
      <p className="text-sm text-muted-foreground mt-1">
        Puan:{" "}
        <span
          className="font-bold"
          style={{ color: getScoreColor(data.performance) }}
        >
          {data.performance}/10
        </span>
      </p>
      <p className="text-xs text-muted-foreground mt-0.5">
        At: {data.horseName}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PerformanceChart({
  evaluations,
  className,
}: PerformanceChartProps) {
  const average = useMemo(() => {
    if (evaluations.length === 0) return 0;
    const sum = evaluations.reduce((acc, e) => acc + e.performance, 0);
    return Math.round((sum / evaluations.length) * 10) / 10;
  }, [evaluations]);

  const chartData = useMemo(() => {
    return [...evaluations].sort((a, b) => {
      const [da, ma, ya] = a.date.split(".");
      const [db, mb, yb] = b.date.split(".");
      return (
        new Date(`${ya}-${ma}-${da}`).getTime() -
        new Date(`${yb}-${mb}-${db}`).getTime()
      );
    });
  }, [evaluations]);

  if (evaluations.length === 0) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
        Henuz degerlendirme verisi yok.
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={cn("w-full", className)}
    >
      <div className="mb-2 text-sm text-muted-foreground">
        Ortalama Puan:{" "}
        <span className="font-semibold text-foreground">{average}/10</span>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={30}
          />
          <Tooltip content={<CustomTooltipContent />} />
          <ReferenceLine
            y={average}
            stroke="#94a3b8"
            strokeDasharray="6 4"
            label={{
              value: `Ort: ${average}`,
              position: "right",
              fontSize: 11,
              fill: "#94a3b8",
            }}
          />
          <Line
            type="monotone"
            dataKey="performance"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={<CustomDot />}
            activeDot={{ r: 7, strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
