"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldAlert } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/lib/auth-context";
import { hasModulePermission } from "@benimkulubum/shared";
import type { PermissionModule } from "@benimkulubum/shared";

interface RoleGuardProps {
  allowedRoles: string[];
  /** Modul bazli yetki kontrolu - kullanicinin permissions haritasinda kapali ise erisim engellenir */
  requiredPermission?: PermissionModule;
  children: React.ReactNode;
}

function getRoleRedirectPath(role: string): string {
  switch (role) {
    case "ADMIN":
      return "/admin";
    case "TRAINER":
      return "/trainer";
    case "GROOM":
      return "/groom";
    case "MEMBER":
      return "/member";
    default:
      return "/login";
  }
}

export function RoleGuard({ allowedRoles, requiredPermission, children }: RoleGuardProps) {
  const { user, userData, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    // Giriş yapmamış
    if (!user) {
      router.replace("/login");
      return;
    }

    // Firestore profili yok
    if (!userData) {
      return; // Profil henüz yüklenmiyor olabilir, bekle
    }

    // Rol uyumsuzluğu
    if (!allowedRoles.includes(userData.role)) {
      const correctPath = getRoleRedirectPath(userData.role);
      router.replace(correctPath);
    }
  }, [user, userData, loading, allowedRoles, router]);

  // Yükleniyor
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Giriş yapmamış
  if (!user) {
    return null;
  }

  // Firestore profili henüz yüklenmedi
  if (!userData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // Modul yetkisi kontrolu (rol uygun ama modul kapali)
  if (
    allowedRoles.includes(userData.role) &&
    requiredPermission &&
    !hasModulePermission(userData.permissions, requiredPermission)
  ) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center min-h-[60vh] gap-4"
      >
        <ShieldAlert className="h-16 w-16 text-destructive" />
        <h2 className="text-xl font-semibold">Modul Erisimi Kapali</h2>
        <p className="text-muted-foreground">
          Bu modul icin erisim yetkiniz kapatilmis. Lutfen kulup yoneticinizle iletisime gecin.
        </p>
      </motion.div>
    );
  }

  // Yetkisiz erişim
  if (!allowedRoles.includes(userData.role)) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center min-h-screen gap-4"
      >
        <ShieldAlert className="h-16 w-16 text-destructive" />
        <h2 className="text-xl font-semibold">Yetkisiz Erişim</h2>
        <p className="text-muted-foreground">
          Bu sayfaya erişim yetkiniz bulunmamaktadır.
        </p>
        <p className="text-sm text-muted-foreground">
          Kendi panelinize yönlendiriliyorsunuz...
        </p>
      </motion.div>
    );
  }

  // Yetkili - içeriği göster
  return <>{children}</>;
}
