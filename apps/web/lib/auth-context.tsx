"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { User as FirebaseUser } from "firebase/auth";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { onAuthChange } from "@benimkulubum/firebase/auth";
import { db } from "@benimkulubum/firebase/config";
import type { User } from "@benimkulubum/shared";
import { logger } from "@/lib/client-logger";

interface AuthContextValue {
  user: FirebaseUser | null;
  userData: User | null;
  loading: boolean;
  clubId: string | null;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  userData: null,
  loading: true,
  clubId: null,
});

function setCookie(name: string, value: string, days: number) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [clubId, setClubId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      setUser(firebaseUser);

      if (firebaseUser) {
        logger.info("Kullanıcı giriş yaptı", { uid: firebaseUser.uid, email: firebaseUser.email });

        const token = await firebaseUser.getIdToken();
        setCookie("auth-token", token, 7);

        try {
          // 1. Önce gerçek UID ile ara
          const userDocRef = doc(db, "users", firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);

          if (userDoc.exists()) {
            const data = { id: userDoc.id, ...userDoc.data() } as User;
            logger.info("Kullanıcı profili yüklendi (UID ile)", { role: data.role, clubId: data.clubId });
            setUserData(data);
            setClubId(data.clubId ?? null);
            if (data.role) setCookie("user-role", data.role, 7);
          } else {
            // 2. UID ile bulunamadı - email ile ara
            logger.info("UID ile belge bulunamadı, email ile aranıyor...", { email: firebaseUser.email });
            const emailQuery = query(
              collection(db, "users"),
              where("email", "==", firebaseUser.email)
            );
            const emailSnap = await getDocs(emailQuery);

            if (!emailSnap.empty) {
              const firstDoc = emailSnap.docs[0];
              const data = { id: firstDoc.id, ...firstDoc.data() } as User;
              logger.info("Kullanıcı profili yüklendi (email ile)", { role: data.role, clubId: data.clubId, docId: firstDoc.id });
              setUserData(data);
              setClubId(data.clubId ?? null);
              if (data.role) setCookie("user-role", data.role, 7);
            } else {
              logger.warn("Kullanıcı Firestore belgesi bulunamadı", { uid: firebaseUser.uid, email: firebaseUser.email });
              setUserData(null);
              setClubId(null);
              deleteCookie("user-role");
            }
          }
        } catch (error) {
          logger.error("Firestore kullanıcı belgesi okunamadı", {
            uid: firebaseUser.uid,
            error: error instanceof Error ? error.message : String(error),
          });
          setUserData(null);
          setClubId(null);
          deleteCookie("user-role");
        }
      } else {
        logger.info("Kullanıcı çıkış yaptı");
        deleteCookie("auth-token");
        deleteCookie("user-role");
        setUserData(null);
        setClubId(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, userData, loading, clubId }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
