"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { type ColumnDef } from "@tanstack/react-table";
import {
  Hexagon,
  Plus,
  Eye,
  Pencil,
  Trash2,
  MoreHorizontal,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable } from "@/components/shared/data-table";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useToast } from "@/components/ui/use-toast";
import { HorseFormDialog, type HorseFormData } from "@/components/horses/horse-form-dialog";
import { cn } from "@/lib/utils";
import {
  HORSE_GENDER_LABELS,
  RIDER_LEVEL_LABELS,
} from "@benimkulubum/shared";
import type { Horse, HorseGender, RiderLevel } from "@benimkulubum/shared";
import { DEFAULT_APPOINTMENT_SETTINGS } from "@benimkulubum/shared";
import { useHorses, useClubMutation } from "@/lib/hooks/use-club-data";

// ---- Types ----

interface HorseRow {
  id: string;
  name: string;
  breed: string;
  age: number;
  gender: HorseGender;
  color: string;
  level: RiderLevel;
  isClubOwned: boolean;
  photoURL?: string;
  microchipNumber?: string;
  height?: number;
  weight?: number;
  maxDailyLessons: number;
  maxDailyWorkMinutes: number;
  notes?: string;
  isActive: boolean;
  isAvailableForRental?: boolean;
  rentalPricePerHour?: number;
  rentalNotes?: string;
}

// ---- Helper: Map Firestore document to HorseRow ----

function mapFirestoreToHorseRow(doc: Record<string, unknown>): HorseRow {
  // photoURL: ilk fotoğrafı al veya doğrudan photoURL alanını kullan
  const photoUrls = doc.photoUrls as string[] | undefined;
  const photoURL = (doc.photoURL as string) || (photoUrls && photoUrls.length > 0 ? photoUrls[0] : undefined);

  return {
    id: doc.id as string,
    name: (doc.name as string) || "",
    breed: (doc.breed as string) || "",
    age: typeof doc.age === "number" ? doc.age : 0,
    gender: (doc.gender as HorseGender) || "gelding",
    color: (doc.color as string) || "",
    level: (doc.level as RiderLevel) || "BEGINNER",
    isClubOwned: doc.isClubOwned === true,
    photoURL,
    microchipNumber: (doc.chipNumber as string) || (doc.microchipNumber as string) || undefined,
    height: typeof doc.height === "number" ? doc.height : undefined,
    weight: typeof doc.weight === "number" ? doc.weight : undefined,
    maxDailyLessons: typeof doc.maxDailyLessons === "number" ? doc.maxDailyLessons : DEFAULT_APPOINTMENT_SETTINGS.defaultMaxDailyLessons,
    maxDailyWorkMinutes: typeof doc.maxDailyWorkMinutes === "number" ? doc.maxDailyWorkMinutes : DEFAULT_APPOINTMENT_SETTINGS.defaultMaxDailyWorkMinutes,
    notes: (doc.notes as string) || undefined,
    isActive: doc.isActive !== false,
    isAvailableForRental: doc.isAvailableForRental === true,
    rentalPricePerHour: typeof doc.rentalPricePerHour === "number" ? doc.rentalPricePerHour : undefined,
    rentalNotes: (doc.rentalNotes as string) || undefined,
  };
}

// ---- Level Badge Color Map ----

const levelBadgeColors: Record<RiderLevel, string> = {
  BEGINNER: "bg-green-100 text-green-800 border-green-200",
  INTERMEDIATE: "bg-blue-100 text-blue-800 border-blue-200",
  ADVANCED: "bg-purple-100 text-purple-800 border-purple-200",
};

