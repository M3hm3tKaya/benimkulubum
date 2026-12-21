import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Her rota hangi rollere açık
const ROLE_ROUTE_MAP: Record<string, string[]> = {
  "/admin": ["ADMIN"],
  "/trainer": ["TRAINER"],
  "/groom": ["GROOM"],
  "/member": ["MEMBER"],
};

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

export function middleware(request: NextRequest) {
  const authToken = request.cookies.get("auth-token")?.value;
  const userRole = request.cookies.get("user-role")?.value;
  const { pathname } = request.nextUrl;

  // Auth token yoksa login'e yönlendir
  if (!authToken) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Rol cookie'si yoksa (henüz yüklenmemiş olabilir) - geçir, client-side guard yakalayacak
  if (!userRole) {
    return NextResponse.next();
  }

  // Kullanıcının erişmeye çalıştığı panel ile rolü eşleşiyor mu kontrol et
  for (const [routePrefix, allowedRoles] of Object.entries(ROLE_ROUTE_MAP)) {
    if (pathname.startsWith(routePrefix)) {
      if (!allowedRoles.includes(userRole)) {
        // Yetkisiz erişim - kullanıcıyı kendi paneline yönlendir
        const correctPath = getRoleRedirectPath(userRole);
        const redirectUrl = new URL(correctPath, request.url);
        return NextResponse.redirect(redirectUrl);
      }
      break;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/(dashboard)/:path*",
    "/admin/:path*",
    "/trainer/:path*",
    "/groom/:path*",
    "/member/:path*",
  ],
};
