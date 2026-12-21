"use client";

import { useState, useMemo, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  Plus,
  Save,
  UserPlus,
  X,
  Trash2,
  Loader2,
} from "lucide-react";
import { useCompetitions, useCompetitionEntries, useHorses, useClubUsers, useClubMutation } from "@/lib/hooks/use-club-data";
import { useUserMap, useHorseMap } from "@/lib/hooks/use-entity-maps";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/use-toast";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { CompetitionCard } from "@/components/competitions/competition-card";
import { ResultEntryDialog } from "@/components/competitions/result-entry-dialog";
import { cn } from "@/lib/utils";
import type { Competition, CompetitionEntry, CompetitionType } from "@benimkulubum/shared";
import {
  COMPETITION_TYPE_LABELS,
  COMPETITION_TYPES,
} from "@benimkulubum/shared";

// Local extended type with resolved names
type CompetitionEntryWithNames = CompetitionEntry & {
  competitionName: string;
  riderName: string;
  horseName: string;
};

// ============================================================================
// Firestore timestamp helper
// ============================================================================

function toDate(val: unknown): Date {
  if (!val) return new Date();
  if (val instanceof Date) return val;
  if (typeof val === "object" && val !== null && "toDate" in val) {
    return (val as { toDate: () => Date }).toDate();
  }
  return new Date(val as string | number);
}

// ============================================================================
// Competition Form Schema
// ============================================================================

const competitionFormSchema = z.object({
  name: z.string().min(3, "Yaris adi en az 3 karakter olmalidir"),
  startDate: z.string().min(1, "Tarih zorunludur"),
  location: z.string().min(2, "Konum en az 2 karakter olmalidir"),
  type: z.enum(["showjumping", "dressage", "endurance", "eventing"] as const),
  description: z.string().optional(),
});

type CompetitionFormData = z.infer<typeof competitionFormSchema>;

// ============================================================================
// Stagger animation variants
// ============================================================================

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const fieldVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.3, ease: "easeOut" },
  }),
};

// ============================================================================
// Component
// ============================================================================

