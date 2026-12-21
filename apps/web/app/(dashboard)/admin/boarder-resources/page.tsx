"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Loader2,
  StickyNote,
  Video,
  ExternalLink,
  type LucideIcon,
} from "lucide-react";
import {
  useBoarderResources,
  useHorses,
  useClubMutation,
} from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import { toSafeDate } from "@/lib/date-utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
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
import { EmptyState } from "@/components/shared/empty-state";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import type { BoarderResource, BoarderResourceType } from "@benimkulubum/shared";
import {
  BOARDER_RESOURCE_TYPE_LABELS,
  BOARDER_RESOURCE_TYPES,
  boarderResourceSchema,
  type BoarderResourceFormData,
} from "@benimkulubum/shared";

// ---- Sentinel for "all boarders" ----

const ALL_HORSES = "__ALL__";

// ---- Type visuals ----

const TYPE_ICONS: Record<BoarderResourceType, LucideIcon> = {
  note: StickyNote,
  video: Video,
  guide: BookOpen,
};

const TYPE_BADGE_COLORS: Record<BoarderResourceType, string> = {
  note: "bg-amber-100 text-amber-800 border-amber-200",
  video: "bg-red-100 text-red-800 border-red-200",
  guide: "bg-blue-100 text-blue-800 border-blue-200",
};

const TYPE_ICON_BG: Record<BoarderResourceType, string> = {
  note: "bg-amber-100 text-amber-600",
  video: "bg-red-100 text-red-600",
  guide: "bg-blue-100 text-blue-600",
};

// ---- Animation variants ----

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

