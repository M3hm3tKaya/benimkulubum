import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { auth, db } from "./firebase";
import type { UserRole } from "@benimkulubum/shared";

// ----- Types -----

interface UserData {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  clubId: string;
}

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  clubId: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

// ----- Context -----

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ----- Helper: normalize role to uppercase UserRole -----

function normalizeRole(raw: string | undefined): UserRole {
  if (!raw) return "GROOM";
  const upper = raw.toUpperCase();
  if (
    upper === "ADMIN" ||
    upper === "TRAINER" ||
    upper === "GROOM" ||
    upper === "MEMBER"
  ) {
    return upper as UserRole;
  }
  return "GROOM";
}

// ----- Provider -----

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        try {
          // Try to fetch the user doc by UID first
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));

          if (userDoc.exists()) {
            const data = userDoc.data();
            setUserData({
              uid: firebaseUser.uid,
              email: firebaseUser.email || "",
              displayName: data.displayName || firebaseUser.displayName || "",
              role: normalizeRole(data.role),
              clubId: data.clubId || "",
            });
          } else {
            // Email fallback: query users collection by email
            let found = false;
            if (firebaseUser.email) {
              const q = query(
                collection(db, "users"),
                where("email", "==", firebaseUser.email)
              );
              const snap = await getDocs(q);
              if (!snap.empty) {
                const matchDoc = snap.docs[0];
                const data = matchDoc.data();
                setUserData({
                  uid: firebaseUser.uid,
                  email: firebaseUser.email || "",
                  displayName:
                    data.displayName || firebaseUser.displayName || "",
                  role: normalizeRole(data.role),
                  clubId: data.clubId || "",
                });
                found = true;
              }
            }

            if (!found) {
              // Fallback profile when no Firestore doc exists
              setUserData({
                uid: firebaseUser.uid,
                email: firebaseUser.email || "",
                displayName: firebaseUser.displayName || "",
                role: "GROOM",
                clubId: "",
              });
            }
          }
        } catch {
          // Offline or error - use basic profile
          setUserData({
            uid: firebaseUser.uid,
            email: firebaseUser.email || "",
            displayName: firebaseUser.displayName || "",
            role: "GROOM",
            clubId: "",
          });
        }
      } else {
        setUserData(null);
      }

      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setUserData(null);
  };

  const clubId = userData?.clubId || null;

  return (
    <AuthContext.Provider
      value={{ user, userData, loading, clubId, signIn, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// ----- Hook -----

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
