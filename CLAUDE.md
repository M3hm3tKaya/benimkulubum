# BenimKulubum - Proje Kurallari

## Proje Yapisi (Monorepo - Turborepo + pnpm)

```
apps/
  web/          # Next.js 14 web uygulamasi
  mobile/       # Expo mobil uygulama
packages/
  shared/       # Ortak tipler, sabitler, validatorler, yardimci fonksiyonlar
  firebase/     # Firebase config, auth, collections, hooks, storage
firebase/
  functions/    # Cloud Functions (triggers, scheduled)
  firestore.rules
  firestore.indexes.json
scripts/        # Seed ve yardimci script'ler
memory-bank/    # Proje hafiza dosyalari
```

## Build / Test Komutlari

```bash
pnpm build          # Tum paketleri build et (turbo)
pnpm dev            # Development server
pnpm lint           # Lint kontrol
pnpm type-check     # TypeScript tip kontrolu
pnpm clean          # Build ciktilarini temizle
```

## Onemli Kurallar

1. **Memory Bank Guncelleme**: Her yapilan degisiklik sonrasi, etkilenen alanlarla ilgili `memory-bank/` dosyalari guncellenmelidir.
2. **Turkce Karakter**: UI metinlerinde ASCII Turkce kullanilir (ozel karakter yok).
3. **Paket Yonetici**: `pnpm` kullanilir (v9.15.0).
4. **Shared Paket**: Tipler ve sabitler `@benimkulubum/shared` paketinden import edilir.
5. **Firebase Paket**: Firebase islemleri `@benimkulubum/firebase` paketinden import edilir.

## Randevu Sistemi Akisi

### Admin Wizard (appointment-wizard.tsx)
Adim sirasi: **Binici -> Manej -> Tarih/Saat -> At -> Antrenor/Tur -> Onay**

- Duzenleme modunda binici kilitli (degistirilemez)
- Binici degistiginde at secimi sifirlanir
- At sahibi olmayan binici sahip binisi saatlerini secemez
- At sahibi binici sahip saatinde sadece kendi atini secebilir

### Uye Paneli (member-booking-dialog.tsx)
Adim sirasi: **Tarih/Saat -> At -> Antrenor/Tur -> Onay**

- At sahibi olmayan uye sahip binisi saatlerini goremez
- At sahibi uye sahip saatlerinde sadece kendi atini secebilir

## Sahip Binisi (Owner Ride) Kurallari

- `subType` alani: randevu ana turune ek olarak OWNER_RIDE isaretler
- `MEMBER_SELECTABLE_TYPES`: uyelerin secebilecegi randevu turleri
- `ADMIN_SELECTABLE_TYPES`: admin/antrenor wizard'inda gosterilen tum turler
- `getAppointmentDisplayLabel()`: sahip binisi etiketini olusturur
- Owner priority window: kulup ayarlarindan gelen sahip oncelikli saat dilimi

## Ders Kategorisi ve Fiyatlandirma

- `LessonCategory`: FLAT_RIDE (duz binis) / BASIC_TRAINING (temel egitim) / SHOW_JUMPING (engel atlama)
- Fiyatlar `settings.lessonCategoryPricing`'den gelir; LESSON turunde kategori secimi uye icin ZORUNLU
- Randevuya `lessonCategory` + `price` alanlari yazilir

## Randevu Kurallari (yeni)

- `levelSelectableTypes`: binici seviyesine gore secilebilir turler (uye HARD filtre, admin soft rozet)
- `checkArenaCoexistence` (shared/utils/arena-rules): aygir+kisrak ve BEGINNER+ADVANCED ayni manej kurallari - uye HARD blok, admin SOFT uyari
- `groupRideQuota`: GROUP_RIDE saat basi kota; TRAIL_RIDE'da ADVANCED disi binicide antrenor zorunlu (uye)
- `memberCanChooseHorse=false` ise uye at adimini gormez, otomatik uygun at atanir
- Onayli slotReservations sentetik randevu ("resv_" oneki) olarak cakisma kontrollerine dahil edilir
- Iptal cezasi: deadline gecmis uye iptalinde `payments`'a category "penalty" kaydi (settings.cancellationPenalty*)
- `trainerInstruction`: randevudaki antrenor talimati - SADECE ADMIN/TRAINER arayuzunde gosterilir, uye ekranlarinda ASLA gosterilmez

## Yeni Koleksiyonlar (clubs/{clubId}/ alti)

- `packageTemplates`: ders paket sablonlari
- `guestRides`: misafir ucretli gezinti (queueNumber, status: WAITING->CALLED->IN_PROGRESS->COMPLETED, isPaid)
- `horseActivityLogs`: gunluk cikis/lonj kayitlari (date "YYYY-MM-DD", activityType RIDE/LUNGE/TURNOUT/WALKER)
- `memberDocuments`: uye belgeleri (health_report/effort_report/consent/license/other)
- `boarderResources`: pansiyoner kaynaklari (note/video/guide, opsiyonel horseId hedefleme)

## Yetkilendirme

- `User.permissions`: Partial<Record<PermissionModule, boolean>> - tanimsizsa tum moduller acik
- `hasModulePermission()` (shared), `RoleGuard requiredPermission` prop'u, admin sidebar filtreleme

## Demo Hesaplar (seed)

- Tum demo hesaplar: sifre `Test1234!`; admin: `admin@yildizbinicilik.com`
- Seed akisi: /admin/seed sayfasi (28 adim, client-side seed-data.ts) - /api/seed rotasi DEGIL (sunucuda auth yok)

## Deploy Notlari

- Cloud Functions (on-package-low, subscription-renewals, on-appointment-cancel, document-expiry) ve firestore.indexes.json degisiklikleri deploy gerektirir: `firebase deploy --only functions,firestore`
