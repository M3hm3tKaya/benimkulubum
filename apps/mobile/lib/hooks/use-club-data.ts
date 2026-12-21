import { useState, useEffect, useCallback } from "react";
import {
  collection,
  query,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  where,
  onSnapshot,
  type QueryConstraint,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/lib/auth-context";

// Generic hook to fetch a Firestore collection under clubs/{clubId}
export function useClubCollection<T>(
  collectionName: string,
  constraints?: QueryConstraint[],
  enabled: boolean = true
) {
  const { clubId } = useAuth();
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clubId || !enabled) {
      setLoading(false);
      return;
    }

    const colRef = collection(db, `clubs/${clubId}/${collectionName}`);
    const q = constraints ? query(colRef, ...constraints) : colRef;

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as T[];
        setData(items);
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error(`Firestore ${collectionName} hatasi:`, err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [clubId, collectionName, enabled]);

  return { data, loading, error };
}

// Generic hook to fetch a single document under clubs/{clubId}/{collection}/{docId}
export function useClubDocument<T>(
  collectionName: string,
  docId: string | undefined
) {
  const { clubId } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clubId || !docId) {
      setLoading(false);
      return;
    }

    const docRef = doc(db, `clubs/${clubId}/${collectionName}`, docId);
    const unsubscribe = onSnapshot(
      docRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setData({ id: snapshot.id, ...snapshot.data() } as T);
        } else {
          setData(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error(`Firestore ${collectionName}/${docId} hatasi:`, err);
        setError(err.message);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [clubId, collectionName, docId]);

  return { data, loading, error };
}

// Hook to fetch top-level users collection filtered by clubId
export function useClubUsers() {
  const { clubId } = useAuth();
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clubId) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, "users"),
      where("clubId", "==", clubId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const users = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      setData(users);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [clubId]);

  return { data, loading };
}

// CRUD helper: returns add/update/remove functions for a club sub-collection
export function useClubMutation(collectionName: string) {
  const { clubId } = useAuth();

  const addItem = useCallback(
    async (data: Record<string, unknown>) => {
      if (!clubId) throw new Error("clubId yok");
      const colRef = collection(db, `clubs/${clubId}/${collectionName}`);
      const docRef = await addDoc(colRef, { ...data, createdAt: new Date() });
      return docRef.id;
    },
    [clubId, collectionName]
  );

  const updateItem = useCallback(
    async (docId: string, data: Record<string, unknown>) => {
      if (!clubId) throw new Error("clubId yok");
      const docRef = doc(db, `clubs/${clubId}/${collectionName}`, docId);
      await updateDoc(docRef, { ...data, updatedAt: new Date() });
    },
    [clubId, collectionName]
  );

  const removeItem = useCallback(
    async (docId: string) => {
      if (!clubId) throw new Error("clubId yok");
      const docRef = doc(db, `clubs/${clubId}/${collectionName}`, docId);
      await deleteDoc(docRef);
    },
    [clubId, collectionName]
  );

  return { addItem, updateItem, removeItem };
}

// Hook to read the club document itself (clubs/{clubId})
export function useClubDoc() {
  const { clubId } = useAuth();
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!clubId) {
      setLoading(false);
      return;
    }
    const docRef = doc(db, "clubs", clubId);
    const unsubscribe = onSnapshot(docRef, (snapshot) => {
      if (snapshot.exists()) {
        setData({ id: snapshot.id, ...snapshot.data() });
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [clubId]);

  const updateClub = useCallback(
    async (updates: Record<string, unknown>) => {
      if (!clubId) throw new Error("clubId yok");
      const docRef = doc(db, "clubs", clubId);
      await updateDoc(docRef, { ...updates, updatedAt: new Date() });
    },
    [clubId]
  );

  return { data, loading, updateClub };
}

// Convenience hooks for common collections
export function useHorses() {
  return useClubCollection<Record<string, unknown>>("horses");
}

export function useArenas() {
  return useClubCollection<Record<string, unknown>>("arenas");
}

export function useAppointments() {
  return useClubCollection<Record<string, unknown>>("appointments");
}

export function useTasks() {
  return useClubCollection<Record<string, unknown>>("tasks");
}

export function useFeedingPlans() {
  return useClubCollection<Record<string, unknown>>("feedingPlans");
}

export function useObservations() {
  return useClubCollection<Record<string, unknown>>("observations");
}

export function useStockItems() {
  return useClubCollection<Record<string, unknown>>("stockItems");
}

export function usePayments() {
  return useClubCollection<Record<string, unknown>>("payments");
}

export function useLessonPackages() {
  return useClubCollection<Record<string, unknown>>("lessonPackages");
}

export function useTrainerNotes() {
  return useClubCollection<Record<string, unknown>>("trainerNotes");
}

export function useTrainerFeedbacks() {
  return useClubCollection<Record<string, unknown>>("trainerFeedbacks");
}

export function useFeedbacks() {
  return useClubCollection<Record<string, unknown>>("feedbacks");
}

export function useSlotReservations() {
  return useClubCollection<Record<string, unknown>>("slotReservations");
}

export function useStockCategories() {
  return useClubCollection<Record<string, unknown>>("stockCategories");
}

export function useArenaScheduleOverrides() {
  return useClubCollection<Record<string, unknown>>("arenaScheduleOverrides");
}

export function useEquipment() {
  return useClubCollection<Record<string, unknown>>("equipment");
}

export function useEquipmentAssignments() {
  return useClubCollection<Record<string, unknown>>("equipmentAssignments");
}
