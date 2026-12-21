"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Megaphone,
  Plus,
  Search,
  Send,
  AlertTriangle,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";
import { useAnnouncements, useClubMutation } from "@/lib/hooks/use-club-data";
import { useUserMap } from "@/lib/hooks/use-entity-maps";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { AnnouncementCard } from "@/components/announcements/announcement-card";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import type {
  Announcement,
  AnnouncementPriority,
  UserRole,
} from "@benimkulubum/shared";
import {
  ANNOUNCEMENT_PRIORITY_LABELS,
  ANNOUNCEMENT_PRIORITIES,
  USER_ROLE_LABELS,
  USER_ROLES,
} from "@benimkulubum/shared";

// ---- Form Schema ----

const announcementFormSchema = z.object({
  title: z
    .string()
    .min(1, "Duyuru başlığı gereklidir")
    .max(200, "Başlık en fazla 200 karakter olabilir"),
  content: z
    .string()
    .min(1, "Duyuru içeriği gereklidir")
    .max(5000, "İçerik en fazla 5000 karakter olabilir"),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).default("NORMAL"),
  targetRoles: z
    .array(z.enum(["ADMIN", "TRAINER", "GROOM", "MEMBER"]))
    .min(1, "En az bir hedef rol seçmelisiniz"),
});

type AnnouncementFormValues = z.infer<typeof announcementFormSchema>;

// ---- Container Variants ----

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

