// Demo Seed Script for BenimKulubum
// Usage: npx tsx scripts/seed-demo.ts

// Note: This script requires Firebase Admin SDK credentials
// Set GOOGLE_APPLICATION_CREDENTIALS env variable

console.log("BenimKulubum Demo Seed Script");
console.log("=============================");

interface SeedData {
  club: { name: string; slug: string; address: string; phone: string };
  users: Array<{ email: string; firstName: string; lastName: string; role: string; riderLevel?: string }>;
  horses: Array<{ name: string; breed: string; age: number; gender: string; level: string; isClubOwned: boolean }>;
  arenas: Array<{ name: string; type: string; capacity: number; surface: string }>;
}

const seedData: SeedData = {
  club: {
    name: "Yildiz At Kulubu",
    slug: "yildiz-at-kulubu",
    address: "Atakoy Hipodrom Yolu No:15, Istanbul",
    phone: "+90 212 555 0001",
  },
  users: [
    { email: "admin@benimkulubum.com", firstName: "Ahmet", lastName: "Yilmaz", role: "ADMIN" },
    { email: "antrenor@benimkulubum.com", firstName: "Hakan", lastName: "Kaya", role: "TRAINER" },
    { email: "antrenor2@benimkulubum.com", firstName: "Ayse", lastName: "Demir", role: "TRAINER" },
    { email: "seyis@benimkulubum.com", firstName: "Mehmet", lastName: "Ozkan", role: "GROOM" },
    { email: "seyis2@benimkulubum.com", firstName: "Ali", lastName: "Yildiz", role: "GROOM" },
    { email: "uye1@benimkulubum.com", firstName: "Zeynep", lastName: "Ak", role: "MEMBER", riderLevel: "BEGINNER" },
    { email: "uye2@benimkulubum.com", firstName: "Can", lastName: "Demir", role: "MEMBER", riderLevel: "INTERMEDIATE" },
    { email: "uye3@benimkulubum.com", firstName: "Elif", lastName: "Sahin", role: "MEMBER", riderLevel: "ADVANCED" },
    { email: "uye4@benimkulubum.com", firstName: "Burak", lastName: "Celik", role: "MEMBER", riderLevel: "BEGINNER" },
  ],
  horses: [
    { name: "Yildiz", breed: "Arap", age: 8, gender: "mare", level: "BEGINNER", isClubOwned: true },
    { name: "Firtina", breed: "Ingiliz", age: 6, gender: "stallion", level: "ADVANCED", isClubOwned: true },
    { name: "Bulut", breed: "Holstain", age: 10, gender: "gelding", level: "INTERMEDIATE", isClubOwned: true },
    { name: "Ruzgar", breed: "Trakehner", age: 5, gender: "stallion", level: "INTERMEDIATE", isClubOwned: false },
    { name: "Kasirga", breed: "Haflinger", age: 12, gender: "mare", level: "BEGINNER", isClubOwned: true },
    { name: "Sultan", breed: "Arap", age: 7, gender: "stallion", level: "ADVANCED", isClubOwned: false },
    { name: "Sahbaz", breed: "Holstain", age: 9, gender: "gelding", level: "INTERMEDIATE", isClubOwned: true },
    { name: "Bora", breed: "Ingiliz", age: 4, gender: "mare", level: "BEGINNER", isClubOwned: true },
  ],
  arenas: [
    { name: "Ana Manej", type: "indoor", capacity: 12, surface: "Kum" },
    { name: "Dis Saha", type: "outdoor", capacity: 15, surface: "Cim" },
    { name: "Cocuk Manej", type: "mini", capacity: 6, surface: "Kum" },
    { name: "Lonj Alani", type: "round_pen", capacity: 2, surface: "Kum" },
  ],
};

async function seed() {
  console.log("\nKulup olusturuluyor: " + seedData.club.name);
  console.log("Kullanicilar: " + seedData.users.length + " adet");
  console.log("Atlar: " + seedData.horses.length + " adet");
  console.log("Manejler: " + seedData.arenas.length + " adet");

  console.log("\n[NOT] Bu script Firebase Admin SDK baglantisi gerektirir.");
  console.log("Firebase projenizi baglayip GOOGLE_APPLICATION_CREDENTIALS ortam degiskenini ayarlayin.");
  console.log("\nSeed verisi hazir. Firebase baglantisindan sonra calistirilabilir.");

  // TODO: Firebase Admin SDK ile veri olusturma
  // const admin = require("firebase-admin");
  // admin.initializeApp();
  // const db = admin.firestore();
  // ... create documents ...
}

seed().catch(console.error);
