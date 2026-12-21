"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare,
  Plus,
  Clock,
  MessageCircle,
} from "lucide-react";
import { useFeedbacks, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useToast } from "@/components/ui/use-toast";
import { FeedbackFormDialog } from "@/components/feedback/feedback-form-dialog";
import {
  FEEDBACK_TYPE_LABELS,
  FEEDBACK_STATUS_LABELS,
} from "@benimkulubum/shared";
import type { FeedbackType, FeedbackStatus } from "@benimkulubum/shared";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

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

export default function MemberFeedbackPage() {
  const { toast } = useToast();
  const { user, userData } = useAuth();
  const { data: allFeedbacks, loading } = useFeedbacks();
  const { addItem } = useClubMutation("feedbacks");

  const [dialogOpen, setDialogOpen] = useState(false);

  // Filter feedbacks for the current user, sorted by createdAt desc
  const myFeedbacks = useMemo(() => {
    if (!user) return [];
    return allFeedbacks
      .filter((f) => (f.userId as string) === user.uid)
      .map((f) => ({
        id: f.id as string,
        type: (f.type as FeedbackType) || "suggestion",
        subject: (f.subject as string) || "",
        content: (f.content as string) || "",
        status: (f.status as FeedbackStatus) || "OPEN",
        isAnonymous: (f.isAnonymous as boolean) || false,
        adminResponse: (f.adminResponse as string) || "",
        respondedAt: f.respondedAt ? toDate(f.respondedAt) : null,
        createdAt: toDate(f.createdAt),
      }))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [allFeedbacks, user]);

  const handleSubmit = async (data: {
    type: string;
    subject: string;
    content: string;
    isAnonymous: boolean;
  }) => {
    try {
      await addItem({
        userId: user?.uid ?? "",
        type: data.type,
        subject: data.subject,
        content: data.content,
        isAnonymous: data.isAnonymous,
        status: "OPEN",
        priority: "NORMAL",
        clubId: userData?.clubId ?? "",
      });
      toast({
        title: "Bildirim gonderildi",
        description: "Geri bildiriminiz basariyla iletildi.",
      });
      setDialogOpen(false);
    } catch {
      toast({
        title: "Hata",
        description: "Bildirim gonderilemedi.",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LoadingSkeleton variant="card" count={3} />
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <MessageSquare className="h-6 w-6" />
            Geri Bildirim
          </h1>
          <p className="text-muted-foreground mt-1">
            Oneri, sikayet ve taleplerinizi bize iletin
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Bildirim
          </Button>
        </motion.div>
      </div>

      {/* Feedback List */}
      {myFeedbacks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-center"
        >
          <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold text-muted-foreground">
            Henuz geri bildirim gondermediniz
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Yeni bir bildirim gondermek icin yukardaki butonu kullanin.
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
            {myFeedbacks.map((feedback) => (
              <motion.div
                key={feedback.id}
                variants={itemVariants}
                layout
              >
                <Card>
                  <CardHeader className="pb-3">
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
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {feedback.content}
                    </p>

                    {/* Admin Response */}
                    {feedback.adminResponse && (
                      <div className="rounded-md border border-primary/20 bg-primary/5 p-3 mt-3">
                        <div className="flex items-center gap-2 mb-1">
                          <MessageCircle className="h-4 w-4 text-primary" />
                          <span className="text-sm font-medium text-primary">
                            Yonetici Yaniti
                          </span>
                          {feedback.respondedAt && (
                            <span className="text-xs text-muted-foreground">
                              - {formatDate(feedback.respondedAt)}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-foreground">
                          {feedback.adminResponse}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Feedback Form Dialog */}
      <FeedbackFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
      />
    </motion.div>
  );
}
