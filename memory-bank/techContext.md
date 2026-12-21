# Teknoloji Baglami

## Stack
- Framework: Next.js 14+ (App Router)
- UI: React 18+, shadcn/ui, Tailwind CSS 3.4+
- Ikonlar: lucide-react (EMOJI YASAK)
- Animasyon: framer-motion
- State: Zustand (client) + React Query / TanStack Query (server)
- Backend: Firebase (Auth, Firestore, Storage, Cloud Functions, FCM)
- Database: Cloud Firestore (NoSQL)
- Mobil: React Native (Expo) + React Native Reanimated
- Monorepo: Turborepo + pnpm workspaces
- Form: react-hook-form + zod
- Tablo: @tanstack/react-table
- Takvim: @schedule-x/react veya react-big-calendar
- Grafik: recharts
- Test: Vitest + Playwright
- CI/CD: GitHub Actions
- Email: Resend
- Hosting: Vercel (web) + Firebase (functions)

## Firebase Yapilandirma
- Auth: Email/Password + Phone OTP
- Firestore: clubs/{clubId} altinda tum koleksiyonlar (multi-tenant)
- Storage: /clubs/{clubId}/documents/, /clubs/{clubId}/photos/
- Cloud Functions: Cron (saglik hatirlatma, odeme vadesi), Trigger (randevu onay -> gorev olustur)
- FCM: Push notification (mobil + web)

## Ortam / Baglanti
- Repoda Firebase projesi bagli DEGIL: .env dosyalari, .firebaserc ve firebase.json commit edilmez/yoktur
- Kurulum adimlari README.md'de (.env.example -> apps/web/.env.local, apps/mobile/.env.example -> apps/mobile/.env)