export default function AdminBoarderResourcesPage() {
  const { toast } = useToast();
  const { userData } = useAuth();
  const { data: rawResources, loading: resourcesLoading } =
    useBoarderResources();
  const { data: rawHorses } = useHorses();
  const { addItem, updateItem, removeItem } =
    useClubMutation("boarderResources");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingResource, setEditingResource] =
    useState<BoarderResource | null>(null);
  const [deletingResource, setDeletingResource] =
    useState<BoarderResource | null>(null);
  const [typeFilter, setTypeFilter] = useState<"ALL" | BoarderResourceType>(
    "ALL"
  );

  // ---- Boarder horses (only horses with an owner) ----
  const boarderHorses = useMemo(() => {
    return rawHorses
      .filter((h) => Boolean(h.ownerId))
      .map((h) => ({
        id: h.id as string,
        name: (h.name as string) ?? "",
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "tr"));
  }, [rawHorses]);

  // ---- Resources mapped ----
  const resources = useMemo(() => {
    return rawResources.map((r) => ({
      id: r.id as string,
      clubId: (r.clubId as string) ?? "",
      title: (r.title as string) ?? "",
      type: (r.type as BoarderResourceType) ?? "note",
      description: (r.description as string) ?? "",
      url: (r.url as string) ?? "",
      content: (r.content as string) ?? "",
      horseId: (r.horseId as string) ?? "",
      horseName: (r.horseName as string) ?? "",
      createdBy: (r.createdBy as string) ?? "",
      createdAt: toSafeDate(r.createdAt),
    })) as BoarderResource[];
  }, [rawResources]);

  // ---- Filtered list ----
  const filteredResources = useMemo(() => {
    let result = [...resources].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (typeFilter !== "ALL") {
      result = result.filter((r) => r.type === typeFilter);
    }
    return result;
  }, [resources, typeFilter]);

  // ---- Form ----
  const form = useForm<BoarderResourceFormData>({
    resolver: zodResolver(boarderResourceSchema),
    defaultValues: {
      title: "",
      type: "note",
      description: "",
      url: "",
      content: "",
      horseId: ALL_HORSES,
    },
  });

  const watchedType = form.watch("type");

  // ---- Handlers ----

  const handleCreate = () => {
    setEditingResource(null);
    form.reset({
      title: "",
      type: "note",
      description: "",
      url: "",
      content: "",
      horseId: ALL_HORSES,
    });
    setDialogOpen(true);
  };

  const handleEdit = (resource: BoarderResource) => {
    setEditingResource(resource);
    form.reset({
      title: resource.title,
      type: resource.type,
      description: resource.description ?? "",
      url: resource.url ?? "",
      content: resource.content ?? "",
      horseId: resource.horseId ? resource.horseId : ALL_HORSES,
    });
    setDialogOpen(true);
  };

  const handleDeleteClick = (resource: BoarderResource) => {
    setDeletingResource(resource);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingResource) return;
    try {
      await removeItem(deletingResource.id);
      toast({
        title: "Kaynak silindi",
        description: `"${deletingResource.title}" basariyla silindi.`,
      });
    } catch {
      toast({
        title: "Hata",
        description: "Kaynak silinemedi.",
        variant: "destructive",
      });
    }
    setDeleteDialogOpen(false);
    setDeletingResource(null);
  };

  const onSubmit = async (data: BoarderResourceFormData) => {
    const isTargeted = data.horseId && data.horseId !== ALL_HORSES;
    const targetHorse = isTargeted
      ? boarderHorses.find((h) => h.id === data.horseId)
      : undefined;

    const payload = {
      title: data.title,
      type: data.type,
      description: data.description ?? "",
      url: data.type === "note" ? "" : data.url ?? "",
      content: data.type === "note" ? data.content ?? "" : "",
      horseId: isTargeted ? data.horseId : "",
      horseName: targetHorse?.name ?? "",
      createdBy: editingResource
        ? editingResource.createdBy
        : userData?.id ?? "",
    };

    try {
      if (editingResource) {
        await updateItem(editingResource.id, payload);
        toast({
          title: "Kaynak guncellendi",
          description: `"${data.title}" basariyla guncellendi.`,
        });
      } else {
        await addItem(payload);
        toast({
          title: "Kaynak eklendi",
          description: `"${data.title}" basariyla eklendi.`,
        });
      }
    } catch {
      toast({
        title: "Hata",
        description: "Islem basarisiz.",
        variant: "destructive",
      });
    }
    setDialogOpen(false);
    setEditingResource(null);
  };

  if (resourcesLoading) {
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
            <BookOpen className="h-6 w-6" />
            Pansiyoner Kaynaklari
          </h1>
          <p className="text-muted-foreground mt-1">
            Pansiyoner at sahipleri icin calisma programi notlari, videolar ve
            kilavuzlar
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Kaynak
          </Button>
        </motion.div>
      </div>

      {/* Type Filter Chips */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant={typeFilter === "ALL" ? "default" : "outline"}
          size="sm"
          className="rounded-full"
          onClick={() => setTypeFilter("ALL")}
        >
          Tumu
        </Button>
        {BOARDER_RESOURCE_TYPES.map((type) => {
          const Icon = TYPE_ICONS[type];
          return (
            <Button
              key={type}
              variant={typeFilter === type ? "default" : "outline"}
              size="sm"
              className="rounded-full"
              onClick={() => setTypeFilter(type)}
            >
              <Icon className="mr-1.5 h-3.5 w-3.5" />
              {BOARDER_RESOURCE_TYPE_LABELS[type]}
            </Button>
          );
        })}
      </div>

      {/* Resource Cards */}
      {filteredResources.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Kaynak bulunamadi"
          description={
            typeFilter !== "ALL"
              ? "Bu turde kaynak bulunmuyor."
              : "Henuz hic pansiyoner kaynagi eklenmemis. Ilk kaynagi olusturmak icin butona tiklayin."
          }
          action={
            typeFilter === "ALL"
              ? { label: "Yeni Kaynak", onClick: handleCreate }
              : undefined
          }
        />
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filteredResources.map((resource) => {
              const Icon = TYPE_ICONS[resource.type];
              return (
                <motion.div
                  key={resource.id}
                  variants={itemVariants}
                  layout
                  exit={{ opacity: 0, scale: 0.95 }}
                >
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardContent className="p-4 flex h-full flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                              TYPE_ICON_BG[resource.type]
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="font-semibold truncate">
                              {resource.title}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                              {toSafeDate(resource.createdAt).toLocaleDateString(
                                "tr-TR"
                              )}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleEdit(resource)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDeleteClick(resource)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant="outline"
                          className={cn(TYPE_BADGE_COLORS[resource.type])}
                        >
                          {BOARDER_RESOURCE_TYPE_LABELS[resource.type]}
                        </Badge>
                        <Badge variant="secondary">
                          {resource.horseName || "Tum Pansiyonerler"}
                        </Badge>
                      </div>

                      {resource.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {resource.description}
                        </p>
                      )}

                      {resource.type === "note" && resource.content && (
                        <p className="text-sm rounded-md bg-muted/50 p-2 line-clamp-3 whitespace-pre-line">
                          {resource.content}
                        </p>
                      )}

                      {resource.type !== "note" && resource.url && (
                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-auto inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {resource.type === "video"
                            ? "Videoyu Ac"
                            : "Kilavuzu Ac"}
                        </a>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingResource ? "Kaynagi Duzenle" : "Yeni Kaynak"}
            </DialogTitle>
            <DialogDescription>
              {editingResource
                ? "Kaynak bilgilerini guncelleyin."
                : "Pansiyoner at sahipleri icin yeni bir kaynak olusturun."}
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
                    <FormLabel>Baslik</FormLabel>
                    <FormControl>
                      <Input placeholder="Kaynak basligi" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Type */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tur</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Tur secin" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {BOARDER_RESOURCE_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {BOARDER_RESOURCE_TYPE_LABELS[type]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Description */}
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Aciklama (opsiyonel)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Kisa aciklama..."
                        className="min-h-[60px] resize-y"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* URL (video / guide) */}
              {(watchedType === "video" || watchedType === "guide") && (
                <FormField
                  control={form.control}
                  name="url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {watchedType === "video"
                          ? "Video Linki"
                          : "Kilavuz Linki"}
                      </FormLabel>
                      <FormControl>
                        <Input
                          placeholder={
                            watchedType === "video"
                              ? "https://www.youtube.com/watch?v=..."
                              : "https://..."
                          }
                          {...field}
                        />
                      </FormControl>
                      {watchedType === "video" && (
                        <p className="text-xs text-muted-foreground">
                          YouTube video linki ekleyebilirsiniz.
                        </p>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Content (note) */}
              {watchedType === "note" && (
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Not Icerigi</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Calisma programi notunu yazin..."
                          className="min-h-[120px] resize-y"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Horse targeting */}
              <FormField
                control={form.control}
                name="horseId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hedef At (opsiyonel)</FormLabel>
                    <Select
                      value={field.value || ALL_HORSES}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Tum pansiyonerler" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value={ALL_HORSES}>
                          Tum pansiyonerler
                        </SelectItem>
                        {boarderHorses.map((horse) => (
                          <SelectItem key={horse.id} value={horse.id}>
                            {horse.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Belirli bir at secilirse kaynak sadece o atin sahibine
                      gosterilir.
                    </p>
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
                  Iptal
                </Button>
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button type="submit">
                    {editingResource ? "Guncelle" : "Kaydet"}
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
        title="Kaynagi Sil"
        description={`"${deletingResource?.title}" baslikli kaynagi silmek istediginizden emin misiniz? Bu islem geri alinamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="Iptal"
        variant="destructive"
      />
    </motion.div>
  );
}
