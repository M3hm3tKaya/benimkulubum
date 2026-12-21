"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Pencil,
  Trash2,
  AlertTriangle,
  Search,
  Download,
  ChevronDown,
  ChevronUp,
  CalendarDays,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Filter,
  Loader2,
  Package,
} from "lucide-react";
import {
  useLessonPackages,
  useClubUsers,
  useClubMutation,
  usePackageTemplates,
} from "@/lib/hooks/use-club-data";
import { useAppointmentSettings } from "@/lib/hooks/use-appointment-settings";
import {
  formatCurrency,
  LESSON_CATEGORIES,
  LESSON_CATEGORY_LABELS,
} from "@benimkulubum/shared";
import type { LessonCategory } from "@benimkulubum/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Animation variants
// ---------------------------------------------------------------------------

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const rowVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface LessonPackageManagerProps {
  userId?: string;
}

const today = new Date();

function daysFromNow(days: number): Date {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d;
}

// ---------------------------------------------------------------------------
// Mapped package type (from Firestore)
// ---------------------------------------------------------------------------

interface MappedPackage {
  id: string;
  userId: string;
  userName: string;
  totalLessons: number;
  usedLessons: number;
  remainingLessons: number;
  price: number;
  status: string;
  startDate: string;
  endDate: string;
  createdAt: Date;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getPackageStatus(pkg: MappedPackage): {
  label: string;
  color: string;
} {
  if (pkg.status === "active")
    return {
      label: "Aktif",
      color: "bg-green-100 text-green-800 border-green-200",
    };
  if (pkg.remainingLessons === 0)
    return {
      label: "Tamamlandi",
      color: "bg-blue-100 text-blue-800 border-blue-200",
    };
  return {
    label: "Suresi Dolmus",
    color: "bg-red-100 text-red-800 border-red-200",
  };
}

// ---------------------------------------------------------------------------
// Mapped template type (from Firestore)
// ---------------------------------------------------------------------------

interface MappedTemplate {
  id: string;
  name: string;
  description: string;
  totalLessons: number;
  price: number;
  lessonCategory?: LessonCategory;
  validityDays?: number;
  isActive: boolean;
}

// ---------------------------------------------------------------------------
// Form state
// ---------------------------------------------------------------------------

interface PackageFormData {
  userId: string;
  userName: string;
  totalLessons: number;
  price: number;
  startDate: string;
  endDate: string;
  notes: string;
}

const emptyForm: PackageFormData = {
  userId: "",
  userName: "",
  totalLessons: 8,
  price: 500,
  startDate: formatDateInput(today),
  endDate: formatDateInput(daysFromNow(60)),
  notes: "",
};

interface TemplateFormData {
  name: string;
  description: string;
  totalLessons: number;
  price: number;
  lessonCategory: string; // "none" veya LessonCategory
  validityDays: number;
  isActive: boolean;
}

const emptyTemplateForm: TemplateFormData = {
  name: "",
  description: "",
  totalLessons: 8,
  price: 5000,
  lessonCategory: "none",
  validityDays: 90,
  isActive: true,
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function LessonPackageManager({ userId }: LessonPackageManagerProps) {
  const { toast } = useToast();
  const { data: rawPackages, loading: packagesLoading } = useLessonPackages();
  const { data: rawUsers } = useClubUsers();
  const { addItem, updateItem, removeItem } = useClubMutation("lessonPackages");
  const { data: rawTemplates } = usePackageTemplates();
  const {
    addItem: addTemplate,
    updateItem: updateTemplate,
    removeItem: removeTemplate,
  } = useClubMutation("packageTemplates");
  const { settings } = useAppointmentSettings();

  const templates = useMemo<MappedTemplate[]>(
    () =>
      rawTemplates.map((t) => ({
        id: t.id as string,
        name: (t.name as string) ?? "",
        description: (t.description as string) ?? "",
        totalLessons: (t.totalLessons as number) ?? 0,
        price: (t.price as number) ?? 0,
        lessonCategory: (t.lessonCategory as LessonCategory) || undefined,
        validityDays:
          typeof t.validityDays === "number" ? t.validityDays : undefined,
        isActive: t.isActive !== false,
      })),
    [rawTemplates]
  );

  const activeTemplates = useMemo(
    () => templates.filter((t) => t.isActive),
    [templates]
  );

  const members = useMemo(() => rawUsers.filter((u) => (u.role as string) === "MEMBER").map((u) => ({
    id: u.id as string,
    name: (u.displayName as string) || `${(u.firstName as string) ?? ""} ${(u.lastName as string) ?? ""}`.trim(),
  })), [rawUsers]);

  const packages = useMemo(() => rawPackages.map((p) => ({
    id: p.id as string,
    userId: (p.userId as string) ?? "",
    userName: members.find(m => m.id === (p.userId as string))?.name ?? "",
    totalLessons: (p.totalLessons as number) ?? 0,
    usedLessons: (p.usedLessons as number) ?? 0,
    remainingLessons:
      (p.remainingLessons as number) ??
      Math.max(((p.totalLessons as number) ?? 0) - ((p.usedLessons as number) ?? 0), 0),
    price: (p.price as number) ?? 0,
    status: (p.status as string) ?? "active",
    startDate: p.startDate ? ((p.startDate as any).toDate?.()?.toISOString?.()?.slice(0,10) ?? String(p.startDate)) : "",
    endDate: p.endDate ? ((p.endDate as any).toDate?.()?.toISOString?.()?.slice(0,10) ?? String(p.endDate)) : "",
    createdAt: p.createdAt ? ((p.createdAt as any).toDate?.() ?? new Date()) : new Date(),
  })), [rawPackages, members]);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Dialog states
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<PackageFormData>(emptyForm);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  // Reconciliation
  const [reconOpen, setReconOpen] = useState(false);
  const [reconPackageId, setReconPackageId] = useState<string | null>(null);

  // Sablon secimi (paket olusturma dialogunda)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("none");

  // Sablon CRUD
  const [templateFormOpen, setTemplateFormOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [templateForm, setTemplateForm] =
    useState<TemplateFormData>(emptyTemplateForm);
  const [templateDeleteOpen, setTemplateDeleteOpen] = useState(false);
  const [templateDeleteTarget, setTemplateDeleteTarget] = useState<string | null>(null);

  // Filter packages
  const filteredPackages = useMemo(() => {
    let result = [...packages];
    if (userId) result = result.filter((p) => p.userId === userId);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) => p.userName.toLowerCase().includes(q)
      );
    }
    if (statusFilter === "active") result = result.filter((p) => p.status === "active");
    if (statusFilter === "completed")
      result = result.filter((p) => p.status !== "active" && p.remainingLessons === 0);
    if (statusFilter === "expired")
      result = result.filter((p) => p.status !== "active" && p.remainingLessons > 0);
    return result.sort(
      (a, b) =>
        (b.status === "active" ? 1 : 0) - (a.status === "active" ? 1 : 0) ||
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );
  }, [packages, userId, searchQuery, statusFilter]);