export default function AdminHorsesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { data: firestoreHorses, loading, error } = useHorses();
  const { addItem: addHorse, updateItem: updateHorse, removeItem: deleteHorse } = useClubMutation("horses");

  const [localHorses, setLocalHorses] = useState<HorseRow[]>([]);
  const [localInited, setLocalInited] = useState(false);

  // Map Firestore data to HorseRow format
  const horses = useMemo(() => {
    if (loading) return localHorses;
    const mapped = firestoreHorses.map(mapFirestoreToHorseRow);
    if (!localInited && mapped.length > 0) {
      setLocalHorses(mapped);
      setLocalInited(true);
    }
    return mapped;
  }, [firestoreHorses, loading, localHorses, localInited]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingHorse, setEditingHorse] = useState<HorseRow | null>(null);
  const [deletingHorse, setDeletingHorse] = useState<HorseRow | null>(null);
  const [levelFilter, setLevelFilter] = useState<string>("ALL");
  const [ownershipFilter, setOwnershipFilter] = useState<string>("ALL");

  // Filter horses
  const filteredHorses = useMemo(() => {
    let result = horses;
    if (levelFilter !== "ALL") {
      result = result.filter((h) => h.level === levelFilter);
    }
    if (ownershipFilter === "CLUB") {
      result = result.filter((h) => h.isClubOwned);
    } else if (ownershipFilter === "BOARDER") {
      result = result.filter((h) => !h.isClubOwned);
    }
    return result;
  }, [horses, levelFilter, ownershipFilter]);

  // Create dialog
  const handleCreate = () => {
    setEditingHorse(null);
    setDialogOpen(true);
  };

  // Edit dialog
  const handleEdit = (horse: HorseRow) => {
    setEditingHorse(horse);
    setDialogOpen(true);
  };

  // Navigate to detail
  const handleDetail = (horse: HorseRow) => {
    router.push(`/admin/horses/${horse.id}`);
  };

  // Delete click
  const handleDeleteClick = (horse: HorseRow) => {
    setDeletingHorse(horse);
    setDeleteDialogOpen(true);
  };

  // Confirm delete
  const handleDeleteConfirm = async () => {
    if (!deletingHorse) return;
    try {
      await deleteHorse(deletingHorse.id);
      toast({
        title: "At silindi",
        description: `${deletingHorse.name} başarıyla silindi.`,
      });
      setDeleteDialogOpen(false);
      setDeletingHorse(null);
    } catch (error) {
      console.error("At silme hatası:", error);
      toast({
        title: "Hata",
        description: "Silme işlemi sırasında bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  // Form submit
  const handleFormSubmit = async (data: HorseFormData) => {
    try {
      if (editingHorse) {
        await updateHorse(editingHorse.id, { ...data });
        toast({
          title: "At güncellendi",
          description: `${data.name} başarıyla güncellendi.`,
        });
      } else {
        await addHorse({ ...data });
        toast({
          title: "At eklendi",
          description: `${data.name} başarıyla eklendi.`,
        });
      }
      setDialogOpen(false);
      setEditingHorse(null);
    } catch (error) {
      console.error("At kaydetme hatası:", error);
      toast({
        title: "Hata",
        description: "İşlem sırasında bir hata oluştu.",
        variant: "destructive",
      });
    }
  };

  // Table columns
  const columns: ColumnDef<HorseRow>[] = [
    {
      accessorKey: "photoURL",
      header: "Fotoğraf",
      cell: ({ row }) => {
        const horse = row.original;
        const initials = horse.name.substring(0, 2).toUpperCase();
        return (
          <Avatar className="h-9 w-9">
            {horse.photoURL && <AvatarImage src={horse.photoURL} alt={horse.name} />}
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
        );
      },
    },
    {
      accessorKey: "name",
      header: "Ad",
      cell: ({ row }) => (
        <span className="font-semibold">{row.original.name}</span>
      ),
    },
    {
      accessorKey: "breed",
      header: "Irk",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.breed}</span>
      ),
    },
    {
      accessorKey: "age",
      header: "Yaş",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.age}</span>
      ),
    },
    {
      accessorKey: "gender",
      header: "Cinsiyet",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {HORSE_GENDER_LABELS[row.original.gender]}
        </span>
      ),
    },
    {
      accessorKey: "level",
      header: "Seviye",
      cell: ({ row }) => {
        const level = row.original.level;
        return (
          <Badge
            variant="outline"
            className={cn("font-medium", levelBadgeColors[level])}
          >
            {RIDER_LEVEL_LABELS[level]}
          </Badge>
        );
      },
    },
    {
      accessorKey: "isClubOwned",
      header: "Sahiplik",
      cell: ({ row }) => {
        const isClub = row.original.isClubOwned;
        return (
          <Badge
            variant="outline"
            className={cn(
              "font-medium",
              isClub
                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                : "bg-orange-100 text-orange-800 border-orange-200"
            )}
          >
            {isClub ? "Kulüp" : "Pansiyon"}
          </Badge>
        );
      },
    },
    {
      id: "actions",
      header: "İşlemler",
      cell: ({ row }) => {
        const horse = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleDetail(horse)}>
                <Eye className="mr-2 h-4 w-4" />
                Detay
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleEdit(horse)}>
                <Pencil className="mr-2 h-4 w-4" />
                Düzenle
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleDeleteClick(horse)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Sil
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <LoadingSkeleton variant="table" count={8} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <AlertCircle className="h-16 w-16 text-destructive/50 mb-4" />
          <h3 className="text-lg font-semibold">Veri yüklenirken hata oluştu</h3>
          <p className="text-sm text-muted-foreground mt-2 max-w-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (horses.length === 0 && levelFilter === "ALL" && ownershipFilter === "ALL") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 space-y-6"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Hexagon className="h-6 w-6" />
              At Yönetimi
            </h1>
            <p className="text-muted-foreground mt-1">
              Kulüp atlarını yönetin, bilgilerini düzenleyin
            </p>
          </div>
          <motion.div whileTap={{ scale: 0.95 }}>
            <Button onClick={handleCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Yeni At Ekle
            </Button>
          </motion.div>
        </div>

        <EmptyState
          icon={Hexagon}
          title="Henüz At Eklenmemiş"
          description="Kulübünüze ait atlar burada görüntülenecektir. Yeni bir at ekleyerek başlayabilirsiniz."
          action={{
            label: "Yeni At Ekle",
            onClick: handleCreate,
          }}
        />

        <HorseFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          horse={undefined}
          onSubmit={handleFormSubmit}
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Hexagon className="h-6 w-6" />
            At Yönetimi
          </h1>
          <p className="text-muted-foreground mt-1">
            Kulüp atlarını yönetin, bilgilerini düzenleyin
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni At Ekle
          </Button>
        </motion.div>
      </div>

      {/* Data Table */}
      {filteredHorses.length === 0 && (levelFilter !== "ALL" || ownershipFilter !== "ALL") ? (
        <EmptyState
          icon={Hexagon}
          title="At Bulunamadı"
          description="Seçilen filtrelere uygun at bulunamadı."
          action={{
            label: "Filtreleri Temizle",
            onClick: () => {
              setLevelFilter("ALL");
              setOwnershipFilter("ALL");
            },
          }}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredHorses}
          searchKey="name"
          searchPlaceholder="At adı ile ara..."
          filterComponent={
            <div className="flex items-center gap-2">
              <Select value={levelFilter} onValueChange={setLevelFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Seviye" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tümü</SelectItem>
                  <SelectItem value="BEGINNER">Başlangıç</SelectItem>
                  <SelectItem value="INTERMEDIATE">Orta</SelectItem>
                  <SelectItem value="ADVANCED">İleri</SelectItem>
                </SelectContent>
              </Select>
              <Select value={ownershipFilter} onValueChange={setOwnershipFilter}>
                <SelectTrigger className="w-[140px]">
                  <SelectValue placeholder="Sahiplik" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tümü</SelectItem>
                  <SelectItem value="CLUB">Kulüp Atı</SelectItem>
                  <SelectItem value="BOARDER">Pansiyon</SelectItem>
                </SelectContent>
              </Select>
            </div>
          }
        />
      )}

      {/* Create/Edit Dialog */}
      <HorseFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        horse={
          editingHorse
            ? ({
                ...editingHorse,
                clubId: "club1",
                createdAt: new Date(),
                isActive: true,
                maxDailyLessons: editingHorse.maxDailyLessons,
                maxDailyWorkMinutes: editingHorse.maxDailyWorkMinutes,
              } as Horse)
            : undefined
        }
        onSubmit={handleFormSubmit}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Atı Sil"
        description={`${deletingHorse?.name} adlı atı silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="İptal"
        variant="destructive"
      />
    </motion.div>
  );
}
