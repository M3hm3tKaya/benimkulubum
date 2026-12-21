import { Redirect } from "expo-router";
import { useAuth } from "@/lib/auth-context";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import type { UserRole } from "@benimkulubum/shared";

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

export default function Index() {
  const { user, userData, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#1B4F72" />
      </View>
    );
  }

  if (!user) {
    return <Redirect href="/login" />;
  }

  const route = getRoleRoute(userData?.role);
  return <Redirect href={route as any} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
  },
});
