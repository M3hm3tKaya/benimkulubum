"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquarePlus,
  Clock,
  ChevronDown,
  ChevronUp,
  Send,
  Loader2,
  User,
} from "lucide-react";
import { useFeedbacks, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { useUserMap } from "@/lib/hooks/use-entity-maps";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import {
  FEEDBACK_TYPE_LABELS,
  FEEDBACK_STATUS_LABELS,
  FEEDBACK_STATUSES,
} from "@benimkulubum/shared";
import type { FeedbackType, FeedbackStatus } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toDate(val: unknown): Date {
  if (!val) return new Date(0);
  if (val instanceof Date) return val;
  if (typeof val === "string" || typeof val === "number") return new Date(val);
  if (typeof val === "object" && val !== null && "seconds" in val) {
    return new Date((val as { seconds: number }).seconds * 1000);
  }
  return new Date(0);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

interface MappedFeedback {
  id: string;
  userId: string;
  type: FeedbackType;
  subject: string;
  content: string;
  status: FeedbackStatus;
  isAnonymous: boolean;
  adminResponse: string;
  respondedBy: string;
  respondedAt: Date | null;
  createdAt: Date;
}

const typeBadgeColors: Record<FeedbackType, string> = {
  suggestion: "bg-blue-100 text-blue-800 border-blue-200",
  complaint: "bg-red-100 text-red-800 border-red-200",
  request: "bg-amber-100 text-amber-800 border-amber-200",
};

const statusBadgeColors: Record<FeedbackStatus, string> = {
  OPEN: "bg-green-100 text-green-800 border-green-200",
  IN_PROGRESS: "bg-yellow-100 text-yellow-800 border-yellow-200",
  RESOLVED: "bg-blue-100 text-blue-800 border-blue-200",
  CLOSED: "bg-gray-100 text-gray-800 border-gray-200",
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

const TAB_FILTERS: { value: string; label: string }[] = [
  { value: "ALL", label: "Tumu" },
  { value: "OPEN", label: "Acik" },
  { value: "IN_PROGRESS", label: "Inceleniyor" },
  { value: "RESOLVED", label: "Cozuldu" },
  { value: "CLOSED", label: "Kapatildi" },
];

export default function AdminFeedbackPage() {
  const { toast } = useToast();
  const { userData } = useAuth();
  const { data: allFeedbacks, loading } = useFeedbacks();
  const { updateItem } = useClubMutation("feedbacks");
  const userMap = useUserMap();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [responseText, setResponseText] = useState("");
  const [editStatus, setEditStatus] = useState<FeedbackStatus | "">("");
  const [saving, setSaving] = useState(false);

  // Map raw Firestore data
  const feedbacks = useMemo<MappedFeedback[]>(() => {
    return allFeedbacks
      .map((f) => ({
        id: f.id as string,
        userId: (f.userId as string) || "",
        type: ((f.type as string) || "suggestion") as FeedbackType,
        subject: (f.subject as string) || "",
        content: (f.content as string) || "",
        status: ((f.status as string) || "OPEN") as FeedbackStatus,
        isAnonymous: (f.isAnonymous as boolean) || false,
        adminResponse: (f.adminResponse as string) || "",
        respondedBy: (f.respondedBy as string) || "",
        respondedAt: f.respondedAt ? toDate(f.respondedAt) : null,
        createdAt: toDate(f.createdAt),
      }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [allFeedbacks]);

  // Filter by status
  const filteredFeedbacks = useMemo(() => {
    if (statusFilter === "ALL") return feedbacks;
    return feedbacks.filter((f) => f.status === statusFilter);
  }, [feedbacks, statusFilter]);

  // Status counts
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: feedbacks.length };
    for (const s of FEEDBACK_STATUSES) {
      counts[s] = feedbacks.filter((f) => f.status === s).length;
    }
    return counts;
  }, [feedbacks]);

  const handleExpand = (feedbackId: string) => {
    if (expandedId === feedbackId) {
      setExpandedId(null);
      setResponseText("");
      setEditStatus("");
    } else {
      const fb = feedbacks.find((f) => f.id === feedbackId);
      setExpandedId(feedbackId);
      setResponseText(fb?.adminResponse || "");
      setEditStatus(fb?.status || "OPEN");
    }
  };

  const handleSave = async (feedbackId: string) => {
    setSaving(true);
    try {
      const updates: Record<string, unknown> = {};
      if (editStatus) {
        updates.status = editStatus;
      }
      if (responseText.trim()) {
        updates.adminResponse = responseText.trim();
        updates.respondedBy = userData?.id ?? "";
        updates.respondedAt = new Date();
      }
      await updateItem(feedbackId, updates);
      toast({
        title: "Kaydedildi",
        description: "Geri bildirim basariyla guncellendi.",
      });
      setExpandedId(null);
      setResponseText("");
      setEditStatus("");
    } catch {
      toast({
        title: "Hata",
        description: "Degisiklikler kaydedilemedi.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <MessageSquarePlus className="h-6 w-6" />
          Geri Bildirim Yonetimi
        </h1>
        <p className="text-muted-foreground mt-1">
          Uye geri bildirimlerini inceleyin ve yanitlayin
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {TAB_FILTERS.map((tab) => (
          <Button
            key={tab.value}
            variant={statusFilter === tab.value ? "default" : "outline"}
            size="sm"
            onClick={() => setStatusFilter(tab.value)}
            className="gap-1"
          >
            {tab.label}
            <Badge
              variant="secondary"
              className="ml-1 h-5 min-w-[20px] px-1.5 text-xs"
            >
              {statusCounts[tab.value] ?? 0}
            </Badge>
          </Button>
        ))}
      </div>

      {/* Feedback List */}
      {filteredFeedbacks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-center"
        >
          <MessageSquarePlus className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold text-muted-foreground">
            Geri bildirim bulunamadi
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {statusFilter !== "ALL"
              ? "Secilen filtreye uygun geri bildirim yok."
              : "Henuz hic geri bildirim gonderilmemis."}
          </p>
        </motion.div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          <AnimatePresence mode="popLayout">
            {filteredFeedbacks.map((feedback) => {
              const isExpanded = expandedId === feedback.id;
              const userName = feedback.isAnonymous
                ? "Anonim"
                : userMap[feedback.userId] || "Bilinmeyen Kullanici";

              return (
                <motion.div
                  key={feedback.id}
                  variants={itemVariants}
                  layout
                >
                  <Card>
                    <CardHeader
                      className="pb-3 cursor-pointer"
                      onClick={() => handleExpand(feedback.id)}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge
                            variant="outline"
                            className={typeBadgeColors[feedback.type]}
                          >
                            {FEEDBACK_TYPE_LABELS[feedback.type]}
                          </Badge>
                          <h3 className="font-semibold text-base">
                            {feedback.subject}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className={statusBadgeColors[feedback.status]}
                          >
                            {FEEDBACK_STATUS_LABELS[feedback.status]}
                          </Badge>
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDate(feedback.createdAt)}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          )}
                        </div>
                      </div>

                      {/* User name + truncated content (collapsed view) */}
                      {!isExpanded && (
                        <div className="mt-2">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                            <User className="h-3 w-3" />
                            {userName}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {feedback.content}
                          </p>
                        </div>
                      )}
                    </CardHeader>

                    {/* Expanded Content */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <CardContent className="space-y-4 pt-0">
                            {/* User Info */}
                            <div className="flex items-center gap-1 text-sm text-muted-foreground">
                              <User className="h-4 w-4" />
                              <span className="font-medium">{userName}</span>
                            </div>

                            {/* Full Content */}
                            <div className="rounded-md bg-muted/50 p-3">
                              <p className="text-sm whitespace-pre-wrap">
                                {feedback.content}
                              </p>
                            </div>

                            {/* Existing Admin Response */}
                            {feedback.adminResponse &&
                              expandedId === feedback.id && (
                                <div className="rounded-md border border-primary/20 bg-primary/5 p-3">
                                  <p className="text-xs font-medium text-primary mb-1">
                                    Onceki Yanit
                                    {feedback.respondedAt &&
                                      ` - ${formatDate(feedback.respondedAt)}`}
                                  </p>
                                  <p className="text-sm">
                                    {feedback.adminResponse}
                                  </p>
                                </div>
                              )}

                            {/* Response Textarea */}
                            <div className="space-y-2">
                              <Label htmlFor={`response-${feedback.id}`}>
                                Yanit
                              </Label>
                              <Textarea
                                id={`response-${feedback.id}`}
                                placeholder="Yanitinizi yazin..."
                                value={responseText}
                                onChange={(e) =>
                                  setResponseText(e.target.value)
                                }
                                rows={3}
                              />
                            </div>

                            {/* Status Change */}
                            <div className="space-y-2">
                              <Label>Durum</Label>
                              <Select
                                value={editStatus || feedback.status}
                                onValueChange={(val) =>
                                  setEditStatus(val as FeedbackStatus)
                                }
                              >
                                <SelectTrigger className="w-[200px]">
                                  <SelectValue placeholder="Durum secin" />
                                </SelectTrigger>
                                <SelectContent>
                                  {FEEDBACK_STATUSES.map((s) => (
                                    <SelectItem key={s} value={s}>
                                      {FEEDBACK_STATUS_LABELS[s]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            {/* Save Button */}
                            <div className="flex justify-end">
                              <motion.div whileTap={{ scale: 0.95 }}>
                                <Button
                                  onClick={() => handleSave(feedback.id)}
                                  disabled={saving}
                                >
                                  {saving ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  ) : (
                                    <Send className="mr-2 h-4 w-4" />
                                  )}
                                  Kaydet
                                </Button>
                              </motion.div>
                            </div>
                          </CardContent>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}
    </motion.div>
  );
}
