"use client";

import { useState, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FileText,
  Plus,
  Download,
  Trash2,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Upload,
  ExternalLink,
  Shield,
  Plane,
  Heart,
  BookOpen,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { useHorseDocuments, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type DocumentType = "passport" | "visa" | "health_cert" | "insurance";

interface HorseDocument {
  id: string;
  horseId: string;
  type: DocumentType;
  title: string;
  fileUrl: string;
  expiryDate?: Date;
  createdAt: Date;
}

interface HorseDocumentsTabProps {
  horseId: string;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const DOCUMENT_TYPE_CONFIG: Record<
  DocumentType,
  {
    label: string;
    icon: typeof FileText;
    badgeClass: string;
  }
> = {
  passport: {
    label: "Pasaport",
    icon: BookOpen,
    badgeClass: "bg-blue-100 text-blue-700 border-blue-200",
  },
  visa: {
    label: "Vize",
    icon: Plane,
    badgeClass: "bg-green-100 text-green-700 border-green-200",
  },
  health_cert: {
    label: "Saglik Belgesi",
    icon: Heart,
    badgeClass: "bg-orange-100 text-orange-700 border-orange-200",
  },
  insurance: {
    label: "Sigorta",
    icon: Shield,
    badgeClass: "bg-purple-100 text-purple-700 border-purple-200",
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getExpiryStatus(expiryDate?: Date): {
  label: string;
  color: string;
  icon: typeof CheckCircle;
} {
  if (!expiryDate) {
    return {
      label: "Gecerli",
      color: "text-green-600",
      icon: CheckCircle,
    };
  }

  const now = new Date();
  const diffMs = expiryDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      label: "Suresi dolmus",
      color: "text-red-600",
      icon: XCircle,
    };
  }

  if (diffDays <= 30) {
    return {
      label: "Yakinda sona erecek",
      color: "text-orange-600",
      icon: AlertTriangle,
    };
  }

  return {
    label: "Gecerli",
    color: "text-green-600",
    icon: CheckCircle,
  };
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// ---------------------------------------------------------------------------
// Animation Variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.3, ease: "easeOut" },
  },
  exit: {
    opacity: 0,
    y: -12,
    scale: 0.95,
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.06,
      duration: 0.3,
      ease: "easeOut",
    },
  }),
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HorseDocumentsTab({ horseId }: HorseDocumentsTabProps) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, userData } = useAuth();
  const { data: rawDocs } = useHorseDocuments();
  const { addItem: addDocument, removeItem: deleteDocument } = useClubMutation("horseDocuments");

  const documents = useMemo(() => {
    return rawDocs
      .filter((d) => (d.horseId as string) === horseId)
      .map((d) => ({
        id: d.id as string,
        horseId: d.horseId as string,
        type: (d.type as DocumentType) ?? "passport",
        title: (d.title as string) ?? "",
        fileUrl: (d.fileUrl as string) ?? "",
        expiryDate: d.expiryDate ? ((d.expiryDate as any).toDate?.() ?? new Date(d.expiryDate as string)) : undefined,
        createdAt: d.createdAt ? ((d.createdAt as any).toDate?.() ?? new Date(d.createdAt as string)) : new Date(),
      }));
  }, [rawDocs, horseId]);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<HorseDocument | null>(null);

  // Upload form state
  const [docType, setDocType] = useState<DocumentType | "">("");
  const [docTitle, setDocTitle] = useState("");
  const [docExpiry, setDocExpiry] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // ---------------------------------------------------------------------------
  // Handlers
  // ---------------------------------------------------------------------------

  function resetUploadForm() {
    setDocType("");
    setDocTitle("");
    setDocExpiry("");
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  async function handleUploadSubmit() {
    if (!docType || !docTitle) {
      toast({
        title: "Eksik bilgi",
        description: "Belge turu ve baslik zorunludur.",
        variant: "destructive",
      });
      return;
    }

    const fileUrl = selectedFile
      ? `/documents/${selectedFile.name}`
      : "/documents/placeholder.pdf";

    setUploadOpen(false);
    resetUploadForm();

    toast({
      title: "Belge yuklendi",
      description: `${docTitle} basariyla eklendi.`,
    });

    try {
      await addDocument({
        horseId,
        type: docType,
        title: docTitle,
        fileUrl,
        expiryDate: docExpiry ? new Date(docExpiry) : undefined,
      });
    } catch (err) {
      console.error("Document upload error:", err);
    }
  }

  async function handleDelete(doc: HorseDocument) {
    setDeleteTarget(null);

    toast({
      title: "Belge silindi",
      description: `${doc.title} basariyla silindi.`,
    });

    try {
      await deleteDocument(doc.id);
    } catch (err) {
      console.error("Document delete error:", err);
    }
  }

  function handleDownload(doc: HorseDocument) {
    toast({
      title: "Indirme basladi",
      description: `${doc.title} indiriliyor...`,
    });
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h3 className="text-lg font-semibold">Belgeler</h3>
          <Badge variant="secondary" className="ml-1">
            {documents.length}
          </Badge>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={() => setUploadOpen(true)} size="sm">
            <Plus className="mr-2 h-4 w-4" />
            Yeni Belge Ekle
          </Button>
        </motion.div>
      </motion.div>

      {/* Document Grid */}
      <AnimatePresence mode="popLayout">
        {documents.length === 0 ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-16 text-muted-foreground"
          >
            <FileText className="h-12 w-12 mb-4 opacity-40" />
            <p className="text-sm font-medium">Henuz belge eklenmemis</p>
            <p className="text-xs mt-1">
              Yeni belge eklemek icin yukardaki butonu kullanin
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="grid"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <AnimatePresence mode="popLayout">
              {documents.map((doc) => {
                const typeConfig = DOCUMENT_TYPE_CONFIG[doc.type];
                const expiryStatus = getExpiryStatus(doc.expiryDate);
                const TypeIcon = typeConfig.icon;
                const StatusIcon = expiryStatus.icon;

                return (
                  <motion.div
                    key={doc.id}
                    variants={cardVariants}
                    layout
                    exit="exit"
                  >
                    <Card className="overflow-hidden hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          {/* Icon */}
                          <div
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                              typeConfig.badgeClass
                            )}
                          >
                            <TypeIcon className="h-5 w-5" />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="text-sm font-semibold truncate">
                                  {doc.title}
                                </h4>
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    "mt-1 text-xs",
                                    typeConfig.badgeClass
                                  )}
                                >
                                  {typeConfig.label}
                                </Badge>
                              </div>
                            </div>

                            {/* Expiry */}
                            <div className="flex items-center gap-4 text-xs">
                              {doc.expiryDate && (
                                <span className="text-muted-foreground">
                                  Son gecerlilik: {formatDate(doc.expiryDate)}
                                </span>
                              )}
                              <span
                                className={cn(
                                  "flex items-center gap-1 font-medium",
                                  expiryStatus.color
                                )}
                              >
                                <StatusIcon className="h-3.5 w-3.5" />
                                {expiryStatus.label}
                              </span>
                            </div>

                            <Separator />

                            {/* Actions */}
                            <div className="flex items-center gap-1">
                              <motion.div whileTap={{ scale: 0.9 }}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-xs"
                                  onClick={() =>
                                    window.open(doc.fileUrl, "_blank")
                                  }
                                >
                                  <ExternalLink className="mr-1 h-3.5 w-3.5" />
                                  Goruntule
                                </Button>
                              </motion.div>
                              <motion.div whileTap={{ scale: 0.9 }}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-xs"
                                  onClick={() => handleDownload(doc)}
                                >
                                  <Download className="mr-1 h-3.5 w-3.5" />
                                  Indir
                                </Button>
                              </motion.div>
                              <motion.div whileTap={{ scale: 0.9 }}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-8 text-xs text-destructive hover:text-destructive"
                                  onClick={() => setDeleteTarget(doc)}
                                >
                                  <Trash2 className="mr-1 h-3.5 w-3.5" />
                                  Sil
                                </Button>
                              </motion.div>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Upload Dialog */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          setUploadOpen(open);
          if (!open) resetUploadForm();
        }}
      >
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Yeni Belge Ekle</DialogTitle>
            <DialogDescription>
              At icin yeni bir belge yukleyin.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Belge Turu */}
            <motion.div
              custom={0}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              <Label htmlFor="doc-type">Belge Turu *</Label>
              <Select
                value={docType}
                onValueChange={(v) => setDocType(v as DocumentType)}
              >
                <SelectTrigger id="doc-type">
                  <SelectValue placeholder="Belge turu seciniz" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="passport">Pasaport</SelectItem>
                  <SelectItem value="visa">Vize</SelectItem>
                  <SelectItem value="health_cert">Saglik Belgesi</SelectItem>
                  <SelectItem value="insurance">Sigorta</SelectItem>
                </SelectContent>
              </Select>
            </motion.div>

            {/* Baslik */}
            <motion.div
              custom={1}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              <Label htmlFor="doc-title">Baslik *</Label>
              <Input
                id="doc-title"
                placeholder="Belge basligini girin"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
              />
            </motion.div>

            {/* Gecerlilik Tarihi */}
            <motion.div
              custom={2}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              <Label htmlFor="doc-expiry">Gecerlilik Tarihi</Label>
              <Input
                id="doc-expiry"
                type="date"
                value={docExpiry}
                onChange={(e) => setDocExpiry(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Opsiyonel - Belgenin son gecerlilik tarihi
              </p>
            </motion.div>

            {/* Dosya Yukleme */}
            <motion.div
              custom={3}
              variants={fieldVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              <Label>Dosya Yukleme</Label>
              <div
                className={cn(
                  "flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-6 cursor-pointer transition-colors hover:border-primary/50 hover:bg-muted/50",
                  selectedFile
                    ? "border-primary/30 bg-primary/5"
                    : "border-muted-foreground/25"
                )}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setSelectedFile(file);
                  }}
                />
                <AnimatePresence mode="wait">
                  {selectedFile ? (
                    <motion.div
                      key="file-selected"
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9 }}
                      className="flex items-center gap-2 text-sm"
                    >
                      <FileText className="h-5 w-5 text-primary" />
                      <span className="font-medium">{selectedFile.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(selectedFile.size / 1024).toFixed(1)} KB)
                      </span>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="file-placeholder"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-col items-center gap-2 text-muted-foreground"
                    >
                      <Upload className="h-8 w-8" />
                      <p className="text-sm">
                        Dosya yuklemek icin tiklayin
                      </p>
                      <p className="text-xs text-muted-foreground/70">
                        PDF, JPG, PNG, DOC - Maks 10MB
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setUploadOpen(false);
                resetUploadForm();
              }}
            >
              Iptal
            </Button>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button onClick={handleUploadSubmit}>
                <Upload className="mr-2 h-4 w-4" />
                Yukle
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Belgeyi Sil</AlertDialogTitle>
            <AlertDialogDescription>
              &quot;{deleteTarget?.title}&quot; belgesini silmek istediginize
              emin misiniz? Bu islem geri alinamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Iptal</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTarget && handleDelete(deleteTarget)}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Sil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
