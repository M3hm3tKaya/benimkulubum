# BenimKulübüm

At kulüplerinin operasyonlarını (randevu, manej, at sağlığı/beslenme, stok, ödeme takibi, üyelik) yöneten platform.
Turborepo + pnpm monorepo: Next.js 14 web uygulaması, Expo mobil uygulama, Firebase backend.

Proje yapısı, kurallar ve iş akışları için: [`CLAUDE.md`](CLAUDE.md) ve [`memory-bank/`](memory-bank/).

## Gereksinimler

- Node.js 20
- pnpm 9.15.0 (`corepack enable` ile)
- Firebase CLI (`npm i -g firebase-tools`)

## Kurulum

```bash
pnpm install
```

### 1. Firebase projesi oluştur

Repoda hiçbir Firebase projesine bağlantı yoktur; kendi projenizi oluşturup bağlamanız gerekir.

1. [Firebase Console](https://console.firebase.google.com)'da yeni proje oluşturun.
2. **Authentication** → Sign-in method → **Email/Password**'ü açın.
3. **Firestore Database** ve **Storage**'ı oluşturun.
4. Cloud Functions kullanılacaksa projeyi **Blaze** planına geçirin.
5. Project settings → Your apps → **Web app** ekleyip yapılandırma değerlerini alın.

### 2. Ortam değişkenleri

```bash
cp .env.example apps/web/.env.local                # NEXT_PUBLIC_FIREBASE_* alanlarını doldurun
cp apps/mobile/.env.example apps/mobile/.env       # EXPO_PUBLIC_FIREBASE_* alanlarını doldurun
```

`.env` dosyaları `.gitignore`'dadır, commit edilmez.

### 3. Firebase CLI bağlantısı

Kök dizinde `firebase.json` oluşturun:

```json
{
  "firestore": {
    "rules": "firebase/firestore.rules",
    "indexes": "firebase/firestore.indexes.json"
  },
  "functions": [
    {
      "source": "firebase/functions",
      "codebase": "default",
      "predeploy": ["npm --prefix \"$RESOURCE_DIR\" run build"]
    }
  ]
}
```

Sonra:

```bash
firebase login
firebase use --add                                # kendi projenizi seçin
cd firebase/functions && npm install && cd ../..
firebase deploy --only firestore,functions
```

### 4. Çalıştır ve demo verisini yükle

```bash
pnpm dev                                          # web: http://localhost:3000
```

1. `/register` sayfasından bir hesap oluşturun.
2. Firebase Console → Firestore → `users/{uid}` belgesinde `role` alanını `ADMIN` yapın.
3. Çıkış yapıp tekrar giriş yapın, `/admin/seed` sayfasından demo verisini yükleyin.

Mobil uygulama: `pnpm --filter @benimkulubum/mobile start`

## Komutlar

```bash
pnpm build        # Tüm paketleri build et
pnpm dev          # Geliştirme sunucusu
pnpm lint         # Lint
pnpm type-check   # TypeScript kontrolü
pnpm --filter @benimkulubum/shared test
pnpm --filter @benimkulubum/web test
```