export default function AdminCompetitionsPage() {
  const { toast } = useToast();

  // ---- Firestore data hooks ----
  const { data: rawCompetitions, loading: competitionsLoading } = useCompetitions();
  const { data: rawEntries } = useCompetitionEntries();
  const { data: rawHorses } = useHorses();
  const { data: rawUsers } = useClubUsers();
  const { addItem: addCompetition, updateItem: updateCompetition, removeItem: removeCompetition } = useClubMutation("competitions");
  const { addItem: addEntry, updateItem: updateEntry, removeItem: removeEntry } = useClubMutation("competitionEntries");

  // ---- Lookup maps (shared hooks) ----
  const userMapObj = useUserMap();
  const horseMapObj = useHorseMap();

  // Convert to Map<string,string> for backward compat with existing code
  const riderMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const [id, name] of Object.entries(userMapObj)) map.set(id, name);
    return map;
  }, [userMapObj]);

  const horseMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const [id, name] of Object.entries(horseMapObj)) map.set(id, name);
    return map;
  }, [horseMapObj]);

  // ---- Transform Firestore data into typed objects ----
  const competitions = useMemo<Competition[]>(
    () =>
      rawCompetitions.map((c) => ({
        id: c.id as string,
        clubId: (c.clubId as string) || "",
        name: (c.name as string) || "",
        type: (c.type as CompetitionType) || "showjumping",
        location: (c.location as string) || "",
        startDate: toDate(c.startDate),
        endDate: c.endDate ? toDate(c.endDate) : undefined,
        organizer: (c.organizer as string) || undefined,
        description: (c.description as string) || undefined,
        isActive: c.isActive !== false,
        createdAt: toDate(c.createdAt),
      })),
    [rawCompetitions]
  );

  const entries = useMemo<CompetitionEntryWithNames[]>(
    () =>
      rawEntries.map((e) => ({
        id: e.id as string,
        clubId: (e.clubId as string) || "",
        competitionId: (e.competitionId as string) || "",
        competitionName: competitions.find((c) => c.id === (e.competitionId as string))?.name || "",
        riderId: (e.riderId as string) || "",
        riderName: riderMap.get((e.riderId as string) || "") || "Bilinmeyen Binici",
        horseId: (e.horseId as string) || "",
        horseName: horseMap.get((e.horseId as string) || "") || "Bilinmeyen At",
        category: (e.category as string) || undefined,
        startNumber: (e.startNumber as number) || undefined,
        result: (e.result as string) || undefined,
        ranking: (e.ranking as number) || undefined,
        score: (e.score as number) || undefined,
        penalties: (e.penalties as number) || undefined,
        notes: (e.notes as string) || undefined,
        isWithdrawn: (e.isWithdrawn as boolean) || false,
        createdAt: toDate(e.createdAt),
      })),
    [rawEntries, riderMap, horseMap, competitions]
  );

  // ---- Rider / Horse lists for Select dropdowns ----
  const riders = useMemo(
    () => rawUsers.map((u) => ({ id: u.id as string, name: (u.displayName as string) || (u.email as string) || "Bilinmeyen" })),
    [rawUsers]
  );

  const horses = useMemo(
    () => rawHorses.map((h) => ({ id: h.id as string, name: (h.name as string) || "Bilinmeyen" })),
    [rawHorses]
  );

  // Dialog states
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [editingCompetition, setEditingCompetition] = useState<Competition | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingCompetition, setDeletingCompetition] = useState<Competition | null>(null);
  const [participantDialogOpen, setParticipantDialogOpen] = useState(false);
  const [participantCompetition, setParticipantCompetition] = useState<Competition | null>(null);
  const [resultDialogOpen, setResultDialogOpen] = useState(false);
  const [resultCompetition, setResultCompetition] = useState<Competition | null>(null);

  // Participant form state
  const [selectedRiderId, setSelectedRiderId] = useState("");
  const [selectedHorseId, setSelectedHorseId] = useState("");

  const now = useMemo(() => new Date(), []);

  // Split competitions by date
  const upcomingCompetitions = useMemo(
    () =>
      competitions
        .filter((c) => new Date(c.startDate) >= now)
        .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()),
    [competitions, now]
  );

  const pastCompetitions = useMemo(
    () =>
      competitions
        .filter((c) => new Date(c.startDate) < now)
        .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()),
    [competitions, now]
  );

  // React hook form
  const form = useForm<CompetitionFormData>({
    resolver: zodResolver(competitionFormSchema),
    defaultValues: {
      name: "",
      startDate: "",
      location: "",
      type: "showjumping",
      description: "",
    },
  });

  // Reset form when dialog opens
  useEffect(() => {
    if (formDialogOpen) {
      if (editingCompetition) {
        form.reset({
          name: editingCompetition.name,
          startDate: new Date(editingCompetition.startDate).toISOString().split("T")[0],
          location: editingCompetition.location,
          type: editingCompetition.type,
          description: editingCompetition.description ?? "",
        });
      } else {
        form.reset({
          name: "",
          startDate: "",
          location: "",
          type: "showjumping",
          description: "",
        });
      }
    }
  }, [formDialogOpen, editingCompetition, form]);

  // Get entries for a specific competition
  const getEntries = (compId: string) => entries.filter((e) => e.competitionId === compId);

  // ---- Handlers ----

  const handleCreate = () => {
    setEditingCompetition(null);
    setFormDialogOpen(true);
  };

  const handleEdit = (comp: Competition) => {
    setEditingCompetition(comp);
    setFormDialogOpen(true);
  };

  const handleDeleteClick = (comp: Competition) => {
    setDeletingCompetition(comp);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingCompetition) return;
    try {
      // Remove all entries for this competition
      const relatedEntries = entries.filter((e) => e.competitionId === deletingCompetition.id);
      await Promise.all(relatedEntries.map((e) => removeEntry(e.id)));
      // Remove the competition itself
      await removeCompetition(deletingCompetition.id);
      toast({
        title: "Yaris silindi",
        description: `${deletingCompetition.name} basariyla silindi.`,
      });
    } catch (err) {
      console.error("Yaris silinirken hata:", err);
      toast({ title: "Hata", description: "Yaris silinirken bir hata olustu.", variant: "destructive" });
    }
    setDeleteDialogOpen(false);
    setDeletingCompetition(null);
  };

  const handleFormSubmit = async (data: CompetitionFormData) => {
    try {
      if (editingCompetition) {
        await updateCompetition(editingCompetition.id, {
          name: data.name,
          startDate: new Date(data.startDate),
          location: data.location,
          type: data.type,
          description: data.description || "",
        });
        toast({
          title: "Yaris guncellendi",
          description: `${data.name} basariyla guncellendi.`,
        });
      } else {
        await addCompetition({
          name: data.name,
          startDate: new Date(data.startDate),
          location: data.location,
          type: data.type,
          description: data.description || "",
          isActive: true,
        });
        toast({
          title: "Yaris eklendi",
          description: `${data.name} basariyla eklendi.`,
        });
      }
    } catch (err) {
      console.error("Yaris kaydedilirken hata:", err);
      toast({ title: "Hata", description: "Yaris kaydedilirken bir hata olustu.", variant: "destructive" });
    }
    setFormDialogOpen(false);
    setEditingCompetition(null);
  };

  const handleAddParticipant = (comp: Competition) => {
    setParticipantCompetition(comp);
    setSelectedRiderId("");
    setSelectedHorseId("");
    setParticipantDialogOpen(true);
  };

  const handleAddEntry = async () => {
    if (!participantCompetition || !selectedRiderId || !selectedHorseId) return;

    const riderName = riderMap.get(selectedRiderId) || "Bilinmeyen Binici";
    const horseName = horseMap.get(selectedHorseId) || "Bilinmeyen At";

    // Check duplicate
    const exists = entries.some(
      (e) =>
        e.competitionId === participantCompetition.id &&
        e.riderId === selectedRiderId &&
        e.horseId === selectedHorseId
    );
    if (exists) {
      toast({
        title: "Katilimci zaten ekli",
        description: `${riderName} - ${horseName} bu yarisa zaten kayitli.`,
        variant: "destructive",
      });
      return;
    }

    try {
      await addEntry({
        competitionId: participantCompetition.id,
        riderId: selectedRiderId,
        horseId: selectedHorseId,
        isWithdrawn: false,
      });
      setSelectedRiderId("");
      setSelectedHorseId("");
      toast({
        title: "Katilimci eklendi",
        description: `${riderName} - ${horseName} yarisa eklendi.`,
      });
    } catch (err) {
      console.error("Katilimci eklenirken hata:", err);
      toast({ title: "Hata", description: "Katilimci eklenirken bir hata olustu.", variant: "destructive" });
    }
  };

  const handleRemoveEntry = async (entryId: string) => {
    try {
      await removeEntry(entryId);
      toast({ title: "Katilimci cikarildi" });
    } catch (err) {
      console.error("Katilimci cikarilirken hata:", err);
      toast({ title: "Hata", description: "Katilimci cikarilirken bir hata olustu.", variant: "destructive" });
    }
  };

  const handleEnterResults = (comp: Competition) => {
    setResultCompetition(comp);
    setResultDialogOpen(true);
  };

  const handleResultSubmit = async (results: Array<{
    entryId: string;
    ranking: number | undefined;
    score: number | undefined;
    time: string;
    result: string;
  }>) => {
    try {
      await Promise.all(
        results.map((r) => {
          const existingEntry = entries.find((e) => e.id === r.entryId);
          return updateEntry(r.entryId, {
            ranking: r.ranking ?? null,
            score: r.score ?? null,
            notes: r.time || existingEntry?.notes || "",
            result: r.result || existingEntry?.result || "",
          });
        })
      );
      toast({
        title: "Sonuclar kaydedildi",
        description: "Yaris sonuclari basariyla guncellendi.",
      });
    } catch (err) {
      console.error("Sonuclar kaydedilirken hata:", err);
      toast({ title: "Hata", description: "Sonuclar kaydedilirken bir hata olustu.", variant: "destructive" });
    }
  };

  // ---- Participant dialog entries ----
  const participantEntries = participantCompetition
    ? getEntries(participantCompetition.id)
    : [];

  // ---- Loading state ----
  if (competitionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-6 space-y-6"
    >
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Trophy className="h-6 w-6" />
            Yaris Yonetimi
          </h1>
          <p className="text-muted-foreground mt-1">
            Yarislari yonetin, katilimcilari ekleyin ve sonuclari girin
          </p>
        </div>
        <motion.div whileTap={{ scale: 0.95 }}>
          <Button onClick={handleCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Yeni Yaris Ekle
          </Button>
        </motion.div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="upcoming" className="w-full">
        <TabsList>
          <TabsTrigger value="upcoming">
            Yaklasan Yarislar ({upcomingCompetitions.length})
          </TabsTrigger>
          <TabsTrigger value="past">
            Gecmis Yarislar ({pastCompetitions.length})
          </TabsTrigger>
        </TabsList>

        {/* Upcoming competitions */}
        <TabsContent value="upcoming">
          {upcomingCompetitions.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Yaklasan Yaris Yok"
              description="Henuz planlanmis bir yaris bulunmuyor."
              action={{ label: "Yaris Ekle", onClick: handleCreate }}
            />
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4"
            >
              {upcomingCompetitions.map((comp) => (
                <motion.div key={comp.id} variants={itemVariants}>
                  <CompetitionCard
                    competition={comp}
                    entries={getEntries(comp.id)}
                    isPast={false}
                    onEdit={handleEdit}
                    onDelete={handleDeleteClick}
                    onAddParticipant={handleAddParticipant}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </TabsContent>

        {/* Past competitions */}
        <TabsContent value="past">
          {pastCompetitions.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Gecmis Yaris Yok"
              description="Henuz tamamlanmis bir yaris bulunmuyor."
            />
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4"
            >
              {pastCompetitions.map((comp) => (
                <motion.div key={comp.id} variants={itemVariants}>
                  <CompetitionCard
                    competition={comp}
                    entries={getEntries(comp.id)}
                    isPast={true}
                    onEdit={handleEdit}
                    onDelete={handleDeleteClick}
                    onEnterResults={handleEnterResults}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </TabsContent>
      </Tabs>

      {/* ================================================================ */}
      {/* Competition form dialog (Create / Edit)                         */}
      {/* ================================================================ */}
      <Dialog open={formDialogOpen} onOpenChange={setFormDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCompetition ? "Yarisi Duzenle" : "Yeni Yaris Ekle"}
            </DialogTitle>
            <DialogDescription>
              {editingCompetition
                ? "Yaris bilgilerini guncellemek icin formu duzenleyin."
                : "Yeni bir yaris eklemek icin asagidaki formu doldurun."}
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-5">
              <motion.div
                custom={0}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Yaris Adi *</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: Istanbul Engel Atlama Kupasi" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={1}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-2 gap-4"
              >
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tarih *</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tur *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Tur seciniz" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {COMPETITION_TYPES.map((t) => (
                            <SelectItem key={t} value={t}>
                              {COMPETITION_TYPE_LABELS[t]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={2}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
              >
                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Konum *</FormLabel>
                      <FormControl>
                        <Input placeholder="Orn: Istanbul Hipodrom" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <motion.div
                custom={3}
                variants={fieldVariants}
                initial="hidden"
                animate="visible"
              >
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Aciklama</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Yaris hakkinda ek bilgiler..."
                          rows={3}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </motion.div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormDialogOpen(false)}
                >
                  Iptal
                </Button>
                <motion.div whileTap={{ scale: 0.95 }}>
                  <Button type="submit">
                    <Save className="mr-2 h-4 w-4" />
                    Kaydet
                  </Button>
                </motion.div>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* ================================================================ */}
      {/* Participant entry dialog                                        */}
      {/* ================================================================ */}
      <Dialog open={participantDialogOpen} onOpenChange={setParticipantDialogOpen}>
        <DialogContent className="max-w-[calc(100vw-2rem)] sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              Katilimci Ekle
            </DialogTitle>
            <DialogDescription>
              {participantCompetition?.name} yarisina katilimci ekleyin.
            </DialogDescription>
          </DialogHeader>

          {/* Competition info */}
          {participantCompetition && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-lg bg-muted/50 p-3 text-sm"
            >
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span className="font-semibold">{participantCompetition.name}</span>
                <span className="text-muted-foreground">
                  {new Date(participantCompetition.startDate).toLocaleDateString("tr-TR")}
                </span>
                <span className="text-muted-foreground">{participantCompetition.location}</span>
              </div>
            </motion.div>
          )}

          {/* Add form */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Binici Secimi</label>
                <Select value={selectedRiderId} onValueChange={setSelectedRiderId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Binici seciniz" />
                  </SelectTrigger>
                  <SelectContent>
                    {riders.map((r) => (
                      <SelectItem key={r.id} value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">At Secimi</label>
                <Select value={selectedHorseId} onValueChange={setSelectedHorseId}>
                  <SelectTrigger>
                    <SelectValue placeholder="At seciniz" />
                  </SelectTrigger>
                  <SelectContent>
                    {horses.map((h) => (
                      <SelectItem key={h.id} value={h.id}>
                        {h.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <motion.div whileTap={{ scale: 0.95 }}>
              <Button
                onClick={handleAddEntry}
                disabled={!selectedRiderId || !selectedHorseId}
                className="w-full"
              >
                <Plus className="mr-2 h-4 w-4" />
                Ekle
              </Button>
            </motion.div>

            <Separator />

            {/* Current participants */}
            <div>
              <h4 className="text-sm font-medium mb-2">
                Mevcut Katilimcilar ({participantEntries.length})
              </h4>
              {participantEntries.length === 0 ? (
                <p className="text-sm text-muted-foreground italic py-4 text-center">
                  Henuz katilimci eklenmemis
                </p>
              ) : (
                <div className="space-y-2 max-h-[300px] overflow-y-auto">
                  <AnimatePresence>
                    {participantEntries.map((entry, idx) => (
                      <motion.div
                        key={entry.id}
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20, height: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        className="flex items-center justify-between rounded-md border p-2.5 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-medium">{entry.riderName}</span>
                          <span className="text-muted-foreground">-</span>
                          <span className="text-muted-foreground">{entry.horseName}</span>
                        </div>
                        <motion.div whileTap={{ scale: 0.9 }}>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveEntry(entry.id)}
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </motion.div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setParticipantDialogOpen(false)}>
              Kapat
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================================================================ */}
      {/* Result entry dialog                                             */}
      {/* ================================================================ */}
      <ResultEntryDialog
        open={resultDialogOpen}
        onOpenChange={setResultDialogOpen}
        competition={resultCompetition}
        entries={resultCompetition ? getEntries(resultCompetition.id) : []}
        onSubmit={handleResultSubmit}
      />

      {/* ================================================================ */}
      {/* Delete confirmation dialog                                      */}
      {/* ================================================================ */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Yarisi Sil"
        description={`${deletingCompetition?.name} adli yarisi silmek istediginizden emin misiniz? Tum katilimci kayitlari da silinecektir. Bu islem geri alinamaz.`}
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="Iptal"
        variant="destructive"
      />
    </motion.div>
  );
}
