"use client";

import { useState, useEffect, useMemo } from "react";
import { Lock, Calendar, Clock, MapPin, Users, Repeat } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface SlotReservationArena {
  id: string;
  name: string;
  capacity: number;
}

export interface SlotReservationHorse {
  id: string;
  name: string;
}

interface SlotReservationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    arenaId: string;
    arenaName: string;
    horseId: string;
    horseName: string;
    date: string;
    startTime: string;
    endTime: string;
    companionCount: number;
    repeatWeeks: 1 | 4;
  }) => void;
  arenas: SlotReservationArena[];
  horses: SlotReservationHorse[];
  ownerName: string;
  timeSlots?: string[];
}

// ---------------------------------------------------------------------------
// Default time slots
// ---------------------------------------------------------------------------

function defaultTimeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 7; h <= 20; h++) {
    slots.push(`${String(h).padStart(2, "0")}:00`);
    if (h < 20) slots.push(`${String(h).padStart(2, "0")}:30`);
  }
  return slots;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function SlotReservationDialog({
  open,
  onOpenChange,
  onSubmit,
  arenas,
  horses,
  ownerName,
  timeSlots,
}: SlotReservationDialogProps) {
  const [arenaId, setArenaId] = useState("");
  const [horseId, setHorseId] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [companionCount, setCompanionCount] = useState(0);
  const [repeatWeekly, setRepeatWeekly] = useState(false);

  const slots = useMemo(() => timeSlots ?? defaultTimeSlots(), [timeSlots]);

  // Compute max companion count based on selected arena capacity
  const selectedArena = useMemo(
    () => arenas.find((a) => a.id === arenaId),
    [arenas, arenaId]
  );
  const maxCompanion = selectedArena ? Math.max(0, selectedArena.capacity - 1) : 0;

  // Available end times: only slots after startTime
  const endTimeSlots = useMemo(() => {
    if (!startTime) return [];
    return slots.filter((s) => s > startTime);
  }, [slots, startTime]);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setArenaId("");
      setHorseId("");
      setDate("");
      setStartTime("");
      setEndTime("");
      setCompanionCount(0);
      setRepeatWeekly(false);
    }
  }, [open]);

  // Reset endTime when startTime changes
  useEffect(() => {
    setEndTime("");
  }, [startTime]);

  // Reset companionCount when arena changes
  useEffect(() => {
    setCompanionCount(0);
  }, [arenaId]);

  // Compute today's date string for min date attribute
  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }, []);

  const canSubmit = arenaId && horseId && date && startTime && endTime;

  const handleSubmit = () => {
    if (!canSubmit) return;
    const arena = arenas.find((a) => a.id === arenaId);
    const horse = horses.find((h) => h.id === horseId);
    onSubmit({
      arenaId,
      arenaName: arena?.name ?? "",
      horseId,
      horseName: horse?.name ?? "",
      date,
      startTime,
      endTime,
      companionCount,
      repeatWeeks: repeatWeekly ? 4 : 1,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="h-5 w-5" />
            Saat Kapatma Talebi
          </DialogTitle>
          <DialogDescription>
            Belirli bir saat dilimini kapatmak icin talep olusturun. Talep admin onayina gonderilecektir.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Date */}
          <div className="space-y-2">
            <Label htmlFor="sr-date" className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Tarih
            </Label>
            <Input
              id="sr-date"
              type="date"
              min={todayStr}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          {/* Arena */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              Manej
            </Label>
            <Select value={arenaId} onValueChange={setArenaId}>
              <SelectTrigger>
                <SelectValue placeholder="Manej secin" />
              </SelectTrigger>
              <SelectContent>
                {arenas.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name} (Kapasite: {a.capacity})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Start Time */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Baslangic Saati
            </Label>
            <Select value={startTime} onValueChange={setStartTime}>
              <SelectTrigger>
                <SelectValue placeholder="Baslangic saati secin" />
              </SelectTrigger>
              <SelectContent>
                {slots.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* End Time */}
          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              Bitis Saati
            </Label>
            <Select
              value={endTime}
              onValueChange={setEndTime}
              disabled={!startTime}
            >
              <SelectTrigger>
                <SelectValue placeholder={startTime ? "Bitis saati secin" : "Once baslangic saati secin"} />
              </SelectTrigger>
              <SelectContent>
                {endTimeSlots.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Horse */}
          <div className="space-y-2">
            <Label>At</Label>
            <Select value={horseId} onValueChange={setHorseId}>
              <SelectTrigger>
                <SelectValue placeholder="At secin" />
              </SelectTrigger>
              <SelectContent>
                {horses.map((h) => (
                  <SelectItem key={h.id} value={h.id}>
                    {h.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Companion Count */}
          <div className="space-y-2">
            <Label htmlFor="sr-companion" className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              Yaninizda kac kisi olabilir?
            </Label>
            <Input
              id="sr-companion"
              type="number"
              inputMode="numeric"
              min={0}
              max={maxCompanion}
              value={companionCount}
              onChange={(e) => {
                const val = Math.max(0, Math.min(maxCompanion, parseInt(e.target.value) || 0));
                setCompanionCount(val);
              }}
              disabled={!arenaId}
            />
            <p className="text-xs text-muted-foreground">
              0 = sadece siz (tamamen ozel), N = sizinle birlikte N kisi daha.
              {selectedArena && ` Manej kapasitesi: ${selectedArena.capacity}. Maksimum: ${maxCompanion} kisi.`}
            </p>
          </div>

          {/* Weekly Repeat */}
          <div className="space-y-1">
            <label className="flex items-center gap-2 cursor-pointer text-sm font-medium">
              <input
                type="checkbox"
                checked={repeatWeekly}
                onChange={(e) => setRepeatWeekly(e.target.checked)}
                className="rounded border-gray-300"
              />
              <Repeat className="h-3.5 w-3.5" />
              4 hafta boyunca ayni gun ve saatte tekrarla
            </label>
            <p className="text-xs text-muted-foreground pl-6">
              Secili tarihten baslayarak 4 hafta boyunca her hafta ayni gun ve saat icin talep olusturulur.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Vazgec
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit} className="gap-1.5">
            <Lock className="h-4 w-4" />
            Talep Olustur
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
