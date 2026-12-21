import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import {
  Scissors,
  Droplets,
  Stethoscope,
  Brush,
  Wind,
  Wrench,
  Search,
  ChevronDown,
  ChevronUp,
  Circle,
  CheckCircle2,
} from "lucide-react-native";
import type { TaskType, TaskStatus } from "@benimkulubum/shared";

// ----- Types -----

export interface ChecklistItem {
  item: string;
  done: boolean;
}

export interface TaskCardData {
  id: string;
  type: TaskType;
  status: TaskStatus;
  horseId: string;
  scheduledAt: Date;
  checklist: ChecklistItem[];
  notes?: string;
}

interface TaskCardProps {
  task: TaskCardData;
  horseName: string;
  typeLabel: string;
  onStart?: (taskId: string) => void;
  onComplete?: (taskId: string) => void;
  onToggleCheckItem?: (taskId: string, itemIndex: number) => void;
}

// ----- Icon Map -----

const TYPE_ICONS: Record<TaskType, React.ElementType> = {
  GROOMING: Brush,
  FEEDING: Droplets,
  TACK_UP: Wrench,
  COOL_DOWN: Wind,
  MEDICATION: Stethoscope,
  CLEANING: Scissors,
  EQUIPMENT_CHECK: Search,
};

const TYPE_COLORS: Record<TaskType, string> = {
  GROOMING: "#8B5CF6",
  FEEDING: "#F59E0B",
  TACK_UP: "#6366F1",
  COOL_DOWN: "#06B6D4",
  MEDICATION: "#EF4444",
  CLEANING: "#10B981",
  EQUIPMENT_CHECK: "#3B82F6",
};

const STATUS_CONFIG: Record<TaskStatus, { label: string; bg: string; text: string }> = {
  PENDING: { label: "Bekliyor", bg: "#FEF9C3", text: "#A16207" },
  IN_PROGRESS: { label: "Devam Ediyor", bg: "#DBEAFE", text: "#1D4ED8" },
  COMPLETED: { label: "Tamamlandi", bg: "#DCFCE7", text: "#15803D" },
  SKIPPED: { label: "Atlandi", bg: "#F3F4F6", text: "#4B5563" },
};

// ----- Component -----

export default function TaskCard({
  task,
  horseName,
  typeLabel,
  onStart,
  onComplete,
  onToggleCheckItem,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);

  const IconComponent = TYPE_ICONS[task.type] || Brush;
  const iconColor = TYPE_COLORS[task.type] || "#6B7280";
  const statusConfig = STATUS_CONFIG[task.status] || STATUS_CONFIG.PENDING;
  const completedCount = task.checklist.filter((c) => c.done).length;
  const totalCount = task.checklist.length;

  const timeStr = task.scheduledAt
    ? `${String(task.scheduledAt.getHours()).padStart(2, "0")}:${String(task.scheduledAt.getMinutes()).padStart(2, "0")}`
    : "";

  return (
    <Pressable
      onPress={() => setExpanded(!expanded)}
      style={styles.card}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View
              style={[styles.iconBox, { backgroundColor: `${iconColor}20` }]}
            >
              <IconComponent size={20} color={iconColor} />
            </View>
            <View style={styles.flex1}>
              <Text style={styles.horseName}>{horseName}</Text>
              <Text style={styles.typeLabel}>{typeLabel}</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            {timeStr ? (
              <Text style={styles.timeText}>{timeStr}</Text>
            ) : null}
            <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
              <Text style={[styles.statusText, { color: statusConfig.text }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>
        </View>

        {/* Progress Bar */}
        {totalCount > 0 && (
          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${(completedCount / totalCount) * 100}%`,
                    backgroundColor: "#1B4F72",
                  },
                ]}
              />
            </View>
            <Text style={styles.progressLabel}>
              {completedCount}/{totalCount} adim tamamlandi
            </Text>
          </View>
        )}

        {/* Expand Indicator */}
        <View style={styles.expandIndicator}>
          {expanded ? (
            <ChevronUp size={18} color="#9CA3AF" />
          ) : (
            <ChevronDown size={18} color="#9CA3AF" />
          )}
        </View>
      </View>

      {/* Expandable Checklist */}
      {expanded && (
        <View style={styles.checklistSection}>
          {task.checklist.map((item, index) => (
            <Pressable
              key={`${task.id}-check-${index}`}
              onPress={() => onToggleCheckItem?.(task.id, index)}
              style={styles.checklistItem}
              hitSlop={{ top: 6, bottom: 6 }}
            >
              {item.done ? (
                <CheckCircle2 size={22} color="#10B981" />
              ) : (
                <Circle size={22} color="#D1D5DB" />
              )}
              <Text
                style={[
                  styles.checklistText,
                  item.done && styles.checklistTextDone,
                ]}
              >
                {item.item}
              </Text>
            </Pressable>
          ))}

          {/* Action Buttons */}
          {task.status === "PENDING" && onStart && (
            <Pressable
              onPress={() => onStart(task.id)}
              style={styles.startButton}
            >
              <Text style={styles.actionButtonText}>Basla</Text>
            </Pressable>
          )}
          {task.status === "IN_PROGRESS" && onComplete && (
            <Pressable
              onPress={() => onComplete(task.id)}
              style={styles.completeButton}
            >
              <Text style={styles.actionButtonText}>Tamamla</Text>
            </Pressable>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    marginBottom: 12,
    marginHorizontal: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    overflow: "hidden",
  },
  header: {
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  flex1: {
    flex: 1,
  },
  horseName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#111827",
  },
  typeLabel: {
    fontSize: 14,
    color: "#6B7280",
  },
  headerRight: {
    alignItems: "flex-end",
  },
  timeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  progressSection: {
    marginTop: 8,
  },
  progressTrack: {
    height: 8,
    backgroundColor: "#F3F4F6",
    borderRadius: 9999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 9999,
  },
  progressLabel: {
    fontSize: 12,
    color: "#9CA3AF",
    marginTop: 4,
  },
  expandIndicator: {
    alignItems: "center",
    marginTop: 4,
  },
  checklistSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderTopWidth: 1,
    borderTopColor: "#F9FAFB",
    paddingTop: 12,
  },
  checklistItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F9FAFB",
  },
  checklistText: {
    marginLeft: 12,
    fontSize: 16,
    color: "#1F2937",
  },
  checklistTextDone: {
    color: "#9CA3AF",
    textDecorationLine: "line-through",
  },
  startButton: {
    marginTop: 16,
    height: 56,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#1B4F72",
  },
  completeButton: {
    marginTop: 16,
    height: 56,
    backgroundColor: "#16A34A",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
