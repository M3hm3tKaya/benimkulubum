"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { type ColumnDef } from "@tanstack/react-table";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Banknote,
  Percent,
  Download,
  CalendarDays,
  Loader2,
} from "lucide-react";
import { usePayments, useBoardingInvoices, useHorses, useClubUsers } from "@/lib/hooks/use-club-data";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/shared/data-table";
import { exportToCSV } from "@/components/admin/csv-export";
import { useToast } from "@/hooks/use-toast";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type PeriodKey =
  | "this_month"
  | "last_month"
  | "last_3_months"
  | "last_6_months"
  | "this_year"
  | "custom";

interface MonthlyData {
  month: string;
  monthFull: string;
  gelir: number;
  gider: number;
}

interface CategoryData {
  name: string;
  value: number;
  color: string;
}

interface HorseCost {
  id: string;
  name: string;
  yem: number;
  veteriner: number;
  nalbur: number;
  bakim: number;
  toplam: number;
}

interface MemberPayment {
  id: string;
  name: string;
  toplamBorc: number;
  odenen: number;
  kalan: number;
  tahsilatOrani: number;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const PERIOD_OPTIONS: { value: PeriodKey; label: string }[] = [
  { value: "this_month", label: "Bu Ay" },
  { value: "last_month", label: "Gecen Ay" },
  { value: "last_3_months", label: "Son 3 Ay" },
  { value: "last_6_months", label: "Son 6 Ay" },
  { value: "this_year", label: "Bu Yil" },
  { value: "custom", label: "Ozel Tarih Araligi" },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ---------------------------------------------------------------------------
// Custom Tooltip
// ---------------------------------------------------------------------------

function BarChartTooltip({ active, payload, label }: any) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md">
      <p className="text-sm font-semibold mb-1">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.name} className="text-sm" style={{ color: entry.color }}>
          {entry.name === "gelir" ? "Gelir" : "Gider"}:{" "}
          {formatCurrency(entry.value)}
        </p>
      ))}
    </div>
  );
}

