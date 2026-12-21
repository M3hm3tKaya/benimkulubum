import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
  StyleSheet,
} from "react-native";
import { useRouter } from "expo-router";
import { Eye, EyeOff, LogIn } from "lucide-react-native";
import { useAuth } from "@/lib/auth-context";
import type { UserRole } from "@benimkulubum/shared";

function getRoleRoute(role: UserRole | undefined): string {
  switch (role) {
    case "TRAINER":
      return "/(trainer)";
    case "MEMBER":
      return "/(member)";
    case "GROOM":
    case "ADMIN":
    default:
      return "/(groom)";
  }
}

export default function LoginScreen() {
  const router = useRouter();
  const { signIn, userData } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Hata", "Lutfen e-posta ve sifrenizi girin.");
      return;
    }

    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (error: any) {
      let message = "Giris yapilamadi. Lutfen tekrar deneyin.";
      if (error?.code === "auth/invalid-credential") {
        message = "E-posta veya sifre hatali.";
      } else if (error?.code === "auth/too-many-requests") {
        message = "Cok fazla deneme yapildi. Lutfen bekleyin.";
      } else if (error?.code === "auth/network-request-failed") {
        message = "Internet baglantinizi kontrol edin.";
      }
      Alert.alert("Giris Hatasi", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex1White}
    >
      <View style={styles.content}>
        {/* Logo Area */}
        <View style={styles.logoArea}>
          <View style={styles.logoCircle}>
            <Text style={styles.logoText}>BK</Text>
          </View>
          <Text style={styles.appName}>BenimKulubum</Text>
          <Text style={styles.appSubtitle}>
            Kulup Yonetim Sistemi
          </Text>
        </View>

        {/* Email Input */}
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>
            E-posta
          </Text>
          <TextInput
            style={styles.textInput}
            placeholder="ornek@email.com"
            placeholderTextColor="#9CA3AF"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!loading}
          />
        </View>

        {/* Password Input */}
        <View style={styles.inputGroupLarge}>
          <Text style={styles.inputLabel}>
            Sifre
          </Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Sifrenizi girin"
              placeholderTextColor="#9CA3AF"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              editable={!loading}
            />
            <Pressable
              onPress={() => setShowPassword(!showPassword)}
              style={styles.eyeButton}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              {showPassword ? (
                <EyeOff size={22} color="#6B7280" />
              ) : (
                <Eye size={22} color="#6B7280" />
              )}
            </Pressable>
          </View>
        </View>

        {/* Login Button */}
        <Pressable
          onPress={handleLogin}
          disabled={loading}
          style={[
            styles.loginButton,
            { backgroundColor: loading ? "rgba(27,79,114,0.6)" : "#1B4F72" },
          ]}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <View style={styles.loginButtonContent}>
              <LogIn size={22} color="#FFFFFF" />
              <Text style={styles.loginButtonText}>
                Giris Yap
              </Text>
            </View>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex1White: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  logoArea: {
    alignItems: "center",
    marginBottom: 48,
  },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 9999,
    backgroundColor: "#1B4F72",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  logoText: {
    color: "#FFFFFF",
    fontSize: 36,
    fontWeight: "bold",
  },
  appName: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#1B4F72",
  },
  appSubtitle: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 8,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputGroupLarge: {
    marginBottom: 32,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 8,
  },
  textInput: {
    height: 56,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: "#F9FAFB",
  },
  passwordContainer: {
    position: "relative",
  },
  passwordInput: {
    height: 56,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingRight: 56,
    fontSize: 16,
    backgroundColor: "#F9FAFB",
  },
  eyeButton: {
    position: "absolute",
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  loginButton: {
    height: 64,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  loginButtonContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginLeft: 12,
  },
});