  // Handlers
  const openCreateDialog = () => {
    setEditingId(null);
    setFormData(emptyForm);
    setSelectedTemplateId("none");
    setFormOpen(true);
  };

  // Sablondan doldur
  const handleTemplateSelect = (value: string) => {
    setSelectedTemplateId(value);
    if (value === "none") return;
    const tpl = activeTemplates.find((t) => t.id === value);
    if (!tpl) return;
    setFormData((prev) => {
      let endDate = prev.endDate;
      if (tpl.validityDays && tpl.validityDays > 0) {
        const start = prev.startDate ? new Date(prev.startDate) : new Date(today);
        start.setDate(start.getDate() + tpl.validityDays);
        endDate = formatDateInput(start);
      }
      return {
        ...prev,
        totalLessons: tpl.totalLessons,
        price: tpl.price,
        endDate,
      };
    });
  };

  const openEditDialog = (pkg: MappedPackage) => {
    setEditingId(pkg.id);
    setFormData({
      userId: pkg.userId,
      userName: pkg.userName,
      totalLessons: pkg.totalLessons,
      price: pkg.price,
      startDate: pkg.startDate,
      endDate: pkg.endDate,
      notes: "",
    });
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    if (!formData.userId) {
      toast({
        title: "Hata",
        description: "Lutfen bir binici seciniz.",
        variant: "destructive",
      });
      return;
    }

    const member = members.find((m) => m.id === formData.userId);

    try {
      if (editingId) {
        const existing = packages.find((p) => p.id === editingId);
        await updateItem(editingId, {
          userId: formData.userId,
          totalLessons: formData.totalLessons,
          remainingLessons: formData.totalLessons - (existing?.usedLessons ?? 0),
          price: formData.price,
          startDate: formData.startDate ? new Date(formData.startDate) : null,
          endDate: formData.endDate ? new Date(formData.endDate) : null,
          notes: formData.notes || null,
        });
        toast({
          title: "Paket guncellendi",
          description: `${member?.name || formData.userName} icin paket guncellendi.`,
        });
      } else {
        await addItem({
          userId: formData.userId,
          totalLessons: formData.totalLessons,
          usedLessons: 0,
          remainingLessons: formData.totalLessons,
          price: formData.price,
          startDate: formData.startDate ? new Date(formData.startDate) : null,
          endDate: formData.endDate ? new Date(formData.endDate) : null,
          status: "active",
          notes: formData.notes || null,
        });
        toast({
          title: "Paket olusturuldu",
          description: `${member?.name} icin yeni ders paketi olusturuldu.`,
        });
      }
    } catch (err) {
      toast({
        title: "Hata",
        description: "Islem sirasinda bir hata olustu.",
        variant: "destructive",
      });
    }
    setFormOpen(false);
  };

