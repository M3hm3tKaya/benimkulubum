"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { FEEDBACK_TYPE_LABELS, FEEDBACK_TYPES } from "@benimkulubum/shared";

interface FeedbackFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    type: string;
    subject: string;
    content: string;
    isAnonymous: boolean;
  }) => void;
}

export function FeedbackFormDialog({
  open,
  onOpenChange,
  onSubmit,
}: FeedbackFormDialogProps) {
  const [type, setType] = useState<string>("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);

  const resetForm = () => {
    setType("");
    setSubject("");
    setContent("");
    setIsAnonymous(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!type || !subject.trim() || !content.trim()) return;
    onSubmit({ type, subject: subject.trim(), content: content.trim(), isAnonymous });
    resetForm();
  };

  const handleOpenChange = (value: boolean) => {
    if (!value) resetForm();
    onOpenChange(value);
  };

  const isValid = type && subject.trim() && content.trim();

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Yeni Geri Bildirim</DialogTitle>
          <DialogDescription>
            Geri bildiriminizi asagidaki formu doldurarak iletebilirsiniz.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type */}
          <div className="space-y-2">
            <Label htmlFor="feedback-type">Tur</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="feedback-type">
                <SelectValue placeholder="Bildirim turu secin" />
              </SelectTrigger>
              <SelectContent>
                {FEEDBACK_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {FEEDBACK_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="feedback-subject">Konu</Label>
            <Input
              id="feedback-subject"
              placeholder="Bildirim konusu"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </div>

          {/* Content */}
          <div className="space-y-2">
            <Label htmlFor="feedback-content">Aciklama</Label>
            <Textarea
              id="feedback-content"
              placeholder="Detayli aciklamanizi yazin..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              required
            />
          </div>

          {/* Anonymous checkbox */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="feedback-anonymous"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
            />
            <Label htmlFor="feedback-anonymous" className="cursor-pointer">
              Anonim olarak gonder
            </Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Iptal
            </Button>
            <Button type="submit" disabled={!isValid}>
              <Send className="mr-2 h-4 w-4" />
              Gonder
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
