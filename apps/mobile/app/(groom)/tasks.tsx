import React, { useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Loader2,
  CheckCircle2,
  ClipboardList,
} from "lucide-react-native";
import { useTasks, useClubMutation } from "@/lib/hooks/use-club-data";
import { useHorseMap } from "@/lib/hooks/use-entity-maps";
import { toDate } from "@/lib/hooks/use-firestore-helpers";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { EmptyState } from "@/components/ui/empty-state";
import TaskCard, { type TaskCardData, type ChecklistItem } from "@/components/task-card";
import type { TaskType, TaskStatus } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Date Helpers
// ---------------------------------------------------------------------------

function formatDate(date: Date): string {
  const days = [
    "Pazar", "Pazartesi", "Sali", "Carsamba", "Persembe", "Cuma", "Cumartesi",
  ];
  const months = [
    "Ocak", "Subat", "Mart", "Nisan", "Mayis", "Haziran",
    "Temmuz", "Agustos", "Eylul", "Ekim", "Kasim", "Aralik",
  ];
  return `${days[date.getDay()]}, ${date.getDate()} ${months[date.getMonth()]}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

const TASK_TYPE_LABELS_ASCII: Record<string, string> = {
  GROOMING: "Timarlik",
  FEEDING: "Yemleme",
  TACK_UP: "Takimlama",
  COOL_DOWN: "Sogutma",
  MEDICATION: "Ilac",
  CLEANING: "Temizlik",
  EQUIPMENT_CHECK: "Ekipman Kontrol",
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function TasksScreen() {
  const { data: rawTasks, loading } = useTasks();
  const horseMap = useHorseMap();
  const { updateItem: updateTask } = useClubMutation("tasks");

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [taskOverrides, setTaskOverrides] = useState<
    Record<string, Partial<TaskCardData>>
  >({});

  const isToday = isSameDay(currentDate, new Date());

  const tasks: TaskCardData[] = useMemo(() => {
    return rawTasks
      .filter((t) => {
        const scheduledAt = toDate(t.scheduledAt) || toDate(t.dueDate);
        if (!scheduledAt) return false;
        return isSameDay(scheduledAt, currentDate);
      })
      .map((t) => {
        const id = t.id as string;
        const override = taskOverrides[id];
        const type = ((t.type as string) || "GROOMING").toUpperCase() as TaskType;
        const status = (override?.status ||
          ((t.status as string) || "PENDING").toUpperCase()) as TaskStatus;
        const scheduledAt = toDate(t.scheduledAt) || toDate(t.dueDate) || new Date();

        let checklist: ChecklistItem[] = [];
        if (override?.checklist) {
          checklist = override.checklist;
        } else if (Array.isArray(t.checklist)) {
          checklist = (t.checklist as { item: string; done: boolean }[]).map(
            (c) => ({
              item: (c.item as string) || "",
              done: (c.done as boolean) || false,
            })
          );
        }

        return { id, type, status, horseId: (t.horseId as string) || "", scheduledAt, checklist, notes: (t.notes as string) || undefined };
      })
      .sort((a, b) => a.scheduledAt.getTime() - b.scheduledAt.getTime());
  }, [rawTasks, currentDate, taskOverrides]);

  const stats = useMemo(() => {
    const pending = tasks.filter((t) => t.status === "PENDING").length;
    const inProgress = tasks.filter((t) => t.status === "IN_PROGRESS").length;
    const completed = tasks.filter((t) => t.status === "COMPLETED").length;
    return { pending, inProgress, completed };
  }, [tasks]);

  const handlePrevDay = useCallback(() => { setCurrentDate((prev) => addDays(prev, -1)); }, []);
  const handleNextDay = useCallback(() => { setCurrentDate((prev) => addDays(prev, 1)); }, []);
  const handleToday = useCallback(() => { setCurrentDate(new Date()); }, []);

  const handleStart = useCallback(
    (taskId: string) => {
      setTaskOverrides((prev) => ({ ...prev, [taskId]: { ...prev[taskId], status: "IN_PROGRESS" as TaskStatus } }));
      try { updateTask(taskId, { status: "IN_PROGRESS" }); } catch (err) { console.error("Gorev baslatilamadi:", err); }
    },
    [updateTask]
  );

  const handleComplete = useCallback(
    (taskId: string) => {
      setTaskOverrides((prev) => ({ ...prev, [taskId]: { ...prev[taskId], status: "COMPLETED" as TaskStatus } }));
      try { updateTask(taskId, { status: "COMPLETED", completedAt: new Date() }); } catch (err) { console.error("Gorev tamamlanamadi:", err); }
    },
    [updateTask]
  );

  const handleToggleCheckItem = useCallback(
    (taskId: string, itemIndex: number) => {
      setTaskOverrides((prev) => {
        const existing = prev[taskId];
        const task = tasks.find((t) => t.id === taskId);
        const currentChecklist = existing?.checklist || task?.checklist || [];
        const updatedChecklist = currentChecklist.map((c, i) => {
          if (i !== itemIndex) return c;
          return { ...c, done: !c.done };
        });
        return { ...prev, [taskId]: { ...existing, checklist: updatedChecklist } };
      });
    },
    [tasks]
  );

  if (loading) return <LoadingScreen />;

  const renderTask = ({ item }: { item: TaskCardData }) => (
    <TaskCard
      task={item}
      horseName={horseMap[item.horseId] || "Bilinmeyen At"}
      typeLabel={TASK_TYPE_LABELS_ASCII[item.type] || item.type}
      onStart={handleStart}
      onComplete={handleComplete}
      onToggleCheckItem={handleToggleCheckItem}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      {/* Date Navigator */}
      <View style={styles.dateNav}>
        <View style={styles.dateNavRow}>
          <TouchableOpacity onPress={handlePrevDay} style={styles.navButton}>
            <ChevronLeft size={22} color="#374151" />
          </TouchableOpacity>

          <TouchableOpacity onPress={handleToday} style={styles.dateCenter}>
            <View style={styles.dateRow}>
              <Calendar size={16} color="#6B7280" />
              <Text style={styles.dateText}>{formatDate(currentDate)}</Text>
            </View>
            {isToday ? (
              <View style={styles.todayBadge}>
                <Text style={styles.todayText}>Bugun</Text>
              </View>
            ) : (
              <Text style={styles.goTodayText}>Bugune don</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={handleNextDay} style={styles.navButton}>
            <ChevronRight size={22} color="#374151" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Summary Bar */}
      <View style={styles.summaryBar}>
        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: "#FEF9C3" }]}>
            <Clock size={18} color="#CA8A04" />
          </View>
          <Text style={[styles.statValue, { color: "#A16207" }]}>{stats.pending}</Text>
          <Text style={styles.statLabel}>Bekleyen</Text>
        </View>
        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: "#DBEAFE" }]}>
            <Loader2 size={18} color="#2563EB" />
          </View>
          <Text style={[styles.statValue, { color: "#1D4ED8" }]}>{stats.inProgress}</Text>
          <Text style={styles.statLabel}>Devam Eden</Text>
        </View>
        <View style={styles.statItem}>
          <View style={[styles.statIcon, { backgroundColor: "#DCFCE7" }]}>
            <CheckCircle2 size={18} color="#16A34A" />
          </View>
          <Text style={[styles.statValue, { color: "#15803D" }]}>{stats.completed}</Text>
          <Text style={styles.statLabel}>Tamamlanan</Text>
        </View>
      </View>

      {/* Progress Bar */}
      {tasks.length > 0 && (
        <View style={styles.progressSection}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Ilerleme</Text>
            <Text style={styles.progressPercent}>
              {tasks.length > 0 ? Math.round((stats.completed / tasks.length) * 100) : 0}%
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${tasks.length > 0 ? (stats.completed / tasks.length) * 100 : 0}%` },
              ]}
            />
          </View>
        </View>
      )}

      {/* Task List */}
      {tasks.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Gorev bulunamadi" subtitle="Bu tarihte henuz gorev bulunmuyor." />
      ) : (
        <FlatList
          data={tasks}
          renderItem={renderTask}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 20 }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F9FAFB" },
  dateNav: { backgroundColor: "#FFFFFF", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  dateNavRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  navButton: { width: 44, height: 44, borderRadius: 9999, backgroundColor: "#F3F4F6", alignItems: "center", justifyContent: "center" },
  dateCenter: { alignItems: "center" },
  dateRow: { flexDirection: "row", alignItems: "center" },
  dateText: { fontWeight: "bold", fontSize: 16, color: "#111827", marginLeft: 8 },
  todayBadge: { marginTop: 4, paddingHorizontal: 12, paddingVertical: 2, borderRadius: 9999, backgroundColor: "#1B4F72" },
  todayText: { color: "#FFFFFF", fontSize: 12, fontWeight: "600" },
  goTodayText: { fontSize: 12, marginTop: 4, color: "#1B4F72" },
  summaryBar: { flexDirection: "row", paddingHorizontal: 16, paddingVertical: 12, backgroundColor: "#FFFFFF", marginBottom: 8 },
  statItem: { flex: 1, alignItems: "center" },
  statIcon: { borderRadius: 8, padding: 8, marginBottom: 4 },
  statValue: { fontSize: 18, fontWeight: "bold" },
  statLabel: { fontSize: 12, color: "#6B7280" },
  progressSection: { paddingHorizontal: 16, marginBottom: 12 },
  progressHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 },
  progressLabel: { fontSize: 12, color: "#6B7280" },
  progressPercent: { fontSize: 12, fontWeight: "600", color: "#374151" },
  progressTrack: { height: 10, backgroundColor: "#E5E7EB", borderRadius: 9999, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 9999, backgroundColor: "#22C55E" },
});
