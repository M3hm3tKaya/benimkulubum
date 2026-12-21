"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  FileCheck,
  FileX,
  AlertTriangle,
  ExternalLink,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { cn } from "@/lib/utils";
import { MEMBER_DOCUMENT_TYPE_LABELS } from "@benimkulubum/shared";
import type { MemberDocumentType } from "@benimkulubum/shared";
import { useAuth } from "@/lib/auth-context";
import { useMemberDocuments } from "@/lib/hooks/use-club-data";
import { toSafeDate } from "@/lib/date-utils";

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const TYPE_BADGE_COLORS: Record<MemberDocumentType, string> = {
  health_report: "bg-green-100 text-green-800 border-green-200",
  effort_report: "bg-blue-100 text-blue-800 border-blue-200",
  consent: "bg-purple-100 text-purple-800 border-purple-200",
  license: "bg-amber-100 text-amber-800 border-amber-200",
  other: "bg-gray-100 text-gray-800 border-gray-200",
};

interface MappedDocument {
  id: string;
  type: MemberDocumentType;
  title: string;
  description?: string;
  issueDate: Date | null;
  expiryDate: Date | null;
  fileURL?: string;
}

function formatDateTR(date: Date | null): string {
  if (!date) return "-";
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getDaysUntil(date: Date): number {
  const target = new Date(date);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

function isExpired(doc: MappedDocument): boolean {
  return doc.expiryDate !== null && getDaysUntil(doc.expiryDate) < 0;
}

function isExpiring(doc: MappedDocument): boolean {
  if (!doc.expiryDate) return false;
  const days = getDaysUntil(doc.expiryDate);
  return days >= 0 && days <= 30;
}

// ---------------------------------------------------------------------------
// Page Component
// ---------------------------------------------------------------------------

export default function MemberDocumentsPage() {
  const { user, userData } = useAuth();
  const { data: allDocuments, loading } = useMemberDocuments();

  const myDocuments: MappedDocument[] = useMemo(() => {
    if (!user?.uid && !userData?.id) return [];
    return allDocuments
      .filter(
        (d) => d.userId === userData?.id || d.userId === user?.uid
      )
      .map((d) => ({
        id: d.id as string,
        type: ((d.type as string) || "other") as MemberDocumentType,
        title: (d.title as string) || "",
        description: (d.description as string) || undefined,
        issueDate: d.issueDate ? toSafeDate(d.issueDate) : null,
        expiryDate: d.expiryDate ? toSafeDate(d.expiryDate) : null,
        fileURL: (d.fileURL as string) || undefined,
      }))
      .sort((a, b) => {
        const da = a.issueDate?.getTime() ?? 0;
        const db = b.issueDate?.getTime() ?? 0;
        return db - da;
      });
  }, [allDocuments, user?.uid, userData?.id]);

  const expiredCount = myDocuments.filter(isExpired).length;
  const hasConsent = myDocuments.some((d) => d.type === "consent");

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="card" count={1} />
        <LoadingSkeleton variant="table" count={3} />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Title */}
      <motion.h1
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        className="text-2xl font-bold flex items-center gap-2"
      >
        <FileText className="h-6 w-6" />
        Belgelerim
      </motion.h1>

      {/* Info Cards */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="grid grid-cols-1 sm:grid-cols-3 gap-4"
      >
        <motion.div variants={cardVariants}>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Toplam Belge</p>
                  <p className="text-xl font-bold">{myDocuments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-lg",
                    expiredCount > 0
                      ? "bg-red-100 text-red-700"
                      : "bg-green-100 text-green-700"
                  )}
                >
                  <FileX className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Suresi Dolan</p>
                  <p className="text-xl font-bold">{expiredCount}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={cardVariants}>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-lg",
                    hasConsent
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  )}
                >
                  {hasConsent ? (
                    <ShieldCheck className="h-5 w-5" />
                  ) : (
                    <AlertTriangle className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Muvafakatname</p>
                  <p className="text-xl font-bold">
                    {hasConsent ? "Mevcut" : "Eksik"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>

      {/* Missing consent warning */}
      {!hasConsent && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3"
        >
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
          <p className="text-sm font-medium text-amber-800">
            Muvafakatname belgeniz eksik, lutfen kulup yonetimine iletiniz.
          </p>
        </motion.div>
      )}

      {/* Document List */}
      {myDocuments.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Henuz belge yuklenmemis"
          description="Belgelerinizi kulup yonetimi yukler."
        />
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {myDocuments.map((doc) => {
            const expired = isExpired(doc);
            const expiring = !expired && isExpiring(doc);

            return (
              <motion.div key={doc.id} variants={cardVariants}>
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={cn(
                            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                            TYPE_BADGE_COLORS[doc.type]
                          )}
                        >
                          <FileCheck className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-sm truncate">
                              {doc.title || MEMBER_DOCUMENT_TYPE_LABELS[doc.type]}
                            </h4>
                            <Badge
                              variant="outline"
                              className={cn("text-xs", TYPE_BADGE_COLORS[doc.type])}
                            >
                              {MEMBER_DOCUMENT_TYPE_LABELS[doc.type]}
                            </Badge>
                            {expired && (
                              <Badge
                                variant="outline"
                                className="text-xs bg-red-100 text-red-800 border-red-200"
                              >
                                Suresi Dolmus
                              </Badge>
                            )}
                            {expiring && (
                              <Badge
                                variant="outline"
                                className="text-xs bg-amber-100 text-amber-800 border-amber-200"
                              >
                                Suresi Yaklasiyor
                              </Badge>
                            )}
                          </div>
                          {doc.description && (
                            <p className="text-xs text-muted-foreground">
                              {doc.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 flex-wrap text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" />
                              Verilis: {formatDateTR(doc.issueDate)}
                            </span>
                            <span className="flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" />
                              Gecerlilik: {formatDateTR(doc.expiryDate)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {doc.fileURL && (
                        <motion.div whileTap={{ scale: 0.95 }} className="shrink-0">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(doc.fileURL, "_blank")}
                          >
                            <ExternalLink className="mr-1 h-3.5 w-3.5" />
                            Goruntule
                          </Button>
                        </motion.div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </motion.div>
  );
}