  const handleDeleteClick = (id: string) => {
    setDeleteTarget(id);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (deleteTarget) {
      try {
        await removeItem(deleteTarget);
        toast({
          title: "Paket silindi",
          description: "Ders paketi basariyla silindi.",
        });
      } catch (err) {
        toast({
          title: "Hata",
          description: "Silme islemi sirasinda bir hata olustu.",
          variant: "destructive",
        });
      }
    }
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  const openReconciliation = (pkgId: string) => {
    setReconPackageId(pkgId);
    setReconOpen(true);
  };

  // ---- Sablon CRUD handlers ----

  const openTemplateCreateDialog = () => {
    setEditingTemplateId(null);
    setTemplateForm(emptyTemplateForm);
    setTemplateFormOpen(true);
  };

  const openTemplateEditDialog = (tpl: MappedTemplate) => {
    setEditingTemplateId(tpl.id);
    setTemplateForm({
      name: tpl.name,
      description: tpl.description,
      totalLessons: tpl.totalLessons,
      price: tpl.price,
      lessonCategory: tpl.lessonCategory ?? "none",
      validityDays: tpl.validityDays ?? 90,
      isActive: tpl.isActive,
    });
    setTemplateFormOpen(true);
  };

  const handleTemplateSubmit = async () => {
    if (!templateForm.name.trim()) {
      toast({
        title: "Hata",
        description: "Lutfen sablon adi giriniz.",
        variant: "destructive",
      });
      return;
    }

    const payload = {
      name: templateForm.name.trim(),
      description: templateForm.description.trim() || null,
      totalLessons: templateForm.totalLessons,
      price: templateForm.price,
      lessonCategory:
        templateForm.lessonCategory === "none"
          ? null
          : templateForm.lessonCategory,
      validityDays: templateForm.validityDays || null,
      isActive: templateForm.isActive,
    };

    try {
      if (editingTemplateId) {
        await updateTemplate(editingTemplateId, payload);
        toast({
          title: "Sablon guncellendi",
          description: `${templateForm.name} sablonu basariyla guncellendi.`,
        });
      } else {
        await addTemplate(payload);
        toast({
          title: "Sablon olusturuldu",
          description: `${templateForm.name} sablonu basariyla olusturuldu.`,
        });
      }
      setTemplateFormOpen(false);
    } catch (err) {
      toast({
        title: "Hata",
        description: "Islem sirasinda bir hata olustu.",
        variant: "destructive",
      });
    }
  };

  const handleTemplateDeleteClick = (id: string) => {
    setTemplateDeleteTarget(id);
    setTemplateDeleteOpen(true);
  };

  const handleTemplateDeleteConfirm = async () => {
    if (templateDeleteTarget) {
      try {
        await removeTemplate(templateDeleteTarget);
        toast({
          title: "Sablon silindi",
          description: "Paket sablonu basariyla silindi.",
        });
      } catch (err) {
        toast({
          title: "Hata",
          description: "Silme islemi sirasinda bir hata olustu.",
          variant: "destructive",
        });
      }
    }
    setTemplateDeleteOpen(false);
    setTemplateDeleteTarget(null);
  };

  const reconPackage = reconPackageId
    ? packages.find((p) => p.id === reconPackageId)
    : null;

  if (packagesLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Yukleniyor...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Tabs defaultValue="packages" className="space-y-6">
        <TabsList>
          <TabsTrigger value="packages">Paketler</TabsTrigger>
          <TabsTrigger value="templates">Paket Sablonlari</TabsTrigger>
        </TabsList>

        <TabsContent value="packages" className="space-y-6">
      {/* Toolbar */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-wrap items-center gap-3"
      >
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Binici veya antrenor ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="Durum Filtrele" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tumu</SelectItem>
              <SelectItem value="active">Aktif</SelectItem>
              <SelectItem value="completed">Tamamlandi</SelectItem>
              <SelectItem value="expired">Suresi Dolmus</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <motion.div whileTap={{ scale: 0.95 }}>
          <Button className="gap-1.5" onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            Yeni Paket
          </Button>
        </motion.div>
      </motion.div>

      {/* Packages Table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Binici</TableHead>
                    <TableHead>Paket Adi</TableHead>
                    <TableHead>Kullanilan / Toplam</TableHead>
                    <TableHead>Fiyat</TableHead>
                    <TableHead>Baslangic</TableHead>
                    <TableHead>Bitis</TableHead>
                    <TableHead>Durum</TableHead>
                    <TableHead className="text-right">Islemler</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <AnimatePresence>
                    {filteredPackages.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                          Ders paketi bulunamadi.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPackages.map((pkg, index) => {
                        const status = getPackageStatus(pkg);
                        const isLowRemaining =
                          pkg.status === "active" &&
                          pkg.remainingLessons <= settings.packageLowThreshold &&
                          pkg.remainingLessons > 0;
                        const isDepleted =
                          pkg.status === "active" && pkg.remainingLessons === 0;
                        return (
                          <motion.tr
                            key={pkg.id}
                            variants={rowVariants}
                            initial="hidden"
                            animate="visible"
                            transition={{ delay: index * 0.04 }}
                            className={cn(
                              "border-b transition-colors hover:bg-muted/50",
                              isLowRemaining && "bg-orange-50/50"
                            )}
                          >
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{pkg.userName}</span>
                                {isLowRemaining && (
                                  <AlertTriangle className="h-4 w-4 text-orange-500" />
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              {pkg.totalLessons} Ders Paketi
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">
                                  {pkg.usedLessons} / {pkg.totalLessons}
                                </span>
                                {/* Mini progress bar */}
                                <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                                  <div
                                    className={cn(
                                      "h-full rounded-full",
                                      pkg.remainingLessons / pkg.totalLessons > 0.5
                                        ? "bg-green-500"
                                        : pkg.remainingLessons / pkg.totalLessons > 0.25
                                          ? "bg-yellow-500"
                                          : "bg-red-500"
                                    )}
                                    style={{
                                      width: `${(pkg.usedLessons / pkg.totalLessons) * 100}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              {pkg.price.toLocaleString("tr-TR")} TL
                            </TableCell>
                            <TableCell>{formatDate(pkg.startDate)}</TableCell>
                            <TableCell>
                              {pkg.endDate ? formatDate(pkg.endDate) : "---"}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <Badge
                                  variant="outline"
                                  className={cn("font-medium", status.color)}
                                >
                                  {status.label}
                                </Badge>
                                {isLowRemaining && (
                                  <Badge
                                    variant="outline"
                                    className="font-medium bg-amber-100 text-amber-800 border-amber-200"
                                  >
                                    Azaliyor
                                  </Badge>
                                )}
                                {isDepleted && (
                                  <Badge
                                    variant="outline"
                                    className="font-medium bg-red-100 text-red-800 border-red-200"
                                  >
                                    Bitti
                                  </Badge>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-1">
                                <motion.div whileTap={{ scale: 0.9 }}>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openReconciliation(pkg.id)}
                                    title="Mutabakat Raporu"
                                  >
                                    <FileText className="h-4 w-4" />
                                  </Button>
                                </motion.div>
                                <motion.div whileTap={{ scale: 0.9 }}>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => openEditDialog(pkg)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                </motion.div>
                                <motion.div whileTap={{ scale: 0.9 }}>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                    onClick={() => handleDeleteClick(pkg.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </motion.div>
                              </div>
                            </TableCell>
                          </motion.tr>
                        );
                      })
                    )}
                  </AnimatePresence>
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
        </TabsContent>

        {/* ---- Paket Sablonlari Tabi ---- */}
        <TabsContent value="templates" className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between gap-3"
          >
            <p className="text-sm text-muted-foreground">
              Sik kullanilan paket tanimlarini sablon olarak kaydedin, yeni
              paket olustururken hizlica kullanin.
            </p>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button className="gap-1.5" onClick={openTemplateCreateDialog}>
                <Plus className="h-4 w-4" />
                Yeni Sablon
              </Button>
            </motion.div>
          </motion.div>

          {templates.length === 0 ? (
            <Card>
              <CardContent className="py-12 flex flex-col items-center justify-center text-center gap-2">
                <Package className="h-10 w-10 text-muted-foreground/50" />
                <p className="font-medium">Henuz paket sablonu yok</p>
                <p className="text-sm text-muted-foreground max-w-sm">
                  Yeni sablon olusturarak paket tanimlarini standartlastirin.
                </p>
              </CardContent>
            </Card>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <AnimatePresence>
                {templates.map((tpl) => (
                  <motion.div key={tpl.id} variants={rowVariants} layout>
                    <Card
                      className={cn(
                        "h-full flex flex-col",
                        !tpl.isActive && "opacity-70"
                      )}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Package className="h-4 w-4 text-muted-foreground" />
                            {tpl.name}
                          </CardTitle>
                          <Badge
                            variant="outline"
                            className={cn(
                              "font-medium shrink-0",
                              tpl.isActive
                                ? "bg-green-100 text-green-800 border-green-200"
                                : "bg-gray-100 text-gray-800 border-gray-200"
                            )}
                          >
                            {tpl.isActive ? "Aktif" : "Pasif"}
                          </Badge>
                        </div>
                        {tpl.lessonCategory && (
                          <Badge
                            variant="outline"
                            className="w-fit font-medium bg-purple-100 text-purple-800 border-purple-200"
                          >
                            {LESSON_CATEGORY_LABELS[tpl.lessonCategory]}
                          </Badge>
                        )}
                      </CardHeader>
                      <CardContent className="flex-1 space-y-2 text-sm">
                        {tpl.description && (
                          <p className="text-muted-foreground">
                            {tpl.description}
                          </p>
                        )}
                        <div className="flex items-center gap-2">
                          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>{tpl.totalLessons} ders</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FileText className="h-3.5 w-3.5 text-muted-foreground" />
                          <span className="font-semibold">
                            {formatCurrency(tpl.price)}
                          </span>
                        </div>
                        {tpl.validityDays ? (
                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                            <span>{tpl.validityDays} gun gecerli</span>
                          </div>
                        ) : null}
                        <div className="flex items-center justify-end gap-1 pt-2">
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openTemplateEditDialog(tpl)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </motion.div>
                          <motion.div whileTap={{ scale: 0.9 }}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => handleTemplateDeleteClick(tpl.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </motion.div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Paketi Duzenle" : "Yeni Ders Paketi"}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? "Ders paketi bilgilerini guncelleyin."
                : "Binici icin yeni bir ders paketi olusturun."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Sablondan Doldur */}
            {!editingId && activeTemplates.length > 0 && (
              <div className="space-y-2">
                <Label>Sablondan Doldur (opsiyonel)</Label>
                <Select
                  value={selectedTemplateId}
                  onValueChange={handleTemplateSelect}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sablon seciniz" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sablon kullanma</SelectItem>
                    {activeTemplates.map((tpl) => (
                      <SelectItem key={tpl.id} value={tpl.id}>
                        {tpl.name} - {tpl.totalLessons} ders -{" "}
                        {formatCurrency(tpl.price)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Binici Secimi */}
            <div className="space-y-2">
              <Label>Binici</Label>
              <Select
                value={formData.userId}
                onValueChange={(val) => {
                  const member = members.find((m) => m.id === val);
                  setFormData((prev) => ({
                    ...prev,
                    userId: val,
                    userName: member?.name || "",
                  }));
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Binici seciniz" />
                </SelectTrigger>
                <SelectContent>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Toplam Ders */}
            <div className="space-y-2">
              <Label>Toplam Ders</Label>
              <Input
                type="number"
                min={1}
                value={formData.totalLessons}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    totalLessons: parseInt(e.target.value) || 1,
                  }))
                }
              />
            </div>

            {/* Fiyat */}
            <div className="space-y-2">
              <Label>Fiyat (TL)</Label>
              <Input
                type="number"
                min={0}
                value={formData.price}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    price: parseInt(e.target.value) || 0,
                  }))
                }
              />
            </div>

            {/* Tarihler */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Baslangic Tarihi</Label>
                <Input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      startDate: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Bitis Tarihi</Label>
                <Input
                  type="date"
                  value={formData.endDate}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      endDate: e.target.value,
                    }))
                  }
                />
              </div>
            </div>

            {/* Notlar */}
            <div className="space-y-2">
              <Label>Notlar (opsiyonel)</Label>
              <Input
                value={formData.notes}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Ek notlar..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Vazgec
            </Button>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button onClick={handleSubmit}>
                {editingId ? "Guncelle" : "Olustur"}
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Paketi Sil"
        description="Bu ders paketini silmek istediginizden emin misiniz? Bu islem geri alinamaz."
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="Vazgec"
        variant="destructive"
      />

      {/* Template Create / Edit Dialog */}
      <Dialog open={templateFormOpen} onOpenChange={setTemplateFormOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingTemplateId ? "Sablonu Duzenle" : "Yeni Paket Sablonu"}
            </DialogTitle>
            <DialogDescription>
              {editingTemplateId
                ? "Paket sablonu bilgilerini guncelleyin."
                : "Yeni paketlerde kullanilmak uzere bir sablon olusturun."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Ad */}
            <div className="space-y-2">
              <Label>Sablon Adi</Label>
              <Input
                value={templateForm.name}
                onChange={(e) =>
                  setTemplateForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Orn: 8 Ders Baslangic Paketi"
              />
            </div>

            {/* Aciklama */}
            <div className="space-y-2">
              <Label>Aciklama (opsiyonel)</Label>
              <Textarea
                value={templateForm.description}
                onChange={(e) =>
                  setTemplateForm((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                rows={2}
                placeholder="Sablon hakkinda kisa aciklama..."
              />
            </div>

            {/* Ders sayisi + Fiyat */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Toplam Ders</Label>
                <Input
                  type="number"
                  min={1}
                  value={templateForm.totalLessons}
                  onChange={(e) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      totalLessons: parseInt(e.target.value) || 1,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Fiyat (TL)</Label>
                <Input
                  type="number"
                  min={0}
                  value={templateForm.price}
                  onChange={(e) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      price: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
            </div>

            {/* Kategori */}
            <div className="space-y-2">
              <Label>Ders Kategorisi (opsiyonel)</Label>
              <Select
                value={templateForm.lessonCategory}
                onValueChange={(val) =>
                  setTemplateForm((prev) => ({ ...prev, lessonCategory: val }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Kategori seciniz" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Kategori yok</SelectItem>
                  {LESSON_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {LESSON_CATEGORY_LABELS[cat]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Gecerlilik + Durum */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Gecerlilik (gun)</Label>
                <Input
                  type="number"
                  min={0}
                  value={templateForm.validityDays}
                  onChange={(e) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      validityDays: parseInt(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Durum</Label>
                <Select
                  value={String(templateForm.isActive)}
                  onValueChange={(val) =>
                    setTemplateForm((prev) => ({
                      ...prev,
                      isActive: val === "true",
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Aktif</SelectItem>
                    <SelectItem value="false">Pasif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setTemplateFormOpen(false)}>
              Vazgec
            </Button>
            <motion.div whileTap={{ scale: 0.95 }}>
              <Button onClick={handleTemplateSubmit}>
                {editingTemplateId ? "Guncelle" : "Olustur"}
              </Button>
            </motion.div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Template Delete Confirmation */}
      <ConfirmDialog
        open={templateDeleteOpen}
        onOpenChange={setTemplateDeleteOpen}
        title="Sablonu Sil"
        description="Bu paket sablonunu silmek istediginizden emin misiniz? Bu islem geri alinamaz."
        onConfirm={handleTemplateDeleteConfirm}
        confirmText="Sil"
        cancelText="Vazgec"
        variant="destructive"
      />

      {/* Reconciliation Dialog */}
      <Dialog open={reconOpen} onOpenChange={setReconOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Mutabakat Raporu
            </DialogTitle>
            <DialogDescription>
              {reconPackage
                ? `${reconPackage.userName} - ${reconPackage.totalLessons} Ders Paketi`
                : ""}
            </DialogDescription>
          </DialogHeader>

          {reconPackage && (
            <div className="space-y-4">
              {/* Summary */}
              <div className="grid grid-cols-3 gap-3">
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Toplam Ders</p>
                    <p className="text-xl font-bold">{reconPackage.totalLessons}</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Kullanilan</p>
                    <p className="text-xl font-bold text-blue-600">
                      {reconPackage.usedLessons}
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-3 text-center">
                    <p className="text-xs text-muted-foreground">Kalan</p>
                    <p className="text-xl font-bold text-green-600">
                      {reconPackage.remainingLessons}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Download */}
              <div className="flex justify-end">
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button
                    variant="outline"
                    className="gap-2"
                    onClick={() =>
                      toast({
                        title: "Rapor indiriliyor",
                        description:
                          "Mutabakat raporu PDF olarak hazirlanmaktadir.",
                      })
                    }
                  >
                    <Download className="h-4 w-4" />
                    Raporu Indir
                  </Button>
                </motion.div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
