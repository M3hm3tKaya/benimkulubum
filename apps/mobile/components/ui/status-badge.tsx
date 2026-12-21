import React from "react";
import { View, Text, StyleSheet } from "react-native";
import type { AppointmentStatus, TaskStatus } from "@benimkulubum/shared";
import {
  APPOINTMENT_STATUS_LABELS,
  TASK_STATUS_LABELS,
} from "@benimkulubum/shared";

// Color mapping for appointment statuses
const APPOINTMENT_STATUS_COLORS: Record<
  AppointmentStatus,
  { bg: string; text: string }
> = {
  PENDING_OWNER_APPROVAL: { bg: "#FFEDD5", text: "#9A3412" },
  PENDING: { bg: "#FEF9C3", text: "#854D0E" },
  CONFIRMED: { bg: "#DCFCE7", text: "#166534" },
  CANCELLED: { bg: "#FEE2E2", text: "#991B1B" },
  COMPLETED: { bg: "#DBEAFE", text: "#1E40AF" },
  NO_SHOW: { bg: "#F3F4F6", text: "#1F2937" },
};

// Color mapping for task statuses
const TASK_STATUS_COLORS: Record<TaskStatus, { bg: string; text: string }> = {
  PENDING: { bg: "#FEF9C3", text: "#854D0E" },
  IN_PROGRESS: { bg: "#DBEAFE", text: "#1E40AF" },
  COMPLETED: { bg: "#DCFCE7", text: "#166534" },
  SKIPPED: { bg: "#F3F4F6", text: "#1F2937" },
};

interface StatusBadgeProps {
  status: string;
  type?: "appointment" | "task";
}

export function StatusBadge({ status, type = "appointment" }: StatusBadgeProps) {
  let label: string;
  let colors: { bg: string; text: string };

  if (type === "task") {
    label =
      TASK_STATUS_LABELS[status as TaskStatus] || status;
    colors =
      TASK_STATUS_COLORS[status as TaskStatus] || {
        bg: "#F3F4F6",
        text: "#1F2937",
      };
  } else {
    label =
      APPOINTMENT_STATUS_LABELS[status as AppointmentStatus] || status;
    colors =
      APPOINTMENT_STATUS_COLORS[status as AppointmentStatus] || {
        bg: "#F3F4F6",
        text: "#1F2937",
      };
  }

  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
  },
});
