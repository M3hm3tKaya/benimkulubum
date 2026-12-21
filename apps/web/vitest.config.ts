import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./tests/setup.ts"],
    // Playwright e2e testleri vitest kapsaminda degil (pnpm exec playwright test ile calisir)
    exclude: ["e2e/**", "node_modules/**", ".next/**"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./"),
      "@benimkulubum/shared": path.resolve(__dirname, "../../packages/shared"),
      "@benimkulubum/firebase": path.resolve(__dirname, "../../packages/firebase"),
    },
  },
});
