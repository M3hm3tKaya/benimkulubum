"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { collection, query, getDocs, doc, setDoc, updateDoc, deleteDoc, QueryConstraint, DocumentData, addDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

export function useFirestoreQuery<T>(
  queryKey: readonly unknown[],
  collectionPath: string,
  constraints?: QueryConstraint[],
  enabled?: boolean
) {
  return useQuery<T[]>({
    queryKey,
    queryFn: async () => {
      const ref = collection(db, collectionPath);
      const q = constraints ? query(ref, ...constraints) : ref;
      const snapshot = await getDocs(q);
      return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as T));
    },
    enabled: enabled !== false,
  });
}

export function useFirestoreMutation<T extends DocumentData>(
  collectionPath: string,
  invalidateKeys?: readonly unknown[][]
) {
  const queryClient = useQueryClient();

  const addMutation = useMutation({
    mutationFn: async (data: Omit<T, "id">) => {
      const ref = collection(db, collectionPath);
      const docRef = await addDoc(ref, { ...data, createdAt: new Date(), updatedAt: new Date() });
      return docRef.id;
    },
    onSuccess: () => {
      invalidateKeys?.forEach(key => queryClient.invalidateQueries({ queryKey: key }));
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<T> }) => {
      const ref = doc(db, collectionPath, id);
      await updateDoc(ref, { ...data, updatedAt: new Date() });
    },
    onSuccess: () => {
      invalidateKeys?.forEach(key => queryClient.invalidateQueries({ queryKey: key }));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const ref = doc(db, collectionPath, id);
      await deleteDoc(ref);
    },
    onSuccess: () => {
      invalidateKeys?.forEach(key => queryClient.invalidateQueries({ queryKey: key }));
    },
  });

  return { addMutation, updateMutation, deleteMutation };
}
