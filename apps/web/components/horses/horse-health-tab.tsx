"use client";

import { useState, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { HealthTimeline } from "@/components/horses/health-timeline";
import {
  HealthRecordFormDialog,
  type HealthRecordFormData,
} from "@/components/horses/health-record-form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useToast } from "@/hooks/use-toast";
import { useHealthRecords, useClubMutation } from "@/lib/hooks/use-club-data";
import { useAuth } from "@/lib/auth-context";
import type { HealthRecord } from "@benimkulubum/shared";

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface HorseHealthTabProps {
  horseId: string;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function HorseHealthTab({ horseId }: HorseHealthTabProps) {
  const { toast } = useToast();
  const { user, userData } = useAuth();
  const { data: rawRecords, loading: recordsLoading } = useHealthRecords();
  const { addItem: addRecord, updateItem: updateRecord, removeItem: deleteRecord } = useClubMutation("healthRecords");
  const [localRecords, setLocalRecords] = useState<HealthRecord[]>([]);

  // Build records from Firestore, filtered by horseId
  const records = useMemo(() => {
    const firestoreRecords = rawRecords
      .filter((r) => (r.horseId as string) === horseId)
      .map((r) => ({
        id: r.id as string,
        clubId: (r.clubId as string) ?? "",
        horseId: r.horseId as string,
        type: (r.type as string) ?? "vet_visit",
        date: r.date ? ((r.date as any).toDate?.() ?? new Date(r.date as string)) : new Date(),
        title: (r.title as string) ?? "",
        description: (r.description as string) ?? undefined,
        veterinarian: (r.veterinarian as string) ?? undefined,
        clinic: (r.clinic as string) ?? undefined,
        cost: (r.cost as number) ?? undefined,
        nextDueDate: r.nextDueDate ? ((r.nextDueDate as any).toDate?.() ?? new Date(r.nextDueDate as string)) : undefined,
        attachments: (r.attachments as string[]) ?? [],
        recordedBy: (r.recordedBy as string) ?? "",
        createdAt: r.createdAt ? ((r.createdAt as any).toDate?.() ?? new Date(r.createdAt as string)) : new Date(),
      } as HealthRecord));
    return firestoreRecords.length > 0 ? firestoreRecords : localRecords;
  }, [rawRecords, horseId, localRecords]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<HealthRecord | undefined>(
    undefined
  );
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingRecordId, setDeletingRecordId] = useState<string | null>(null);

  // -- Add --
  const handleAddRecord = useCallback(() => {
    setEditingRecord(undefined);
    setFormOpen(true);
  }, []);

  // -- Edit --
  const handleEditRecord = useCallback((record: HealthRecord) => {
    setEditingRecord(record);
    setFormOpen(true);
  }, []);

  // -- Delete request --
  const handleDeleteRequest = useCallback((id: string) => {
    setDeletingRecordId(id);
    setDeleteConfirmOpen(true);
  }, []);

  // -- Delete confirm --
  const handleDeleteConfirm = useCallback(async () => {
    if (!deletingRecordId) return;
    setLocalRecords((prev) => prev.filter((r) => r.id !== deletingRecordId));
    setDeleteConfirmOpen(false);
    setDeletingRecordId(null);
    toast({
      title: "Kayit silindi",
      description: "Saglik kaydi basariyla silindi.",
    });
    try {
      await deleteRecord(deletingRecordId);
    } catch (err) {
      console.error("Health record delete error:", err);
    }
  }, [deletingRecordId, toast, deleteRecord]);

  // -- Form submit --
  const handleFormSubmit = useCallback(
    async (data: HealthRecordFormData) => {
      if (editingRecord) {
        // Update
        setLocalRecords((prev) =>
          prev.map((r) =>
            r.id === editingRecord.id
              ? {
                  ...r,
                  type: data.type,
                  date: new Date(data.date),
                  title: data.title,
                  description: data.description ?? undefined,
                  veterinarian: data.veterinarian ?? undefined,
                  clinic: data.clinic ?? undefined,
                  cost:
                    data.cost !== "" && data.cost !== undefined
                      ? Number(data.cost)
                      : undefined,
                  nextDueDate: data.nextDueDate
                    ? new Date(data.nextDueDate)
                    : undefined,
                  updatedAt: new Date(),
                }
              : r
          )
        );
        toast({
          title: "Kayit guncellendi",
          description: "Saglik kaydi basariyla guncellendi.",
        });
        try {
          await updateRecord(editingRecord.id, {
            type: data.type,
            date: new Date(data.date),
            title: data.title,
            description: data.description ?? undefined,
            veterinarian: data.veterinarian ?? undefined,
            clinic: data.clinic ?? undefined,
            cost: data.cost !== "" && data.cost !== undefined ? Number(data.cost) : undefined,
            nextDueDate: data.nextDueDate ? new Date(data.nextDueDate) : undefined,
          });
        } catch (err) {
          console.error("Health record update error:", err);
        }
      } else {
        // Create
        const newRecord: HealthRecord = {
          id: `hr-${Date.now()}`,
          clubId: "club-1",
          horseId,
          type: data.type,
          date: new Date(data.date),
          title: data.title,
          description: data.description ?? undefined,
          veterinarian: data.veterinarian ?? undefined,
          clinic: data.clinic ?? undefined,
          cost:
            data.cost !== "" && data.cost !== undefined
              ? Number(data.cost)
              : undefined,
          nextDueDate: data.nextDueDate
            ? new Date(data.nextDueDate)
            : undefined,
          attachments: [],
          recordedBy: userData?.id || user?.uid || "user-admin-1",
          createdAt: new Date(),
        };
        setLocalRecords((prev) => [newRecord, ...prev]);
        toast({
          title: "Kayit eklendi",
          description: "Yeni saglik kaydi basariyla eklendi.",
        });
        try {
          await addRecord({
            horseId,
            type: data.type,
            date: new Date(data.date),
            title: data.title,
            description: data.description ?? undefined,
            veterinarian: data.veterinarian ?? undefined,
            clinic: data.clinic ?? undefined,
            cost: data.cost !== "" && data.cost !== undefined ? Number(data.cost) : undefined,
            nextDueDate: data.nextDueDate ? new Date(data.nextDueDate) : undefined,
            attachments: [],
            recordedBy: userData?.id || user?.uid,
          });
        } catch (err) {
          console.error("Health record create error:", err);
        }
      }
      setFormOpen(false);
      setEditingRecord(undefined);
    },
    [editingRecord, horseId, toast, user, userData, addRecord, updateRecord]
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <HealthTimeline
        horseId={horseId}
        records={records}
        onAddRecord={handleAddRecord}
        onEditRecord={handleEditRecord}
        onDeleteRecord={handleDeleteRequest}
      />

      <HealthRecordFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingRecord(undefined);
        }}
        horseId={horseId}
        record={editingRecord}
        onSubmit={handleFormSubmit}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        title="Saglik Kaydini Sil"
        description="Bu saglik kaydini silmek istediginizden emin misiniz? Bu islem geri alinamaz."
        onConfirm={handleDeleteConfirm}
        confirmText="Sil"
        cancelText="Iptal"
        variant="destructive"
      />
    </motion.div>
  );
}
