import React, { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import type { UserRole } from "@benimkulubum/shared";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

// ----- Role-based route mapping -----

function getRoleRoute(role: UserRole | undefined): string {
  switch (role) {
    case "TRAINER":
      return "/(trainer)/schedule";
    case "MEMBER":
      return "/(member)";
    case "GROOM":
    case "ADMIN":
    default:
      return "/(groom)/tasks";
  }
}

const ROLE_GROUPS = ["(groom)", "(member)", "(trainer)"] as const;

function isInRoleGroup(segments: string[]): boolean {
  return ROLE_GROUPS.some((g) => segments[0] === g);
}

// ----- Auth Guard -----

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, userData, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;

    const inRoleGroup = isInRoleGroup(segments);
    const targetGroup = getRoleRoute(userData?.role);
    const currentGroup = segments[0] ? `(${segments[0].replace(/[()]/g, "")})` : "";

    if (!user && inRoleGroup) {
      // User is not signed in but trying to access protected route
      router.replace("/login");
    } else if (user && userData && !inRoleGroup) {
      // User is signed in but on login/index screen — route to role group
      router.replace(targetGroup as any);
    } else if (user && userData && inRoleGroup) {
      // User is in a role group — check if it's the CORRECT one
      const expectedGroup = userData.role === "TRAINER" ? "(trainer)"
        : userData.role === "MEMBER" ? "(member)"
        : "(groom)";
      if (segments[0] !== expectedGroup) {
        router.replace(targetGroup as any);
      }
    }
  }, [user, userData, loading, segments]);

  return <>{children}</>;
}

// ----- Root Layout -----

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthGuard>
            <Stack
              screenOptions={{
                headerShown: false,
                animation: "slide_from_right",
              }}
            >
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="login" options={{ headerShown: false }} />
              <Stack.Screen name="(groom)" options={{ headerShown: false }} />
              <Stack.Screen name="(member)" options={{ headerShown: false }} />
              <Stack.Screen name="(trainer)" options={{ headerShown: false }} />
            </Stack>
          </AuthGuard>
          <StatusBar style="auto" />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
