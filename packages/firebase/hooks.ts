import { useState, useEffect } from "react";
import {
  onSnapshot,
  query,
  CollectionReference,
  DocumentReference,
  DocumentData,
  QueryConstraint,
  FirestoreError,
} from "firebase/firestore";

// ── useCollection ────────────────────────────────────────────────────────────

interface UseCollectionResult<T> {
  data: T[];
  loading: boolean;
  error: FirestoreError | null;
}

/**
 * Subscribe to a Firestore collection in real-time.
 *
 * @param ref        - A CollectionReference to listen to.
 * @param queryConstraints - Optional Firestore query constraints (where, orderBy, limit, etc.).
 * @returns An object containing `data`, `loading` and `error`.
 */
export function useCollection<T = DocumentData>(
  ref: CollectionReference<DocumentData> | null,
  queryConstraints?: QueryConstraint[]
): UseCollectionResult<T> {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  useEffect(() => {
    if (!ref) {
      setData([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    const q =
      queryConstraints && queryConstraints.length > 0
        ? query(ref, ...queryConstraints)
        : ref;

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        })) as T[];
        setData(docs);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref?.path, JSON.stringify(queryConstraints)]);

  return { data, loading, error };
}

// ── useDocument ──────────────────────────────────────────────────────────────

interface UseDocumentResult<T> {
  data: T | null;
  loading: boolean;
  error: FirestoreError | null;
}

/**
 * Subscribe to a single Firestore document in real-time.
 *
 * @param ref - A DocumentReference to listen to.
 * @returns An object containing `data`, `loading` and `error`.
 */
export function useDocument<T = DocumentData>(
  ref: DocumentReference<DocumentData> | null
): UseDocumentResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<FirestoreError | null>(null);

  useEffect(() => {
    if (!ref) {
      setData(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    const unsubscribe = onSnapshot(
      ref,
      (snapshot) => {
        if (snapshot.exists()) {
          setData({ id: snapshot.id, ...snapshot.data() } as T);
        } else {
          setData(null);
        }
        setLoading(false);
        setError(null);
      },
      (err) => {
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref?.path]);

  return { data, loading, error };
}
