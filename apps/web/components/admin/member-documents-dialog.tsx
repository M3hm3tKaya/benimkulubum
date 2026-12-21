"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Plus,
  Trash2,
  ExternalLink,
  AlertTriangle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { useToast } from "@/components/ui/use-toast";
import {
  MEMBER_DOCUMENT_TYPE_LABELS,
  MEMBER_DOCUMENT_TYPES,
} from "@benimkulubum/shared";
import type { MemberDocumentType } from "@benimkulubum/shared";
import { useMemberDocuments, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { toSafeDate } from "@/lib/date-utils";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface MemberDocumentsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: { id: string; displayName: string } | null;
}

interface MappedDocument {
  id: string;
  type: MemberDocumentType;
  title: string;
  issueDate: Date | null;
  expiryDate: Date | null;
  fileURL?: string;
  notes?: string;
  createdAt: Date | null;
}

interface DocumentFormData {
  type: MemberDocumentType;
  title: string;
  issueDate: string;
  expiryDate: string;
  fileURL: string;
  notes: string;
}

const emptyForm: DocumentFormData = {
  type: "health_report",
  title: "",
  issueDate: "",
  expiryDate: "",
  fileURL: "",
  notes: "",
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const DOCUMENT_TYPE_COLORS: Record<MemberDocumentType, string> = {
  health_report: "bg-green-100 text-green-800 border-green-200",
  effort_report: "bg-blue-100 text-blue-800 border-blue-200",
  consent: "bg-purple-100 text-purple-800 border-purple-200",
  license: "bg-amber-100 text-amber-800 border-amber-200",
  other: "bg-gray-100 text-gray-800 border-gray-200",
};

function formatDate(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function isDocumentExpired(doc: MappedDocument): boolean {
  if (!doc.expiryDate) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return doc.expiryDate.getTime() < today.getTime();
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function MemberDocumentsDialog({
  open,
  onOpenChange,
  member,
}: MemberDocumentsDialogProps) {
  const { toast } = useToast();
  const { userData } = useAuth();
  const { data: allDocuments, loading } = useMemberDocuments();
  const { addItem, removeItem } = useClubMutation("memberDocuments");

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<DocumentFormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MappedDocument | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const documents: MappedDocument[] = useMemo(() => {
    if (!member) return [];
    return allDocuments
      .filter((d) => d.userId === member.id)
      .map((d) => ({
        id: d.id as string,
        type: ((d.type as string) || "other") as MemberDocumentType,
        title: (d.title as string) || "",
        issueDate: d.issueDate ? toSafeDate(d.issueDate) : null,
        expiryDate: d.expiryDate ? toSafeDate(d.expiryDate) : null,
        fileURL: (d.fileURL as string) || undefined,
        notes: (d.notes as string) || undefined,
        createdAt: d.createdAt ? toSafeDate(d.createdAt) : null,
      }))
      .sort((a, b) => {
        const ta = a.issueDate?.getTime() ?? a.createdAt?.getTime() ?? 0;
        const tb = b.issueDate?.getTime() ?? b.createdAt?.getTime() ?? 0;
        return tb - ta;
      });
  }, [allDocuments, member]);

  const hasConsent = documents.some((d) => d.type === "consent");

  const resetForm = () => {
    setFormData(emptyForm);
    setShowForm(false);
  };

  const handleDialogChange = (nextOpen: boolean) => {
    if (!nextOpen) resetForm();
    onOpenChange(nextOpen);
  };

  const handleSave = async () => {
    if (!member) return;
    if (!formData.title.trim()) {
      toast({
        title: "Hata",
        description: "Belge basligi zorunludur.",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    try {
      await addItem({
        userId: member.id,
        userName: member.displayName,
        type: formData.type,
        title: formData.title.trim(),
        ...(formData.issueDate
          ? { issueDate: new Date(`${formData.issueDate}T00:00:00`) }
          : {}),
        ...(formData.expiryDate
          ? { expiryDate: new Date(`${formData.expiryDate}T00:00:00`) }
          : {}),
        ...(formData.fileURL.trim() ? { fileURL: formData.fileURL.trim() } : {}),
        ...(formData.notes.trim() ? { notes: formData.notes.trim() } : {}),
        uploadedBy: userData?.id ?? "",
      });
      toast({
        title: "Belge eklendi",
        description: `${member.displayName} icin belge basariyla kaydedildi.`,
      });
      resetForm();
    } catch (error) {
      console.error("Belge kaydetme hatasi:", error);
      toast({
        title: "Hata",
        description: "Belge kaydedilirken bir hata olustu.",
        variant: "destructive",
      });
    }
    setSaving(false);
  };

  const handleDeleteClick = (doc: MappedDocument) => {
    setDeleteTarget(doc);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await removeItem(deleteTarget.id);
      toast({
        title: "Belge silindi",
        description: "Belge basariyla silindi.",
      });
    } catch (error) {
      console.error("Belge silme hatasi:", error);
      toast({
        title: "Hata",
        description: "Silme islemi sirasinda bir hata olustu.",
        variant: "destructive",
      });
    }
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  if (!member) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogChange}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Belgeler - {member.displayName}
            </DialogTitle>
            <DialogDescription>
              Uyeye ait saglik raporu, efor raporu, muvafakatname ve diger
              belgeleri yonetin.
            </DialogDescription>
          </DialogHeader>

          {/* Consent warning */}
          {!loading && !hasConsent && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Bu uye icin muvafakatname yuklenmemis.</span>
            </motion.div>
          )}

          {/* Toolbar */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              {documents.length > 0
                ? `${documents.length} belge kayitli`
                : "Kayitli belge yok"}
            </p>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                size="sm"
                variant={showForm ? "outline" : "default"}
                onClick={() => setShowForm((prev) => !prev)}
              >
                <Plus className="mr-2 h-4 w-4" />
                {showForm ? "Formu Kapat" : "Yeni Belge"}
              </Button>
            </motion.div>
          </div>

          {/* New document form */}
          <AnimatePresence>
            {showForm && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-3 rounded-md border p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Belge Tipi</Label>
                      <Select
                        value={formData.type}
                        onValueChange={(value) =>
                          setFormData((prev) => ({
                            ...prev,
                            type: value as MemberDocumentType,
                          }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Tip seciniz" />
                        </SelectTrigger>
                        <SelectContent>
                          {MEMBER_DOCUMENT_TYPES.map((type) => (
                            <SelectItem key={type} value={type}>
                              {MEMBER_DOCUMENT_TYPE_LABELS[type]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Baslik</Label>
                      <Input
                        placeholder="orn. 2026 Saglik Raporu"
                        value={formData.title}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            title: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Verilis Tarihi</Label>
                      <Input
                        type="date"
                        value={formData.issueDate}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            issueDate: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Gecerlilik Tarihi</Label>
                      <Input
                        type="date"
                        value={formData.expiryDate}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            expiryDate: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Dosya URL (opsiyonel)</Label>
                    <Input
                      placeholder="https://..."
                      value={formData.fileURL}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          fileURL: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Not</Label>
                    <Textarea
                      rows={2}
                      placeholder="Belge ile ilgili notlar..."
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          notes: e.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={resetForm}
                      disabled={saving}
                    >
                      Iptal
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Kaydet
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Document list */}
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : documents.length === 0 ? (
            !showForm && (
              <EmptyState
                icon={FileText}
                title="Henuz Belge Yok"
                description="Bu uye icin henuz belge eklenmemis. Yeni belge ekleyerek baslayabilirsiniz."
                action={{
                  label: "Yeni Belge Ekle",
                  onClick: () => setShowForm(true),
                }}
                className="py-8"
              />
            )
          ) : (
            <div className="space-y-2">
              <AnimatePresence initial={false}>
                {documents.map((doc, index) => {
                  const expired = isDocumentExpired(doc);
                  return (
                    <motion.div
                      key={doc.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2, delay: index * 0.03 }}
                      className="flex items-start justify-between gap-3 rounded-md border p-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
                              DOCUMENT_TYPE_COLORS[doc.type]
                            )}
                          >
                            {MEMBER_DOCUMENT_TYPE_LABELS[doc.type]}
                          </span>
                          <span className="font-medium text-sm truncate">
                            {doc.title}
                          </span>
                          {expired && (
                            <span className="inline-flex items-center rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800">
                              Suresi Dolmus
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                          {doc.issueDate && (
                            <span>Verilis: {formatDate(doc.issueDate)}</span>
                          )}
                          {doc.expiryDate && (
                            <span
                              className={cn(expired && "text-red-600 font-medium")}
                            >
                              Gecerlilik: {formatDate(doc.expiryDate)}
                            </span>
                          )}
                        </div>
                        {doc.notes && (
                          <p className="text-xs text-muted-foreground">
                            {doc.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {doc.fileURL && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 px-2 text-xs"
                            asChild
                          >
                            <a
                              href={doc.fileURL}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <ExternalLink className="mr-1 h-3.5 w-3.5" />
                              Goruntule
                            </a>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteClick(doc)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Belgeyi Sil"
        description={`"${deleteTarget?.title ?? ""}" belgesini silmek istediginizden emin misiniz? Bu islem geri alinamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="Iptal"
        variant="destructive"
      />
    </>
  );
}
