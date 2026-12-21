"use client";

import { toSafeDate } from "@/lib/date-utils";

function safeTimeStr(t: unknown): string {
  if (typeof t === "string") return t;
  if (t && typeof t === "object" && "seconds" in t) {
    const d = new Date((t as any).seconds * 1000);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  return "00:00";
}
import {
  CheckCircle,
  XCircle,
  Pencil,
  Clock,
  MapPin,
  User,
  Hexagon,
  GraduationCap,
  FileText,
  AlertCircle,
  Tag,
  CalendarPlus,
  MessageCircle,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/shared/status-badge";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth-context";
import type { Appointment, AppointmentType } from "@benimkulubum/shared";
import {
  APPOINTMENT_TYPE_LABELS,
  LESSON_CATEGORY_LABELS,
  getAppointmentDisplayLabel,
  formatCurrency,
  generateIcs,
} from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TURKISH_MONTHS = [
  "Ocak",
  "Subat",
  "Mart",
  "Nisan",
  "Mayis",
  "Haziran",
  "Temmuz",
  "Agustos",
  "Eylul",
  "Ekim",
  "Kasim",
  "Aralik",
];

const TYPE_BG: Record<AppointmentType, string> = {
  LESSON: "bg-blue-100 text-blue-800 border-blue-200",
  OWNER_RIDE: "bg-green-100 text-green-800 border-green-200",
  FREE_RIDE: "bg-purple-100 text-purple-800 border-purple-200",
  TRAINING: "bg-orange-100 text-orange-800 border-orange-200",
  COMPETITION_PREP: "bg-red-100 text-red-800 border-red-200",
  TRAIL_RIDE: "bg-teal-100 text-teal-800 border-teal-200",
  GROUP_RIDE: "bg-indigo-100 text-indigo-800 border-indigo-200",
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type AppointmentWithNames = Appointment & {
  arenaName?: string;
  horseName?: string;
  riderName?: string;
  trainerName?: string;
};

interface AppointmentDetailPopoverProps {
  appointment: AppointmentWithNames | null;
  open: boolean;
  onClose: () => void;
  onConfirm?: (apt: AppointmentWithNames) => void;
  onCancel?: (apt: AppointmentWithNames) => void;
  onEdit?: (apt: AppointmentWithNames) => void;
  position?: { x: number; y: number };
  riderPhone?: string;
  whatsappEnabled?: boolean;
  whatsappNumber?: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function AppointmentDetailPopover({
  appointment,
  open,
  onClose,
  onConfirm,
  onCancel,
  onEdit,
  riderPhone,
  whatsappEnabled,
  whatsappNumber,
}: AppointmentDetailPopoverProps) {
  const { userData } = useAuth();

  if (!appointment) return null;

  const role = userData?.role;
  const canSeeTrainerInstruction = role === "ADMIN" || role === "TRAINER";

  const dateObj = toSafeDate(appointment.date);
  const dateStr = `${dateObj.getDate()} ${TURKISH_MONTHS[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

  const typeLabel = getAppointmentDisplayLabel(appointment.type, appointment.subType);

  // Build event start/end from date + "HH:MM" strings
  const buildEventDate = (timeStr: string): Date => {
    const [h, m] = timeStr.split(":").map(Number);
    return new Date(
      dateObj.getFullYear(),
      dateObj.getMonth(),
      dateObj.getDate(),
      h || 0,
      m || 0
    );
  };

  const handleAddToCalendar = () => {
    const start = buildEventDate(safeTimeStr(appointment.startTime));
    const end = buildEventDate(safeTimeStr(appointment.endTime));
    const descriptionParts = [
      appointment.riderName ? `Binici: ${appointment.riderName}` : "",
      appointment.trainerName ? `Antrenor: ${appointment.trainerName}` : "",
      appointment.horseName ? `At: ${appointment.horseName}` : "",
    ].filter(Boolean);
    const ics = generateIcs([
      {
        uid: appointment.id,
        title: `${typeLabel}${appointment.horseName ? ` - ${appointment.horseName}` : ""}`,
        description: descriptionParts.join("\n") || undefined,
        location: appointment.arenaName,
        start,
        end,
      },
    ]);
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "randevu.ics";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleWhatsAppNotify = () => {
    if (!riderPhone) return;
    let digits = riderPhone.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = `90${digits.slice(1)}`;
    const summaryParts = [
      `Randevu Bilgilendirme: ${dateStr}, ${safeTimeStr(appointment.startTime)} - ${safeTimeStr(appointment.endTime)}`,
      `Tur: ${typeLabel}`,
      appointment.horseName ? `At: ${appointment.horseName}` : "",
      appointment.arenaName ? `Manej: ${appointment.arenaName}` : "",
      appointment.trainerName ? `Antrenor: ${appointment.trainerName}` : "",
      whatsappNumber ? `Iletisim: ${whatsappNumber}` : "",
    ].filter(Boolean);
    const text = encodeURIComponent(summaryParts.join("\n"));
    window.open(`https://wa.me/${digits}?text=${text}`, "_blank");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[400px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn("font-medium", TYPE_BG[appointment.type])}
            >
              {getAppointmentDisplayLabel(appointment.type, appointment.subType)}
            </Badge>
            <StatusBadge status={appointment.status} />
          </DialogTitle>
        </DialogHeader>

        {/* Details */}
        <div className="space-y-3 text-sm">
          <DetailRow
            icon={Clock}
            label="Tarih / Saat"
            value={`${dateStr}, ${safeTimeStr(appointment.startTime)} - ${safeTimeStr(appointment.endTime)}`}
          />
          {appointment.arenaName && (
            <DetailRow
              icon={MapPin}
              label="Manej"
              value={appointment.arenaName}
            />
          )}
          <DetailRow
            icon={Hexagon}
            label="At"
            value={appointment.horseName ?? "-"}
          />
          <DetailRow
            icon={User}
            label="Binici"
            value={appointment.riderName ?? "-"}
          />
          {appointment.trainerName && (
            <DetailRow
              icon={GraduationCap}
              label="Antrenor"
              value={appointment.trainerName}
            />
          )}
          {appointment.lessonCategory && (
            <DetailRow
              icon={Tag}
              label="Kategori"
              value={`${LESSON_CATEGORY_LABELS[appointment.lessonCategory]}${
                appointment.price != null
                  ? ` (${formatCurrency(appointment.price)})`
                  : ""
              }`}
            />
          )}
          {appointment.notes && (
            <DetailRow
              icon={FileText}
              label="Notlar"
              value={appointment.notes}
            />
          )}
          {appointment.lessonNumber != null &&
            appointment.totalLessons != null && (
              <div className="text-xs text-muted-foreground">
                Ders {appointment.lessonNumber} / {appointment.totalLessons}
              </div>
            )}
        </div>

        {/* Trainer instruction - only visible to ADMIN / TRAINER */}
        {appointment.trainerInstruction && canSeeTrainerInstruction && (
          <div className="rounded-lg bg-indigo-50 border border-indigo-200 p-3 space-y-1">
            <div className="flex items-center gap-1.5 text-sm font-medium text-indigo-800">
              <GraduationCap className="h-4 w-4" />
              Antrenor Talimati
            </div>
            <p className="text-xs text-indigo-700">
              {appointment.trainerInstruction}
            </p>
            <p className="text-[10px] text-indigo-500">
              Bu talimat ogrenciye gosterilmez
            </p>
          </div>
        )}

        {/* Utility actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="flex-1 gap-1.5"
            onClick={handleAddToCalendar}
          >
            <CalendarPlus className="h-4 w-4" />
            Takvime Ekle
          </Button>
          {whatsappEnabled && riderPhone && (
            <Button
              size="sm"
              variant="outline"
              className="flex-1 gap-1.5 text-green-700 border-green-300 hover:bg-green-50"
              onClick={handleWhatsAppNotify}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp ile Bilgilendir
            </Button>
          )}
        </div>

        {/* Cancel info */}
        {appointment.status === "CANCELLED" && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 text-sm font-medium text-red-800">
              <AlertCircle className="h-4 w-4" />
              {(appointment as any).cancelledBy === "system"
                ? "Sistem tarafindan iptal edildi"
                : (appointment as any).cancelledBy === appointment.riderId
                ? "Uye tarafindan iptal edildi"
                : "Yonetici tarafindan iptal edildi"}
            </div>
            {(appointment as any).cancelReason && (
              <p className="text-xs text-red-700">
                Neden: {(appointment as any).cancelReason}
              </p>
            )}
            {(appointment as any).cancelledAt && (
              <p className="text-xs text-muted-foreground">
                {new Date((appointment as any).cancelledAt).toLocaleString("tr-TR", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            )}
          </div>
        )}

        <Separator />

        {/* Actions */}
        <div className="flex items-center gap-2">
          {appointment.status === "PENDING_OWNER_APPROVAL" && (
            <div className="flex-1 flex items-center gap-1.5 rounded-md bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Sahip onayi bekleniyor
            </div>
          )}
          {appointment.status === "PENDING" && onConfirm && (
            <Button
              size="sm"
              className="flex-1 gap-1.5 bg-green-600 hover:bg-green-700"
              onClick={() => onConfirm(appointment)}
            >
              <CheckCircle className="h-4 w-4" />
              Onayla
            </Button>
          )}
          {appointment.status !== "CANCELLED" &&
            appointment.status !== "COMPLETED" &&
            onCancel && (
              <Button
                size="sm"
                variant="destructive"
                className="flex-1 gap-1.5"
                onClick={() => onCancel(appointment)}
              >
                <XCircle className="h-4 w-4" />
                Iptal Et
              </Button>
            )}
          {onEdit &&
            appointment.status !== "COMPLETED" &&
            appointment.status !== "CANCELLED" && (
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5"
                onClick={() => onEdit(appointment)}
              >
                <Pencil className="h-4 w-4" />
                Duzenle
              </Button>
            )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ---------------------------------------------------------------------------
// Detail row helper
// ---------------------------------------------------------------------------

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
      <div>
        <div className="text-[11px] text-muted-foreground">{label}</div>
        <div className="font-medium">{value}</div>
      </div>
    </div>
  );
}
