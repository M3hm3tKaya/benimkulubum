# Degisiklik Kaydi

## 2026-02-24

### Faz 1 - Temel Altyapi ve Auth
- Memory bank klasoru ve tum dosyalari olusturuldu
- Monorepo yapisi kuruldu (Turborepo + pnpm workspaces)
- Root: package.json, turbo.json, pnpm-workspace.yaml, .gitignore, .env.example
- apps/web: Next.js 14 uygulamasi (package.json, tsconfig, next.config, tailwind.config, postcss.config)
- apps/mobile: Bos Expo uygulamasi (placeholder)
- packages/shared: types (31 union type, 27 interface), constants (tum enum label'lari), validators (zod schema'lari), utils (level-compatibility, date-helpers, format-helpers)
- packages/firebase: config (lazy proxy init), auth, collections, hooks, storage
- apps/web/components/ui: 19 shadcn/ui bileseni (button, input, label, card, dialog, select, dropdown-menu, avatar, badge, separator, tabs, tooltip, toast+toaster+use-toast, alert-dialog, popover, table, skeleton, textarea, form)
- apps/web/components/layout: header, sidebar-item, admin-sidebar, trainer-sidebar, groom-sidebar, member-sidebar, page-transition, dashboard-layout
- apps/web/components/shared: data-table, confirm-dialog, loading-skeleton, empty-state, status-badge
- Auth sayfalari: login, register, forgot-password (framer-motion animasyonlu)
- Auth layout (gradient bg, AnimatePresence)
- middleware.ts (auth-token cookie kontrolu)
- Dashboard layout'lari: admin, trainer, groom, member
- Dashboard sayfalari: admin (4 ozet kart), trainer, groom, member
- Admin kullanici yonetimi: CRUD, DataTable, rol filtresi, dialog form
- 23 placeholder sayfa (tum sub-route'lar)
- firebase/firestore.rules, firestore.indexes.json
- lib/auth-context.tsx, firebase.ts, hooks (use-auth, use-collection, use-document)
- providers.tsx (QueryClient + AuthProvider + Toaster)
- Build basarili (35 sayfa, 0 hata)
- Firebase config lazy-init proxy ile SSR uyumlulugu saglandi

### Faz 2 - Manej ve Randevu Sistemi
- components/horses/horse-form-dialog.tsx: At ekleme/duzenleme formu (zod + react-hook-form)
- admin/horses/page.tsx: At yonetimi sayfasi (DataTable, 10 mock at, CRUD, filtreler)
- admin/horses/[id]/page.tsx: At detay sayfasi (4 tab: Genel, Saglik, Beslenme, Belgeler)
- components/arenas/arena-form-dialog.tsx: Manej formu (calisma saatleri grid'i dahil)
- admin/arenas/page.tsx: Manej yonetimi (kart grid, kapasite bar, 4 mock manej)
- components/calendar/calendar-view.tsx: Takvim bileseni (gun/hafta/ay gorunum, renk kodlu)
- components/appointments/appointment-wizard.tsx: 6 adimli randevu olusturma wizard
- components/appointments/appointment-detail-popover.tsx: Randevu detay popover
- components/appointments/conflict-checker.ts: Cakisma kontrol fonksiyonlari
- components/appointments/member-booking-dialog.tsx: Uye icin 3 adimli randevu alma
- admin/appointments/page.tsx: Admin randevu yonetimi (takvim + wizard + 15 mock randevu)
- admin-sidebar.tsx: Randevular link'i eklendi (CalendarCheck ikonu)
- trainer/page.tsx: Antrenor dashboard guncellendi (program + degerlendirmeler)
- trainer/calendar/page.tsx: Antrenor takvim sayfasi (10 mock randevu)
- member/page.tsx: Uye dashboard guncellendi (randevular + iptal + gecmis + booking)
- firebase/functions/: Cloud Functions kurulumu (package.json, tsconfig, index.ts)
- firebase/functions/src/triggers/on-appointment-confirm.ts: Randevu onayinda otomatik seyis gorevleri
- Build basarili (36 sayfa, 0 hata)

### Faz 3 - At Yonetimi, Saglik ve Beslenme
- components/horses/health-timeline.tsx: Saglik kaydi timeline gorunumu (tip ikonu, renk, tarih, maliyet, vade uyarisi)
- components/horses/health-record-form-dialog.tsx: Saglik kaydi ekleme/duzenleme formu (6 tur, dosya yukleme)
- components/horses/horse-health-tab.tsx: Saglik tab wrapper (CRUD state yonetimi, 8 mock kayit)
- components/horses/horse-documents-tab.tsx: Belge yonetimi (yukleme, gecerlilik durumu, 4 mock belge)
- components/horses/horse-feeding-tab.tsx: Beslenme plani tab (rasyon tablosu, maliyet ozeti, 5 mock rasyon)
- components/horses/feeding-plan-dialog.tsx: Beslenme plani formu (useFieldArray, otomatik maliyet hesabi)
- components/horses/boarding-invoice-section.tsx: Pansiyon faturasi (maliyet kirilim, animasyonlu toplam, 3 mock fatura)
- components/horses/horse-boarding-tab.tsx: Pansiyon tab wrapper (boarder kontrolu)
- groom/feeding/page.tsx: Seyis beslenme logu (at secimi, plan goruntuleme, log formu, sapma uyarisi, ilerleme bar)
- groom/observations/page.tsx: Seyis gozlem formu (6 parametre, flag otomatik oneri, foto, basari animasyonu)
- member/my-horse/page.tsx: Uye at sayfasi (readonly 5 tab: genel, saglik, beslenme, belgeler, faturalar)
- admin/horses/[id]/page.tsx: Placeholder tab'lar gercek bilesenlerle degistirildi, 5. tab (Pansiyon) eklendi
- firebase/functions/src/scheduled/daily-reminders.ts: Gunluk saglik hatirlatma + belge vade kontrolu
- firebase/functions/src/scheduled/document-expiry.ts: Belge suresi dolma uyarisi
- firebase/functions/src/triggers/on-observation-urgent.ts: Acil gozlem bildirimi (admin+antrenor)
- firebase/functions/src/index.ts: Yeni export'lar eklendi
- Build basarili (36 sayfa, 0 hata)

### Faz 4 - Seyis Paneli ve Mobil Uygulama
- components/groom/task-card.tsx: Seyis gorev karti (7 tip ikonu, checklist, durum gecisi, animasyonlar)
- components/groom/paddock-grid.tsx: Padok/boks grid (temizlik kontrol listesi, 3 durum rengi)
- groom/page.tsx: Seyis gorev yonetimi (timeline, tarih navigasyonu, ozet bar, filtreler, 15 mock gorev, 8 padok)
- groom/stock/page.tsx: Stok kullanimi (hizli form, kategori filtre, min stok uyarisi, hareket gecmisi, 10 mock urun)
- groom/equipment/page.tsx: Ekipman yonetimi (at bazli gorunum, hasar bildirimi, 15 mock ekipman)
- apps/mobile/: Expo mobil uygulama kurulumu (16 dosya)
  - package.json, app.json, tsconfig.json, tailwind.config.js, global.css, nativewind-env.d.ts
  - lib/firebase.ts, lib/auth-context.tsx
  - components/task-card.tsx (Reanimated animasyonlar)
  - app/_layout.tsx, app/login.tsx
  - app/(tabs)/_layout.tsx, index.tsx, feeding.tsx, observation.tsx, profile.tsx
- Web build basarili (36 sayfa, 0 hata)

## 2026-02-27

### Sahip Binisi Sistemi ve Admin Wizard Refaktor
- appointment-wizard.tsx: Adim sirasi degistirildi (Binici -> Manej -> Tarih/Saat -> At -> Antrenor -> Onay)
- StepRider: Ilk adim olarak yeniden yapilandirildi, isLocked (duzenleme kilidi), horses (at sahibi badge), level compat kaldirildi
- TimeSlotGrid: isRiderOwner prop eklendi, at sahibi olmayan biniciler icin sahip saatleri engellendi
- StepHorse: selectedRiderOwnedHorseIds prop eklendi, sahip saatinde sadece binicinin kendi atlari secilebilir
- StepArena: initialValue prop eklendi, duzenleme modunda "Mevcut" badge
- StepDateTime: initialStartTime prop eklendi, duzenleme modunda mevcut saat gostergesi
- member-booking-dialog.tsx: Sahip binis saati banner'lari iyilestirildi (belirgin baslik, pozitif/negatif banner)
- member-booking-dialog.tsx: Sahip saati slotlarinda yesil kenarlik ve "Sahip Binisi" etiketi
- CLAUDE.md olusturuldu (proje yapisi, build komutlari, memory bank guncelleme kurali)

### Dinamik Randevu Kurallari (Admin Yapilandirabilir Ayarlar)
- packages/shared/constants/index.ts: DEFAULT_APPOINTMENT_SETTINGS eklendi (tum varsayilan degerler tek objede)
- packages/shared/utils/level-compatibility.ts: checkLevelCompatibility fonksiyonuna customMatrix parametresi eklendi
- packages/shared/utils/time-slot-helpers.ts: YENI - generateTimeSlots() fonksiyonu
- packages/shared/index.ts: time-slot-helpers export eklendi
- apps/web/lib/hooks/use-appointment-settings.ts: YENI - useAppointmentSettings() hook'u (Firestore'dan okur, defaults ile merge eder)
- apps/web/components/appointments/appointment-wizard.tsx: Hardcoded TIME_SLOTS ve DURATIONS kaldirildi, timeSlots/durationOptions/memberSelectableTypes props eklendi
- apps/web/components/appointments/member-booking-dialog.tsx: Ayni pattern uygulanidi, levelCompatibilityMatrix prop eklendi
- apps/web/app/(dashboard)/admin/appointments/page.tsx: useAppointmentSettings ile dinamik ayarlar Wizard'a geciriliyor
- apps/web/app/(dashboard)/member/page.tsx: useAppointmentSettings ile dinamik ayarlar Booking Dialog'a geciriliyor
- apps/web/app/(dashboard)/admin/horses/page.tsx: DEFAULT_APPOINTMENT_SETTINGS ile at fallback degerleri
- apps/web/app/(dashboard)/admin/horses/[id]/page.tsx: DEFAULT_APPOINTMENT_SETTINGS ile at fallback degerleri
- apps/web/app/(dashboard)/admin/settings/page.tsx: 4 yeni bolum eklendi (Randevu Zaman Dilimleri, Sure Secenekleri, Rezervasyon Kurallari, Seviye Uyumluluk Matrisi)
- apps/web/app/(dashboard)/admin/seed/seed-data.ts: CLUB_DATA.settings genisletildi (tum yeni alanlar)
- Build basarili (40 sayfa, 0 hata)

## 2026-02-27

### Randevu Sistemi Iyilestirmeleri — Validasyon, Conflict-Checker ve Backend Guvenlik

#### Faz 1: bookingLeadTimeHours ve cancellationDeadlineHours Uygulamasi
- member-booking-dialog.tsx: bookingLeadTimeHours prop eklendi, slot'lar lead time'a gore BLOCKED (secilemez)
- member-booking-dialog.tsx: timeSlotEnd prop eklendi, bitis saati calisma saatlerini asan slot'lar engellendi
- appointment-wizard.tsx: bookingLeadTimeHours soft amber uyari (admin override), timeSlotEnd hard block
- member/page.tsx: cancellationDeadlineHours ile iptal butonu disabled, savunma kontrolu eklendi
- member/page.tsx: bookingLeadTimeHours ve timeSlotEnd prop'lari MemberBookingDialog'a geciriliyor
- admin/appointments/page.tsx: bookingLeadTimeHours ve timeSlotEnd prop'lari AppointmentWizard'a geciriliyor

#### Faz 2: conflict-checker.ts Entegrasyonu
- conflict-adapter.ts: YENI — ExistingAppointment -> Appointment format donusturucu
- appointment-wizard.tsx: checkRiderConflict import ve kullanim (binici cakisma uyarisi)
- appointment-wizard.tsx: StepConfirmation'da binici cakisma ve seviye uyumsuzluk banner'lari
- appointment-wizard.tsx: StepHorse'da seviye uyumluluk badge'leri (INCOMPATIBLE/CONDITIONAL)

#### Faz 3: Bitis Saati Validasyonu
- Her iki dialogda da endTime > timeSlotEnd kontrolu (Faz 1 ile birlikte implemente edildi)

#### Faz 4: Backend Seyis Gorev Temizligi + dailyLimitEnforcement
- on-appointment-cancel.ts: YENI — iptal edilen randevularin seyis gorevlerini SKIPPED yapar
- packages/shared/constants: dailyLimitEnforcement: "SOFT" | "HARD" eklendi
- use-appointment-settings.ts: dailyLimitEnforcement okunuyor
- appointment-wizard.tsx + member-booking-dialog.tsx: HARD modda gunluk limit asildiysa at secilemez
- admin/settings/page.tsx: "Gunluk Limit Davranisi" select eklendi (Uyari/Engel)

#### Faz 5: Server-Side Validasyon
- on-appointment-validate.ts: YENI — onCreate trigger, arena/at/binici/antrenor cakisma kontrolu
- Basarisiz randevu otomatik CANCELLED + bildirim olusturulur
- firestore.indexes.json: 4 yeni composite index (arenaId+date+status, riderId+date+status, trainerId+date+status, horseId+date+status)

#### Faz 6: Seed ve Memory Bank
- seed-data.ts: dailyLimitEnforcement: "SOFT" eklendi
- memory-bank dosyalari guncellendi

## 2026-03-03

### Randevu Iptal Akisi Iyilestirmesi
- lesson-card.tsx: CANCELLED status eklendi (type, interface, STATUS_CONFIG, gorsel stili, iptal bilgi gosterimi)
- trainer/page.tsx: CANCELLED -> NO_SHOW yanlış mapping duzeltildi, cancel metadata alanlari eklendi, showCancelled toggle ve visibleLessons memo eklendi, activeRiders'dan CANCELLED dislanıyor
- admin/appointments/page.tsx: Direkt iptal yerine Dialog + Textarea ile iptal nedeni girilir, cancelledBy/cancelReason/cancelledAt alanlari Firestore'a yazilir
- member/page.tsx: ConfirmDialog yerine Dialog + Textarea ile iptal nedeni girilir, cancelledBy/cancelReason/cancelledAt yazilir, cancelledAppointments memo eklendi, "Iptal edilenleri goster" checkbox + iptal listesi eklendi
- appointment-detail-popover.tsx: CANCELLED durumunda kirmizi iptal bilgi blogu (kim iptal etti, neden, tarih) gosterilir
- Build basarili (0 hata)

## 2026-03-24

### 13 Ozellik Uygulama Plani (4 Faz)

#### Faz 1 — Quick Wins
- Madde 2: Uyumsuz (INCOMPATIBLE) atlar tamamen gizleniyor, kalan atlar COMPATIBLE > CONDITIONAL sirasinda siralanir (wizard + booking)
- Madde 7: Sahip binis saatinde sahipler kendi atlari + kulup atlari goruyor (baska sahiplerin atlari gizli), "Kendi Atiniz" badge'i eklendi
- Madde 12: StockMovementType genisletildi: spoiled, expired, waste, ratio_problem, disposal. Admin + groom stock sayfalari guncellendi
- Madde 13: Equipment'a warrantyEndDate, warrantyProvider, documents[] alanlari eklendi. Admin + groom equipment sayfalarinda garanti bilgisi/badge gosterimi

#### Faz 2 — Orta Karmasiklik
- Madde 1: ArenaScheduleOverride sistemi — yeni koleksiyon, takvim bilesen (arena-calendar-overrides.tsx), manej kartlarinda "Takvim" butonu
- Madde 3: TrainerFeedback sistemi — yeni koleksiyon, trainer-feedback-dialog.tsx, uye ders gecmisinde "Geri Bildirim Ver" butonu, antrenor panelinde ortalama puan + son feedbacklar
- Madde 4: Geri bildirim sistemi — feedbacks koleksiyonu, feedback-form-dialog.tsx, member/feedback + admin/feedback sayfalari, sidebar linkleri
- Madde 10: Dinamik stok kategorileri — stockCategories koleksiyonu, stock-category-manager.tsx, admin/groom sayfalarinda dinamik kategori dropdown

#### Faz 3 — Sahip Ozellikleri + Stok
- Madde 11: StockOwnership (CLUB/OWNER/POOL/CONSIGNMENT) alani, admin stokta tab'li goruntuleme, sahip/tedarikci alanlari
- Madde 9: At bazli stok takibi — StockItem.assignedHorseId/expiryDate, StockMovement.targetHorseId, stok cikisinda at secici, son kullanma tarihi uyarisi
- Madde 6: SlotReservation sistemi — sahip saat kapatma talebi, companion count, admin onay/red, member + admin sayfalari
- Madde 8: PENDING_OWNER_APPROVAL status — 2 adimli onay (sahip → admin), owner-approval-section bilesen, wizard/booking'de otomatik tespit

#### Faz 4 — Buyuk Refaktor
- Madde 5: Dinamik randevu akisi — WizardStartMode (DATE_FIRST/HORSE_FIRST/TRAINER_FIRST), admin wizard + member booking'de mod secici, dinamik step sirasi
- Build basarili (48 sayfa, 0 hata)

### Expo Mobil Uygulama — 3 Rol (Seyis, Uye, Antrenor)

#### Faz 0 — Altyapi
- @benimkulubum/shared paketi entegrasyonu (metro.config.js, tsconfig paths)
- Auth context iyilestirme: userData, clubId, role uppercase, email fallback
- Firestore data hooks: useClubCollection, useClubMutation + 17 convenience hook
- Entity map hooks: useUserMap, useHorseMap, useArenaMap
- Rol bazli routing: (groom)/, (member)/, (trainer)/ grup klasorleri
- Ortak UI bilesenleri: LoadingScreen, EmptyState, StatusBadge

#### Faz 1 — Seyis Ekranlari (Mock → Firestore)
- tasks.tsx: Gercek Firestore verisi, tarih navigasyonu, gorev baslat/tamamla
- feeding.tsx: At secimi, beslenme plani, log kaydi
- observations.tsx: Gozlem formu, foto secici, Firestore kayit
- stock.tsx: YENI — Stok listesi, kategori filtre, stok kullanim modali
- profile.tsx: Gercek istatistikler, cikis

#### Faz 2 — Uye Ekranlari (Yeni)
- index.tsx: Dashboard — ozet kartlar, yaklasan randevular, iptal butonu
- booking.tsx: 4 adimli randevu wizard (tarih/at/antrenor/onay)
- lessons.tsx: Ders gecmisi, antrenor degerlendirmeleri
- feedback.tsx: Geri bildirim gonder/listele, admin yaniti gosterimi
- profile.tsx: Seviye badge, ders paketi ozeti

#### Faz 3 -- Antrenor Ekranlari (Yeni)
- schedule.tsx: Gunluk program, ders baslat/bitir, tarih navigasyonu
- evaluate.tsx: Performans degerlendirme formu (1-10), notlar, seviye onerisi
- riders.tsx: Binici listesi, arama, ortalama performans, son degerlendirmeler
- feedbacks.tsx: Alinan geri bildirimler, ortalama puan, yildiz gosterimi
- profile.tsx: Istatistikler, cikis

## 2026-04-05

### PWA Mobil Optimizasyon — Faz 0 + Faz 1

#### Faz 0 — Altyapi
- apps/web/app/layout.tsx: viewport export'una viewportFit: "cover" eklendi (iOS notch/dynamic island destegi)
- apps/web/app/globals.css: Safe area CSS degiskenleri (--sat, --sab, --sal, --sar), mobil overflow-x hidden, min touch target 40px
- apps/web/lib/hooks/use-mobile.ts: YENI — useIsMobile(breakpoint) ve useIsPWA() hook'lari

#### Faz 1 — Bottom Navigation
- apps/web/components/layout/bottom-nav.tsx: YENI — Rol bazli alt navigasyon (MEMBER/TRAINER/GROOM/ADMIN icin 5'er tab)
  - md+ ekranlarda gizli, mobilde sabit alt bar (60px + safe area padding)
  - Aktif tab tespiti: pathname.startsWith(href), root path'ler icin exact match
  - Admin "Daha" tab'i onMorePress callback ile sidebar acar
  - Lucide-react ikonlari, #1B4F72 aktif renk, #9CA3AF pasif renk
- apps/web/components/layout/dashboard-layout.tsx: BottomNav import ve render, main content'e pb-[72px] md:pb-0 eklendi
- apps/web/components/layout/header.tsx: Bildirim popover genisligi w-[calc(100vw-2rem)] sm:w-[380px] yapildi
- Build basarili (48 sayfa, 0 hata)

## 2026-07-02

### Buyuk Ozellik Revizyonu - Musteri Notlari (30 madde)
**Shared paket (temel katman):**
- Yeni tipler: LessonCategory (FLAT_RIDE/BASIC_TRAINING/SHOW_JUMPING), AgeGroup (AGE_6_10/AGE_10_16/AGE_16_PLUS), HorseActivityType (RIDE/LUNGE/TURNOUT/WALKER), GuestRideStatus, BoarderResourceType, MemberDocumentType (health_report/effort_report/consent/license/other), PermissionModule (13 modul), ArenaLevelMixPolicy
- AppointmentType'a TRAIL_RIDE (arazi binisi) ve GROUP_RIDE (gruplu binis) eklendi; ADMIN_SELECTABLE_TYPES sabiti eklendi
- PaymentCategory'ye guest_ride/penalty/rental/subscription; NotificationType'a package/queue eklendi
- User: guardian (muhatap), attendanceNote, permissions, preferredHorseIds; Horse/Arena: kiralama alanlari; Appointment: lessonCategory, price, trainerInstruction; SlotReservation: recurrenceGroupId, isRental
- Yeni interface'ler: MemberDocument, HorseActivityLog, GuestRide, PackageTemplate, BoarderResource
- Yeni utils: age-helpers (getAgeGroup/isMinor), arena-rules (checkArenaCoexistence), ics-helpers (generateIcs) + 29 yeni birim test (toplam 71)
- Validators senkronizasyonu: subType/lessonCategory/price/trainerInstruction appointmentSchema'ya, stockMovement tipleri, 6 yeni sema (memberDocument, horseActivityLog, guestRide, packageTemplate, boarderResource, slotReservation)
- DEFAULT_APPOINTMENT_SETTINGS yeni ayarlar: lessonCategoryPricing, memberCanChooseHorse, defaultWizardMode, beginnerIntroText, levelSelectableTypes, blockStallionMareMix, levelMixPolicy, groupRideQuota, cancellationPenaltyEnabled/Amount, guestRidePrice/DurationMinutes, whatsappEnabled/Number, federationIframeUrl, packageLowThreshold

**Yeni sayfalar:**
- /admin/guest-rides: Misafir ucretli gezinti (sira no, tahmini bekleme, durum akisi WAITING->CALLED->IN_PROGRESS->COMPLETED, odeme kaydi payments'a guest_ride kategorisiyle, WhatsApp sira bildirimi)
- /admin/horse-activity + /groom/activity: Gunluk cikis/lonj takibi (ortak HorseActivityBoard bileseni; randevulardan otomatik "Binis (randevu)" tespiti + manuel LUNGE/TURNOUT/WALKER/RIDE kaydi)
- /admin/boarder-resources: Pansiyoner kaynaklari CRUD (not/video/kilavuz, at hedefleme)
- /member/documents: Uye belgeleri (saglik/efor raporu, muvafakatname; sure dolumu rozetleri)
- /member/federation: TBF iframe sayfasi (settings.federationIframeUrl)
- /member/boarder-program: Pansiyoner haftalik calisma programi + kaynaklar (YouTube embed destekli)

**Genisletilen sayfalar/bilesenler:**
- admin/settings: 8 yeni ayar karti (Ders Fiyatlandirma, Randevu Akisi ve At Secimi, Seviyeye Gore Randevu Turleri, Manej Birliktelik Kurallari, Iptal Cezasi, Misafir Gezinti, WhatsApp Asistan, Federasyon) + packageLowThreshold
- appointment-wizard (admin/trainer): ders kategorisi+fiyat secimi, antrenor talimati alani (ogrenci goremez), coexistence soft uyarilari, grup kotasi uyarisi, defaultWizardMode, seviye disi tur rozeti
- member-booking-dialog: levelSelectableTypes HARD tur filtresi, kategori secimi zorunlu (LESSON), beginner intro banner, checkArenaCoexistence HARD blok ("Manej Kurali" rozeti), grup kotasi HARD, TRAIL_RIDE icin ADVANCED disi antrenor zorunlu, memberCanChooseHorse=false ise at adimi atlanir + otomatik atama
- appointment-detail-popover: kategori/fiyat satiri, rol bazli Antrenor Talimati kutusu (ADMIN/TRAINER), Takvime Ekle (.ics), WhatsApp ile Bilgilendir
- member/page: iptal cezasi akisi (deadline gecmisse uyari + payments'a penalty kaydi), Takvime Ekle (tum randevular .ics), At Tercihlerim dialogu (preferredHorseIds), WhatsApp Destek butonu, onayli slotReservations cakisma kontrolune dahil
- slot-reservation-dialog: 4 haftalik tekrar (recurrenceGroupId ile 4 doc materialize)
- trainer/calendar: Yeni Randevu butonu + AppointmentWizard (trainerId sabit, taze veri cakisma kontrolleri)
- admin/users: dogum tarihi + yas grubu rozeti, muhatap (guardian) alanlari (<18 zorunlu), derse gelis notu, modul bazli yetkiler (PERMISSION_MODULES chip'leri), Belgeler dialogu (member-documents-dialog.tsx YENI)
- lesson-package-manager: Paket Sablonlari tabi (packageTemplates CRUD + sablondan doldur), Azaliyor/Bitti rozetleri (packageLowThreshold), remainingLessons fallback duzeltmesi (totalLessons - usedLessons)
- member/packages: dusuk paket uyarilari + Paket Secenekleri vitrini
- header: mock bildirimler kaldirildi, gercek useNotifications baglantisi (okundu isaretleme, tumu okundu, link yonlendirme)
- admin-sidebar: yeni linkler + hasModulePermission filtresi; member/groom sidebar yeni linkler; role-guard requiredPermission prop'u

**Cloud Functions (deploy GEREKLI - henuz deploy edilmedi):**
- on-package-low (YENI): kalan ders <= packageLowThreshold -> uyeye "package" bildirimi
- on-appointment-cancel genisletildi: iptal sonrasi preferredHorseIds eslesen uyelere "tercih ettiginiz at bosaldi" bildirimi
- subscription-renewals (YENI, gunluk 07:00): isAutoRenew abonelikleri uzat + subscription kategorili fatura
- document-expiry genisletildi: memberDocuments sure takibi
- firestore.indexes.json: guestRides, horseActivityLogs, memberDocuments index'leri
- Onceden var olan 3 derleme hatasi duzeltildi (appointment-reminders unused, send-notification undefined guard)

**Seed sistemi:**
- seed-data.ts + seed sayfasi: 5 yeni koleksiyon adimi (packageTemplates, guestRides, horseActivityLogs, memberDocuments, boarderResources), kulup settings yeni alanlar, uye zenginlestirme (Zeynep: dogum tarihi 2015 + muhatap + gelis notu; Cem/Deniz: preferredHorseIds)
- create-users: user_admin eklendi (admin@yildizbinicilik.com Auth hesabi EKSIKTI - duzeltildi), zenginlestirme alanlari setDoc'a eklendi
- migrate-uids + db-check: yeni koleksiyonlar eklendi
- vitest.config: e2e klasoru exclude edildi (Playwright dosyalari vitest'e karisiyordu)

**Fiziksel test (Chrome, gercek Firestore):** Admin/uye/antrenor/seyis rolleriyle uctan uca dogrulandi: ayarlar, wizard (kategori 750 TL + talimat), popover (rol bazli talimat + ICS + WhatsApp), misafir gezinti (odeme -> gelir karti guncellendi), gunluk cikis (hizli lonj kaydi), paket sablonlari, kullanici muhatap/yas/belgeler, uye randevu (sadece Ders turu, kategori zorunlu, kisraklar "Manej Kurali" ile bloklu - aygir Firtina manejdeyken), iptal cezasi (250 TL uyari + payments kaydi), At Tercihlerim, bildirimler, federasyon iframe, seyis panosu.

**Bilinen sinirlar:** Cloud Functions ve firestore index'leri deploy edilmedi (firebase deploy gerekli). Gizli antrenor notu / uye belgeleri gizliligi UI seviyesinde (mevcut wildcard rules mimarisiyle uyumlu; koleksiyon bazli rules siki-lastirmasi ileride). Mobil uygulamaya yeni ozellikler tasinmadi (shared degisiklikler geriye uyumlu). Takvime Ekle .ics indirmesi ve 4 haftalik tekrar rezervasyon kod seviyesinde hazir, tarayici indirme diyalogu nedeniyle otomatik test edilmedi.

## 2026-12-21

### Devir Hazirligi - Firebase baglantisi kaldirildi
- apps/web/.env.local ve apps/mobile/.env silindi: repo artik hicbir Firebase projesine bagli degil; yeni gelistirici kendi projesini baglar
- Build cache'leri (.next, .turbo, tsbuildinfo, .expo) temizlendi (eski proje yapilandirmasini iceriyordu)
- apps/mobile/.env.example eklendi (EXPO_PUBLIC_FIREBASE_*)
- README.md eklendi: Firebase projesi kurulumu, .env, firebase.json ornegi, ilk ADMIN + /admin/seed adimlari
- .gitignore: *.tsbuildinfo, .firebaserc, .firebase/, firebase debug loglari, servis hesabi anahtarlari, .claude/settings.local.json
- format-helpers / csv-export ornek isimleri notr isimlerle degistirildi
- .github/workflows/ci.yml repoya DAHIL EDILMEDI (yerelde duruyor; Firebase env olmadan build adimi muhtemelen hata verir, gerekirse sonra eklenir)