export default function AdminAnnouncementsPage() {
  const { toast } = useToast();
  const { data: rawAnnouncements, loading: announcementsLoading } = useAnnouncements();
  const { addItem, updateItem, removeItem } = useClubMutation("announcements");
  const { userData } = useAuth();
  const userMap = useUserMap();

  const announcements = useMemo(() => {
    return rawAnnouncements.map((a) => ({
      id: a.id as string,
      clubId: (a.clubId as string) ?? "",
      title: (a.title as string) ?? "",
      content: (a.content as string) ?? "",
      priority: (a.priority as AnnouncementPriority) ?? "NORMAL",
      authorId: (a.authorId as string) ?? "",
      authorName: userMap[(a.authorId as string) || ""] || "",
      targetRoles: (a.targetRoles as UserRole[]) ?? [],
      isPublished: (a.isPublished as boolean) ?? true,
      publishedAt: a.publishedAt ? (a.publishedAt as any).toDate?.() ?? new Date(a.publishedAt as string) : new Date(),
      createdAt: a.createdAt ? (a.createdAt as any).toDate?.() ?? new Date(a.createdAt as string) : new Date(),
      updatedAt: a.updatedAt ? (a.updatedAt as any).toDate?.() ?? new Date(a.updatedAt as string) : undefined,
    })) as (Announcement & { authorName: string })[];
  }, [rawAnnouncements, userMap]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] =
    useState<Announcement | null>(null);
  const [deletingAnnouncement, setDeletingAnnouncement] =
    useState<Announcement | null>(null);
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // ---- Filtered list ----
  const filteredAnnouncements = useMemo(() => {
    let result = [...announcements].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (priorityFilter !== "ALL") {
      result = result.filter((a) => a.priority === priorityFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((a) => a.title.toLowerCase().includes(q));
    }
    return result;
  }, [announcements, priorityFilter, searchQuery]);

  // ---- Form ----
  const form = useForm<AnnouncementFormValues>({
    resolver: zodResolver(announcementFormSchema),
    defaultValues: {
      title: "",
      content: "",
      priority: "NORMAL",
      targetRoles: [],
    },
  });

  const watchedPriority = form.watch("priority");
  const watchedRoles = form.watch("targetRoles");

  // ---- Handlers ----

  const handleCreate = () => {
    setEditingAnnouncement(null);
    form.reset({
      title: "",
      content: "",
      priority: "NORMAL",
      targetRoles: [],
    });
    setDialogOpen(true);
  };

  const handleEdit = (announcement: Announcement) => {
    setEditingAnnouncement(announcement);
    form.reset({
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority,
      targetRoles: (announcement.targetRoles as UserRole[]) ?? [],
    });
    setDialogOpen(true);
  };

  const handleDeleteClick = (announcement: Announcement) => {
    setDeletingAnnouncement(announcement);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingAnnouncement) return;
    try {
      await removeItem(deletingAnnouncement.id);
      toast({
        title: "Duyuru silindi",
        description: `"${deletingAnnouncement.title}" başarıyla silindi.`,
      });
    } catch {
      toast({ title: "Hata", description: "Duyuru silinemedi.", variant: "destructive" });
    }
    setDeleteDialogOpen(false);
    setDeletingAnnouncement(null);
  };

  const onSubmit = async (data: AnnouncementFormValues) => {
    try {
      if (editingAnnouncement) {
        await updateItem(editingAnnouncement.id, {
          title: data.title,
          content: data.content,
          priority: data.priority,
          targetRoles: data.targetRoles,
        });
        toast({
          title: "Duyuru güncellendi",
          description: `"${data.title}" başarıyla güncellendi.`,
        });
      } else {
        await addItem({
          title: data.title,
          content: data.content,
          priority: data.priority,
          targetRoles: data.targetRoles,
          authorId: userData?.id ?? "",
          clubId: userData?.clubId ?? "",
          isPublished: true,
          publishedAt: new Date(),
        });
        toast({
          title: "Duyuru yayınlandı",
          description: `"${data.title}" başarıyla yayınlandı.`,
        });
      }
    } catch {
      toast({ title: "Hata", description: "İşlem başarısız.", variant: "destructive" });
    }
    setDialogOpen(false);
    setEditingAnnouncement(null);
  };

  const handleToggleRole = (role: UserRole) => {
    const current = form.getValues("targetRoles");
    if (current.includes(role)) {
      form.setValue(
        "targetRoles",
        current.filter((r) => r !== role),
        { shouldValidate: true }
      );
    } else {
      form.setValue("targetRoles", [...current, role], { shouldValidate: true });
    }
  };

  const handleToggleAllRoles = () => {
    const current = form.getValues("targetRoles");
    if (current.length === USER_ROLES.length) {
      form.setValue("targetRoles", [], { shouldValidate: true });
    } else {
      form.setValue("targetRoles", [...USER_ROLES], { shouldValidate: true });
    }
  };

  if (announcementsLoading) {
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
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Megaphone className="h-6 w-6" />
            Duyuru Yönetimi
          </h1>
          <p className="text-muted-foreground mt-1">
            Kulüp duyurularını oluşturun ve yönetin
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Duyuru
          </Button>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Duyuru başlığına göre ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Öncelik" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Tümü</SelectItem>
            {ANNOUNCEMENT_PRIORITIES.map((p) => (
              <SelectItem key={p} value={p}>
                {ANNOUNCEMENT_PRIORITY_LABELS[p]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Announcement Cards */}
      {filteredAnnouncements.length === 0 ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center py-16 text-center"
        >
          <Megaphone className="h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-semibold text-muted-foreground">
            Duyuru bulunamadi
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            {searchQuery || priorityFilter !== "ALL"
              ? "Arama kriterlerinize uygun duyuru yok."
              : "Henüz hiç duyuru oluşturulmamış."}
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
            {filteredAnnouncements.map((announcement) => (
              <AnnouncementCard
                key={announcement.id}
                announcement={announcement}
                onEdit={handleEdit}
                onDelete={handleDeleteClick}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAnnouncement ? "Duyuruyu Düzenle" : "Yeni Duyuru"}
            </DialogTitle>
            <DialogDescription>
              {editingAnnouncement
                ? "Duyuru bilgilerini güncelleyin."
                : "Yeni bir duyuru oluşturun ve yayınlayın."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              {/* Title */}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Başlık</FormLabel>
                    <FormControl>
                      <Input placeholder="Duyuru başlığı" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Content */}
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>İçerik</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Duyuru içeriğini yazın..."
                        className="min-h-[140px] resize-y"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Priority */}
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Öncelik</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Öncelik seçin" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ANNOUNCEMENT_PRIORITIES.map((p) => (
                          <SelectItem key={p} value={p}>
                            {ANNOUNCEMENT_PRIORITY_LABELS[p]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Urgent Warning */}
              <AnimatePresence>
                {watchedPriority === "URGENT" && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>
                        Bu duyuru anlık bildirim olarak gönderilecektir
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Target Roles */}
              <FormField
                control={form.control}
                name="targetRoles"
                render={() => (
                  <FormItem>
                    <FormLabel>Hedef Roller</FormLabel>
                    <div className="space-y-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={watchedRoles.length === USER_ROLES.length}
                          onChange={handleToggleAllRoles}
                          className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                        />
                        <span className="text-sm font-medium">Tümü</span>
                      </label>
                      <div className="ml-4 grid grid-cols-2 gap-2">
                        {USER_ROLES.map((role) => (
                          <label
                            key={role}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={watchedRoles.includes(role)}
                              onChange={() => handleToggleRole(role)}
                              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                            <span className="text-sm">
                              {USER_ROLE_LABELS[role]}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  İptal
                </Button>
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button type="submit">
                    <Send className="mr-2 h-4 w-4" />
                    {editingAnnouncement ? "Güncelle" : "Yayınla"}
                  </Button>
                </motion.div>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Duyuruyu Sil"
        description={`"${deletingAnnouncement?.title}" başlıklı duyuruyu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="İptal"
        variant="destructive"
      />
    </motion.div>
  );
}