function PieChartTooltip({ active, payload }: any) {
  if (!active || !payload || !payload.length) return null;
  const data = payload[0];
  return (
    <div className="rounded-lg border bg-background p-3 shadow-md">
      <p className="text-sm font-semibold">{data.name}</p>
      <p className="text-sm text-muted-foreground">
        {formatCurrency(data.value)}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const chartVariants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, delay: 0.2 },
  },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AdminReportsPage() {
  const { toast } = useToast();
  const [period, setPeriod] = useState<PeriodKey>("this_year");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  // ----- Firestore Data -----

  const { data: rawPayments, loading: paymentsLoading } = usePayments();
  const { data: rawInvoices } = useBoardingInvoices();
  const { data: rawHorses } = useHorses();
  const { data: rawUsers } = useClubUsers();

  // ----- Computed: Summary -----

  const summary = useMemo(() => {
    const totalRevenue = rawPayments.reduce((sum, p) => sum + ((p.amount as number) ?? 0), 0);
    const paidPayments = rawPayments.filter(p => (p.status as string) === "PAID");
    const totalPaid = paidPayments.reduce((sum, p) => sum + ((p.amount as number) ?? 0), 0);
    const collectionRate = totalRevenue > 0 ? Math.round((totalPaid / totalRevenue) * 100) : 0;
    return { totalRevenue, totalExpenses: 0, netProfit: totalPaid, collectionRate };
  }, [rawPayments]);

  // ----- Computed: Monthly Data -----

  const monthlyData = useMemo(() => {
    const months: Record<string, { gelir: number; gider: number }> = {};
    rawPayments.forEach((p) => {
      const date = (p.createdAt as any)?.toDate?.() ?? new Date();
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      if (!months[key]) months[key] = { gelir: 0, gider: 0 };
      months[key].gelir += (p.amount as number) ?? 0;
    });
    return Object.entries(months).sort().map(([key, val]) => ({
      month: key.split('-')[1],
      monthFull: key,
      ...val,
    }));
  }, [rawPayments]);

  // ----- Computed: Member Payments -----

  const memberPayments = useMemo(() => {
    const members = rawUsers.filter(u => (u.role as string) === "MEMBER");
    return members.map(m => {
      const payments = rawPayments.filter(p => (p.userId as string) === (m.id as string));
      const toplamBorc = payments.reduce((s, p) => s + ((p.amount as number) ?? 0), 0);
      const odenen = payments.filter(p => (p.status as string) === "PAID").reduce((s, p) => s + ((p.amount as number) ?? 0), 0);
      return {
        id: m.id as string,
        name: (m.displayName as string) || `${(m.firstName as string) ?? ""} ${(m.lastName as string) ?? ""}`.trim(),
        toplamBorc,
        odenen,
        kalan: toplamBorc - odenen,
        tahsilatOrani: toplamBorc > 0 ? Math.round((odenen / toplamBorc) * 100) : 100,
      };
    }).filter(m => m.toplamBorc > 0);
  }, [rawPayments, rawUsers]);

  // ----- Computed: Horse Costs -----

  const horseCosts = useMemo(() => {
    return (rawHorses as any[]).map(h => ({
      id: h.id as string,
      name: (h.name as string) ?? "",
      yem: 0,
      veteriner: 0,
      nalbur: 0,
      bakim: 0,
      toplam: 0,
    }));
  }, [rawHorses]);

  // ----- Computed: Category Data (Pie Chart) -----

  const categoryData = useMemo(() => {
    const cats: Record<string, number> = {};
    rawPayments.forEach((p) => {
      const cat = (p.category as string) ?? "Diğer";
      cats[cat] = (cats[cat] ?? 0) + ((p.amount as number) ?? 0);
    });
    const colors = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];
    return Object.entries(cats).map(([name, value], i) => ({
      name,
      value,
      color: colors[i % colors.length],
    }));
  }, [rawPayments]);

  // ----- Filtered Monthly Data -----

  const filteredMonthly = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    switch (period) {
      case "this_month":
        return monthlyData.filter(d => {
          const m = parseInt(d.month, 10);
          return d.monthFull.startsWith(`${currentYear}`) && m === currentMonth;
        });
      case "last_month": {
        const lm = currentMonth === 1 ? 12 : currentMonth - 1;
        const ly = currentMonth === 1 ? currentYear - 1 : currentYear;
        return monthlyData.filter(d => {
          const m = parseInt(d.month, 10);
          return d.monthFull.startsWith(`${ly}`) && m === lm;
        });
      }
      case "last_3_months": {
        const cutoff = new Date(currentYear, now.getMonth() - 2, 1);
        return monthlyData.filter(d => {
          const [y, mo] = d.monthFull.split('-').map(Number);
          return new Date(y, mo - 1, 1) >= cutoff;
        });
      }
      case "last_6_months": {
        const cutoff = new Date(currentYear, now.getMonth() - 5, 1);
        return monthlyData.filter(d => {
          const [y, mo] = d.monthFull.split('-').map(Number);
          return new Date(y, mo - 1, 1) >= cutoff;
        });
      }
      case "this_year":
        return monthlyData.filter(d => d.monthFull.startsWith(`${currentYear}`));
      case "custom":
      default:
        return monthlyData;
    }
  }, [period, monthlyData]);

  // ----- Summary Card Values -----

  const toplamGelir = summary.totalRevenue;
  const toplamGider = summary.totalExpenses;
  const netKar = summary.netProfit;
  const tahsilatOrani = summary.collectionRate;

  // ----- Pie Chart Total -----

  const categoryTotal = categoryData.reduce((s, c) => s + c.value, 0);

  // ----- Horse Cost Total Row -----

  const horseTotals: HorseCost = useMemo(() => {
    return horseCosts.reduce(
      (acc, h) => ({
        ...acc,
        yem: acc.yem + h.yem,
        veteriner: acc.veteriner + h.veteriner,
        nalbur: acc.nalbur + h.nalbur,
        bakim: acc.bakim + h.bakim,
        toplam: acc.toplam + h.toplam,
      }),
      { id: "total", name: "TOPLAM", yem: 0, veteriner: 0, nalbur: 0, bakim: 0, toplam: 0 }
    );
  }, [horseCosts]);

  const horseCostsWithTotal = useMemo(
    () => [...[...horseCosts].sort((a, b) => b.toplam - a.toplam), horseTotals],
    [horseCosts, horseTotals]
  );

  // ----- Column Definitions -----

  const horseCostColumns: ColumnDef<HorseCost>[] = [
    {
      accessorKey: "name",
      header: "At Adi",
      cell: ({ row }) => (
        <span
          className={cn(
            "font-medium",
            row.original.id === "total" && "font-bold text-foreground"
          )}
        >
          {row.original.name}
        </span>
      ),
    },
    {
      accessorKey: "yem",
      header: "Yem Maliyeti",
      cell: ({ row }) => (
        <span className={cn(row.original.id === "total" && "font-bold")}>
          {formatCurrency(row.original.yem)}
        </span>
      ),
    },
    {
      accessorKey: "veteriner",
      header: "Veteriner",
      cell: ({ row }) => (
        <span className={cn(row.original.id === "total" && "font-bold")}>
          {formatCurrency(row.original.veteriner)}
        </span>
      ),
    },
    {
      accessorKey: "nalbur",
      header: "Nalbur",
      cell: ({ row }) => (
        <span className={cn(row.original.id === "total" && "font-bold")}>
          {formatCurrency(row.original.nalbur)}
        </span>
      ),
    },
    {
      accessorKey: "bakim",
      header: "Bakim",
      cell: ({ row }) => (
        <span className={cn(row.original.id === "total" && "font-bold")}>
          {formatCurrency(row.original.bakim)}
        </span>
      ),
    },
    {
      accessorKey: "toplam",
      header: "Toplam",
      cell: ({ row }) => (
        <span
          className={cn(
            "font-semibold",
            row.original.id === "total" && "font-bold text-foreground"
          )}
        >
          {formatCurrency(row.original.toplam)}
        </span>
      ),
    },
  ];

  const memberPaymentColumns: ColumnDef<MemberPayment>[] = [
    {
      accessorKey: "name",
      header: "Uye",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "toplamBorc",
      header: "Toplam Borc",
      cell: ({ row }) => formatCurrency(row.original.toplamBorc),
    },
    {
      accessorKey: "odenen",
      header: "Odenen",
      cell: ({ row }) => (
        <span className="text-green-700">
          {formatCurrency(row.original.odenen)}
        </span>
      ),
    },
    {
      accessorKey: "kalan",
      header: "Kalan",
      cell: ({ row }) => (
        <span
          className={cn(
            row.original.kalan > 0 ? "text-red-600 font-medium" : "text-muted-foreground"
          )}
        >
          {formatCurrency(row.original.kalan)}
        </span>
      ),
    },
    {
      accessorKey: "tahsilatOrani",
      header: "Tahsilat Orani",
      cell: ({ row }) => {
        const rate = row.original.tahsilatOrani;
        const colorClass =
          rate >= 80
            ? "bg-green-100 text-green-800 border-green-200"
            : rate >= 50
              ? "bg-yellow-100 text-yellow-800 border-yellow-200"
              : "bg-red-100 text-red-800 border-red-200";
        return (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
              colorClass
            )}
          >
            %{rate}
          </span>
        );
      },
    },
  ];

  // ----- CSV Export -----

  function handleExportHorseCosts() {
    const csvData = horseCosts.map((h) => ({
      "At Adi": h.name,
      "Yem Maliyeti": h.yem,
      Veteriner: h.veteriner,
      Nalbur: h.nalbur,
      Bakim: h.bakim,
      Toplam: h.toplam,
    }));
    exportToCSV(csvData, "at-maliyetleri");
    toast({ title: "Rapor indirildi", description: "At maliyet raporu CSV olarak indirildi." });
  }

  function handleExportMemberPayments() {
    const csvData = memberPayments.map((m) => ({
      Uye: m.name,
      "Toplam Borc": m.toplamBorc,
      Odenen: m.odenen,
      Kalan: m.kalan,
      "Tahsilat Orani (%)": m.tahsilatOrani,
    }));
    exportToCSV(csvData, "uye-odeme-durumu");
    toast({ title: "Rapor indirildi", description: "Uye odeme raporu CSV olarak indirildi." });
  }

  function handleExportAll() {
    const csvData = filteredMonthly.map((d) => ({
      Ay: d.monthFull,
      Gelir: d.gelir,
      Gider: d.gider,
      "Net Kar": d.gelir - d.gider,
    }));
    exportToCSV(csvData, "finansal-rapor");
    toast({ title: "Rapor indirildi", description: "Finansal rapor CSV olarak indirildi." });
  }

  // Custom legend renderer for PieChart
  function renderCustomLegend(props: any) {
    const { payload } = props;
    return (
      <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4">
        {payload?.map((entry: any, index: number) => {
          const catData = categoryData.find((c) => c.name === entry.value);
          const pct = catData
            ? Math.round((catData.value / categoryTotal) * 100)
            : 0;
          return (
            <li
              key={`legend-${index}`}
              className="flex items-center gap-1.5 text-xs"
            >
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span>
                {entry.value} ({formatCurrency(catData?.value || 0)} - %{pct})
              </span>
            </li>
          );
        })}
      </ul>
    );
  }

  // ----- Loading State -----

  if (paymentsLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ----- Render -----

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-6 w-6" />
          <h1 className="text-2xl font-bold">Finansal Raporlar</h1>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <Select
            value={period}
            onValueChange={(v) => setPeriod(v as PeriodKey)}
          >
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIOD_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleExportAll}>
            <Download className="mr-1 h-4 w-4" />
            Raporu Indir
          </Button>
        </div>
      </div>

      {/* Custom Date Range (shown only when "custom" is selected) */}
      {period === "custom" && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="flex items-center gap-3"
        >
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
          <span className="text-muted-foreground">-</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="flex h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </motion.div>
      )}

      {/* ================================================================ */}
      {/* Dashboard Summary Cards */}
      {/* ================================================================ */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {/* Toplam Gelir */}
        <motion.div variants={cardVariants}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Toplam Gelir
              </CardTitle>
              <div className="rounded-md bg-green-100 p-2">
                <TrendingUp className="h-4 w-4 text-green-700" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-green-700">
                {formatCurrency(toplamGelir)}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Toplam Gider */}
        <motion.div variants={cardVariants}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Toplam Gider
              </CardTitle>
              <div className="rounded-md bg-red-100 p-2">
                <TrendingDown className="h-4 w-4 text-red-700" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-red-700">
                {formatCurrency(toplamGider)}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Net Kar */}
        <motion.div variants={cardVariants}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Net Kar
              </CardTitle>
              <div className="rounded-md bg-blue-100 p-2">
                <Banknote className="h-4 w-4 text-blue-700" />
              </div>
            </CardHeader>
            <CardContent>
              <p
                className={cn(
                  "text-2xl font-bold",
                  netKar >= 0 ? "text-blue-700" : "text-red-700"
                )}
              >
                {formatCurrency(netKar)}
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Tahsilat Orani */}
        <motion.div variants={cardVariants}>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Tahsilat Orani
              </CardTitle>
              <div className="rounded-md bg-purple-100 p-2">
                <Percent className="h-4 w-4 text-purple-700" />
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-purple-700">
                %{tahsilatOrani}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* ================================================================ */}
      {/* Charts Row */}
      {/* ================================================================ */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Bar Chart - Aylik Gelir / Gider */}
        <motion.div variants={chartVariants} initial="hidden" animate="visible">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Aylik Gelir - Gider</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart
                  data={filteredMonthly}
                  margin={{ top: 10, right: 10, left: 0, bottom: 10 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="opacity-30"
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={55}
                    tickFormatter={(v: number) =>
                      `${(v / 1000).toFixed(0)}k`
                    }
                  />
                  <RechartsTooltip content={<BarChartTooltip />} />
                  <Legend
                    formatter={(value: string) =>
                      value === "gelir" ? "Gelir" : "Gider"
                    }
                  />
                  <Bar dataKey="gelir" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="gider" fill="#ef4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Pie Chart - Kategori Dagilimi */}
        <motion.div variants={chartVariants} initial="hidden" animate="visible">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Kategori Bazli Gelir Dagilimi
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name} %${(percent * 100).toFixed(0)}`
                    }
                    labelLine={false}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<PieChartTooltip />} />
                  <Legend content={renderCustomLegend} />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* ================================================================ */}
      {/* At Bazli Maliyet Tablosu */}
      {/* ================================================================ */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.3 }}
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">
              At Bazli Maliyet Tablosu
            </CardTitle>
            <Button variant="outline" size="sm" onClick={handleExportHorseCosts}>
              <Download className="mr-1 h-4 w-4" />
              CSV Indir
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={horseCostColumns}
              data={horseCostsWithTotal}
              searchKey="name"
              searchPlaceholder="At ara..."
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* ================================================================ */}
      {/* Uye Odeme Durumu Tablosu */}
      {/* ================================================================ */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.4 }}
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Uye Odeme Durumu</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportMemberPayments}
            >
              <Download className="mr-1 h-4 w-4" />
              CSV Indir
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={memberPaymentColumns}
              data={memberPayments}
              searchKey="name"
              searchPlaceholder="Uye ara..."
            />
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
