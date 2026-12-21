"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  Hexagon,
  Users,
  CalendarCheck,
  CreditCard,
  Clock,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import {
  useHorses,
  useClubUsers,
  useAppointments,
  usePayments,
  useArenas,
} from "@/lib/hooks/use-club-data";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// Helper: Firestore Timestamp veya string'den Date elde et
function toDate(val: unknown): Date | null {
  if (!val) return null;
  if (val instanceof Date) return val;
  if (typeof val === "string") return new Date(val);
  // Firestore Timestamp
  if (typeof val === "object" && val !== null && "toDate" in val && typeof (val as { toDate: () => Date }).toDate === "function") {
    return (val as { toDate: () => Date }).toDate();
  }
  if (typeof val === "number") return new Date(val);
  return null;
}

function isSameDay(d1: Date, d2: Date): boolean {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

function timeAgo(d: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Az önce";
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} saat önce`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} gün önce`;
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export default function AdminDashboardPage() {
  const { data: horses, loading: horsesLoading, error: horsesError } = useHorses();
  const { data: users, loading: usersLoading } = useClubUsers();
  const { data: appointments, loading: appointmentsLoading, error: appointmentsError } = useAppointments();
  const { data: payments, loading: paymentsLoading, error: paymentsError } = usePayments();
  const { data: arenas, loading: arenasLoading } = useArenas();

  const loading = horsesLoading || usersLoading || appointmentsLoading || paymentsLoading || arenasLoading;
  const error = horsesError || appointmentsError || paymentsError;

  // Lookup maps: ID -> isim cozumlemesi
  // Hem Firestore doc ID hem de seed ID (user_mehmet vb.) ile eslestir
  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    users.forEach((u) => {
      const name = (u.displayName as string) || `${u.firstName || ""} ${u.lastName || ""}`.trim();
      if (!name) return;
      // Firestore document ID (Firebase Auth UID)
      map.set(u.id as string, name);
      // Seed ID alani varsa onu da ekle (ör. users koleksiyonunda seedId: "user_mehmet")
      if (u.seedId) map.set(u.seedId as string, name);
      // email uzerinden de eslestir
      if (u.email) map.set(u.email as string, name);
    });
    return map;
  }, [users]);

  const horseMap = useMemo(() => {
    const map = new Map<string, string>();
    horses.forEach((h) => {
      if (h.name) map.set(h.id as string, h.name as string);
    });
    return map;
  }, [horses]);

  const arenaMap = useMemo(() => {
    const map = new Map<string, string>();
    arenas.forEach((a) => {
      if (a.name) map.set(a.id as string, a.name as string);
    });
    return map;
  }, [arenas]);

  // Helper: isim cozumle - once denormalize alan, sonra lookup map
  function resolveUser(record: Record<string, unknown>, ...fields: string[]): string {
    // 1. Denormalize isim alanlari
    for (const f of fields) {
      const val = record[f];
      if (val && typeof val === "string" && val.length > 0 && !val.startsWith("user_")) {
        return val;
      }
    }
    // 2. ID uzerinden lookup map
    for (const f of ["riderId", "userId", "memberId"]) {
      const id = record[f] as string;
      if (id && userMap.has(id)) {
        return userMap.get(id)!;
      }
    }
    // 3. Son cares: description alaninda isim ara (ör. "Paket - Cem Öztürk")
    const desc = record.description as string;
    if (desc && desc.includes(" - ")) {
      const parts = desc.split(" - ");
      const possibleName = parts[parts.length - 1].trim();
      if (possibleName && !possibleName.startsWith("user_") && possibleName.length > 2) {
        return possibleName;
      }
    }
    return "Bilinmeyen";
  }

  function resolveHorse(record: Record<string, unknown>): string {
    if (record.horseId && horseMap.has(record.horseId as string)) {
      return horseMap.get(record.horseId as string)!;
    }
    return "Bilinmeyen";
  }

  function resolveArena(record: Record<string, unknown>): string {
    if (record.arenaId && arenaMap.has(record.arenaId as string)) {
      return arenaMap.get(record.arenaId as string)!;
    }
    return "";
  }

  // Computed summary values
  const totalHorses = horses.length;

  const activeMembers = useMemo(
    () => users.filter((u) => u.role === "MEMBER" && u.isActive !== false).length,
    [users]
  );

  const todayAppointments = useMemo(() => {
    const today = new Date();
    return appointments.filter((a) => {
      const apptDate = toDate(a.date) || toDate(a.startTime);
      if (!apptDate || !isSameDay(apptDate, today)) return false;
      const status = (a.status as string || "").toUpperCase();
      return status !== "COMPLETED" && status !== "CANCELLED";
    });
  }, [appointments]);

  const pendingPaymentsTotal = useMemo(() => {
    return payments
      .filter((p) => p.status === "PENDING" || p.status === "OVERDUE")
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  }, [payments]);

  // Build summary cards with computed values
  const summaryCards = [
    {
      title: "Toplam At",
      value: totalHorses,
      icon: Hexagon,
      bgColor: "bg-blue-500/10",
      iconColor: "text-blue-500",
      borderColor: "border-blue-500/20",
    },
    {
      title: "Aktif Üye",
      value: activeMembers,
      icon: Users,
      bgColor: "bg-green-500/10",
      iconColor: "text-green-500",
      borderColor: "border-green-500/20",
    },
    {
      title: "Bugünün Randevuları",
      value: todayAppointments.length,
      icon: CalendarCheck,
      bgColor: "bg-orange-500/10",
      iconColor: "text-orange-500",
      borderColor: "border-orange-500/20",
    },
    {
      title: "Bekleyen Ödemeler",
      value: formatCurrency(pendingPaymentsTotal),
      icon: CreditCard,
      bgColor: "bg-red-500/10",
      iconColor: "text-red-500",
      borderColor: "border-red-500/20",
    },
  ];

  // Build recent activities from payments (most recent paid payments)
  const recentActivities = useMemo(() => {
    const activities: { text: string; time: string; sortDate: Date }[] = [];

    // Recent payments
    payments.forEach((p) => {
      if (p.status === "PAID") {
        const date = toDate(p.paidDate) || toDate(p.createdAt) || toDate(p.dueDate);
        if (date) {
          const memberName = resolveUser(p as Record<string, unknown>, "memberName");
          activities.push({
            text: `${memberName} ödeme yaptı - ${formatCurrency(Number(p.amount) || 0)}`,
            time: timeAgo(date),
            sortDate: date,
          });
        }
      }
    });

    // Recent appointments created
    appointments.forEach((a) => {
      const date = toDate(a.createdAt);
      if (date) {
        const riderName = resolveUser(a as Record<string, unknown>, "riderName", "userName");
        activities.push({
          text: `${riderName} yeni randevu oluşturdu`,
          time: timeAgo(date),
          sortDate: date,
        });
      }
    });

    // Sort by date descending and take top 5
    return activities
      .sort((a, b) => b.sortDate.getTime() - a.sortDate.getTime())
      .slice(0, 5);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payments, appointments, userMap]);

  // Build upcoming appointments from today's data
  const upcomingAppointmentsList = useMemo(() => {
    const now = new Date();
    return todayAppointments
      .map((a) => {
        const apptDate = toDate(a.date) || toDate(a.startTime);
        const rec = a as Record<string, unknown>;
        return {
          rider: resolveUser(rec, "riderName", "userName"),
          horse: resolveHorse(rec),
          time: apptDate ? formatTime(apptDate) : (a.startTime as string) || "--:--",
          arena: resolveArena(rec),
          sortTime: apptDate || now,
        };
      })
      .sort((a, b) => a.sortTime.getTime() - b.sortTime.getTime())
      .slice(0, 5);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayAppointments, userMap, horseMap, arenaMap]);

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={4} className="lg:grid-cols-4 sm:grid-cols-2" />
        <LoadingSkeleton variant="table" count={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="h-16 w-16 text-destructive/50 mb-4" />
          <h3 className="text-lg font-semibold">Veri yüklenirken hata oluştu</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-8"
    >
      {/* Page Title */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <LayoutDashboard className="h-6 w-6" />
          Yönetici Paneli
        </h1>
        <p className="text-muted-foreground mt-1">
          Kulübünüzün genel durumuna göz atın
        </p>
      </div>

      {/* Summary Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4"
      >
        {summaryCards.map((card) => (
          <motion.div
            key={card.title}
            variants={cardVariants}
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <Card className={`border ${card.borderColor} hover:shadow-md transition-shadow`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{card.title}</p>
                    <p className="text-3xl font-bold mt-1">{card.value}</p>
                  </div>
                  <div className={`rounded-lg p-3 ${card.bgColor}`}>
                    <card.icon className={`h-6 w-6 ${card.iconColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Bottom Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activities */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Clock className="h-5 w-5" />
                Son Aktiviteler
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivities.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Henüz aktivite bulunmuyor
                  </p>
                ) : (
                  recentActivities.map((activity, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.05 }}
                      className="flex items-start justify-between gap-4 border-b pb-3 last:border-0 last:pb-0"
                    >
                      <p className="text-sm">{activity.text}</p>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {activity.time}
                      </span>
                    </motion.div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Upcoming Appointments */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CalendarCheck className="h-5 w-5" />
                Yaklaşan Randevular
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingAppointmentsList.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    Bugün için randevu bulunmuyor
                  </p>
                ) : (
                  upcomingAppointmentsList.map((appt, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + index * 0.05 }}
                      className="flex items-center justify-between border-b pb-3 last:border-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary font-semibold text-sm">
                          {appt.time}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{appt.rider}</p>
                          <p className="text-xs text-muted-foreground">
                            {appt.horse}{appt.arena ? ` - ${appt.arena}` : ""}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </motion.div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
