"use client";

import { useState, useEffect } from "react";
import { Star, Send, Clock, GraduationCap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { TRAINER_FEEDBACK_CRITERIA_LABELS } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface FeedbackAppointmentInfo {
  id: string;
  trainerName: string;
  date: string;
  time: string;
}

interface TrainerFeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentInfo: FeedbackAppointmentInfo;
  onSubmit: (data: {
    rating: number;
    communication: number;
    punctuality: number;
    teaching: number;
    comment: string;
    isAnonymous: boolean;
  }) => void;
}

// ---------------------------------------------------------------------------
// Star Rating Row Component
// ---------------------------------------------------------------------------

function StarRatingRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  const [hovered, setHovered] = useState(0);

  return (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium min-w-[140px]">{label}</span>
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }, (_, i) => i + 1).map((star) => (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(star)}
            className="p-0.5 focus:outline-none"
          >
            <Star
              className={cn(
                "h-6 w-6 transition-colors cursor-pointer",
                (hovered || value) >= star
                  ? "text-yellow-400 fill-yellow-400"
                  : "text-muted-foreground/30"
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function TrainerFeedbackDialog({
  open,
  onOpenChange,
  appointmentInfo,
  onSubmit,
}: TrainerFeedbackDialogProps) {
  const [rating, setRating] = useState(0);
  const [communication, setCommunication] = useState(0);
  const [punctuality, setPunctuality] = useState(0);
  const [teaching, setTeaching] = useState(0);
  const [comment, setComment] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);

  // Reset form when dialog opens
  useEffect(() => {
    if (open) {
      setRating(0);
      setCommunication(0);
      setPunctuality(0);
      setTeaching(0);
      setComment("");
      setIsAnonymous(false);
    }
  }, [open]);

  const allRated = rating > 0 && communication > 0 && punctuality > 0 && teaching > 0;

  const handleSubmit = () => {
    if (!allRated) return;
    onSubmit({
      rating,
      communication,
      punctuality,
      teaching,
      comment: comment.trim(),
      isAnonymous,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="h-5 w-5" />
            Antrenor Geri Bildirimi
          </DialogTitle>
          <DialogDescription>
            Ders sonrasi antrenorunuzu degerlendirin.
          </DialogDescription>
        </DialogHeader>

        {/* Lesson Info */}
        <div className="flex items-center gap-3 rounded-lg border bg-muted/30 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <GraduationCap className="h-5 w-5 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">{appointmentInfo.trainerName}</p>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-muted-foreground">
                {appointmentInfo.date}
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {appointmentInfo.time}
              </span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Star Ratings */}
        <div className="space-y-4">
          <StarRatingRow
            label={TRAINER_FEEDBACK_CRITERIA_LABELS.rating}
            value={rating}
            onChange={setRating}
          />
          <StarRatingRow
            label={TRAINER_FEEDBACK_CRITERIA_LABELS.communication}
            value={communication}
            onChange={setCommunication}
          />
          <StarRatingRow
            label={TRAINER_FEEDBACK_CRITERIA_LABELS.punctuality}
            value={punctuality}
            onChange={setPunctuality}
          />
          <StarRatingRow
            label={TRAINER_FEEDBACK_CRITERIA_LABELS.teaching}
            value={teaching}
            onChange={setTeaching}
          />
        </div>

        <Separator />

        {/* Comment */}
        <div className="space-y-2">
          <Label htmlFor="feedbackComment">Yorum (Opsiyonel)</Label>
          <Textarea
            id="feedbackComment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Yorumunuz..."
          />
        </div>

        {/* Anonymous toggle */}
        <label className="flex items-center gap-2 cursor-pointer text-sm">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
            className="rounded border-gray-300"
          />
          Anonim olarak gonder
        </label>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Iptal
          </Button>
          <Button
            type="button"
            disabled={!allRated}
            onClick={handleSubmit}
          >
            <Send className="mr-2 h-4 w-4" />
            Gonder
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
