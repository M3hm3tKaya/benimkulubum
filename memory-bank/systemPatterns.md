# Sistem Patternleri

## Naming Convention
- Dosyalar: kebab-case (horse-card.tsx)
- Componentler: PascalCase (HorseCard)
- Fonksiyonlar: camelCase (createAppointment)
- Firestore collections: camelCase (lessonPackages)
- Hooks: use prefix (useHorses, useAppointments)

## Ikon Mapping (lucide-react)
Dashboard: LayoutDashboard | At: Ribbon | Takvim: Calendar, CalendarDays
Kullanici: User, Users | Randevu: CalendarCheck | Saglik: Heart, HeartPulse, Stethoscope
Beslenme: Wheat, Apple | Gozlem: Eye, Search | Ekipman: Wrench, Settings
Stok: Package, Boxes | Odeme: CreditCard, Receipt, Banknote
Bildirim: Bell, BellRing | Duyuru: Megaphone | Yaris: Trophy, Flag
Uyelik: BadgeCheck, IdCard | Rapor: BarChart3, PieChart, FileText
Uyari: AlertTriangle | Basari: CheckCircle | Hata: XCircle
Ekle: Plus, PlusCircle | Sil: Trash2 | Duzenle: Pencil
Kaydet: Save | Filtre: Filter, SlidersHorizontal | Arama: Search
Menu: Menu, MoreVertical | Cikis: LogOut | Giris: LogIn

## Randevu Wizard Akisi

### Admin Wizard (appointment-wizard.tsx)
Adim sirasi: Binici -> Manej -> Tarih/Saat -> At -> Antrenor/Tur -> Onay
- Step 0: StepRider (isLocked, horses props)
- Step 1: StepArena (initialValue prop)
- Step 2: StepDateTime (isRiderOwner, initialStartTime props)
- Step 3: StepHorse (selectedRiderOwnedHorseIds, initialValue props)
- Step 4: StepTrainerType (isOwnerRide prop)
- Step 5: StepConfirmation

### Uye Paneli (member-booking-dialog.tsx)
Adim sirasi: Tarih/Saat -> At -> Antrenor/Tur -> Onay
- isOwner ve ownerPriorityWindow ile sahip binisi kontrolleri

### Sahip Binisi Kurallari
- At sahibi olmayan binici: sahip saatlerini ASLA secemez
- At sahibi olan binici + sahip saati: SADECE kendi atini secebilir
- Duzenleme: binici degismez, digerler degisir, mevcut degerler badge ile gosterilir

## Animasyon Patternleri (Framer Motion)
- Sayfa gecisi: fade + slideY (duration: 0.3)
- Kart hover: scale 1.02, shadow artisi
- Liste itemlari: staggerChildren 0.05
- Modal: opacity + scale (0.95 -> 1)
- Sidebar: slideX
- Toast: slideX + fade
- Loading: skeleton pulse veya spinner rotate
- Tab degisim: layoutId ile shared layout animation
- Buton click: whileTap={{ scale: 0.97 }}
