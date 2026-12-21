"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Database,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Play,
  Trash2,
  Circle,
  FileText,
  BarChart3,
  Shield,
} from "lucide-react";
import {
  collection,
  doc,
  setDoc,
  getDocs,
  writeBatch,
  deleteDoc,
} from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/components/ui/use-toast";
import { logger } from "@/lib/client-logger";

import {
  CLUB_ID,
  CLUB_DATA,
  USER_DATA,
  HORSES_DATA,
  ARENAS_DATA,
  STOCK_ITEMS_DATA,
  FEEDING_PLANS_DATA,
  HEALTH_RECORDS_DATA,
  EQUIPMENT_DATA,
  EQUIPMENT_ASSIGNMENTS_DATA,
  LESSON_PACKAGES_DATA,
  PAYMENTS_DATA,
  BOARDING_INVOICES_DATA,
  APPOINTMENTS_DATA,
  OBSERVATIONS_DATA,
  TRAINER_NOTES_DATA,
  COMPETITIONS_DATA,
  COMPETITION_ENTRIES_DATA,
  MEMBERSHIP_TYPES_DATA,
  MEMBERSHIP_SUBS_DATA,
  ANNOUNCEMENTS_DATA,
  NOTIFICATIONS_DATA,
  HORSE_DOCUMENTS_DATA,
  PACKAGE_TEMPLATES_DATA,
  GUEST_RIDES_DATA,
  HORSE_ACTIVITY_LOGS_DATA,
  MEMBER_DOCUMENTS_DATA,
  BOARDER_RESOURCES_DATA,
} from "./seed-data";

// ============================================================
// TYPES
// ============================================================

type StepStatus = "pending" | "running" | "done" | "error";

interface SeedStep {
  label: string;
  collectionName: string;
  status: StepStatus;
  count: number;
  error?: string;
}

// ============================================================
// HELPERS
// ============================================================

/**
 * Firestore writeBatch 500 işlem limitine sahip.
 * Bu fonksiyon büyük koleksiyonları 500'lik parçalara böler.
 */
async function batchWrite(
  basePath: string,
  items: { id: string; [key: string]: unknown }[]
): Promise<void> {
  const BATCH_LIMIT = 500;
  for (let i = 0; i < items.length; i += BATCH_LIMIT) {
    const chunk = items.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const item of chunk) {
      const { id, ...data } = item;
      batch.set(doc(db, basePath, id), data);
    }
    await batch.commit();
  }
}

/**
 * Seed data içindeki user_* string değerlerini gerçek Firebase UID'leri ile değiştirir.
 */
function remapUserIds<T extends Record<string, unknown>>(
  items: T[],
  uidMap: Record<string, string>
): T[] {
  return items.map((item) => {
    const remapped = { ...item };
    for (const key of Object.keys(remapped)) {
      const val = remapped[key];
      if (typeof val === "string" && uidMap[val]) {
        (remapped as Record<string, unknown>)[key] = uidMap[val];
      }
    }
    return remapped;
  });
}

async function batchDelete(collectionPath: string): Promise<number> {
  const BATCH_LIMIT = 500;
  const snap = await getDocs(collection(db, collectionPath));
  if (snap.empty) return 0;

  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += BATCH_LIMIT) {
    const chunk = docs.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const d of chunk) {
      batch.delete(d.ref);
    }
    await batch.commit();
  }
  return docs.length;
}

// ============================================================
// STEP DEFINITIONS
// ============================================================

interface StepDefinition {
  label: string;
  collectionName: string;
  run: (uid: string) => Promise<number>;
}

function buildStepDefinitions(uidMap: Record<string, string>): StepDefinition[] {
  const clubPath = `clubs/${CLUB_ID}`;

  return [
    // 1. Kulüp belgesi
    {
      label: "Kulüp oluşturuluyor",
      collectionName: `clubs/${CLUB_ID}`,
      run: async () => {
        await setDoc(doc(db, "clubs", CLUB_ID), CLUB_DATA);
        return 1;
      },
    },
    // 2. Mevcut kullanıcı -> ADMIN
    {
      label: "Kullanıcı ADMIN yapılıyor",
      collectionName: "users/{uid}",
      run: async (uid: string) => {
        await setDoc(
          doc(db, "users", uid),
          { role: "ADMIN", clubId: CLUB_ID },
          { merge: true }
        );
        return 1;
      },
    },
    // 3. Atlar
    {
      label: "Atlar ekleniyor",
      collectionName: `${clubPath}/horses`,
      run: async () => {
        await batchWrite(`${clubPath}/horses`, remapUserIds(HORSES_DATA, uidMap));
        return HORSES_DATA.length;
      },
    },
    // 4. Manejler
    {
      label: "Manejler ekleniyor",
      collectionName: `${clubPath}/arenas`,
      run: async () => {
        await batchWrite(`${clubPath}/arenas`, ARENAS_DATA);
        return ARENAS_DATA.length;
      },
    },
    // 5. Stok kalemleri
    {
      label: "Stok ürünleri ekleniyor",
      collectionName: `${clubPath}/stockItems`,
      run: async () => {
        await batchWrite(`${clubPath}/stockItems`, STOCK_ITEMS_DATA);
        return STOCK_ITEMS_DATA.length;
      },
    },
    // 6. Beslenme planları
    {
      label: "Beslenme planları ekleniyor",
      collectionName: `${clubPath}/feedingPlans`,
      run: async () => {
        await batchWrite(`${clubPath}/feedingPlans`, FEEDING_PLANS_DATA);
        return FEEDING_PLANS_DATA.length;
      },
    },
    // 7. Sağlık kayıtları
    {
      label: "Sağlık kayıtları ekleniyor",
      collectionName: `${clubPath}/healthRecords`,
      run: async () => {
        await batchWrite(`${clubPath}/healthRecords`, HEALTH_RECORDS_DATA);
        return HEALTH_RECORDS_DATA.length;
      },
    },
    // 8. Ekipmanlar
    {
      label: "Ekipmanlar ekleniyor",
      collectionName: `${clubPath}/equipment`,
      run: async () => {
        await batchWrite(`${clubPath}/equipment`, EQUIPMENT_DATA);
        return EQUIPMENT_DATA.length;
      },
    },
    // 9. Ekipman atamaları
    {
      label: "Ekipman atamaları ekleniyor",
      collectionName: `${clubPath}/equipmentAssignments`,
      run: async () => {
        await batchWrite(
          `${clubPath}/equipmentAssignments`,
          remapUserIds(EQUIPMENT_ASSIGNMENTS_DATA, uidMap)
        );
        return EQUIPMENT_ASSIGNMENTS_DATA.length;
      },
    },
    // 10. Ders paketleri
    {
      label: "Ders paketleri ekleniyor",
      collectionName: `${clubPath}/lessonPackages`,
      run: async () => {
        await batchWrite(`${clubPath}/lessonPackages`, remapUserIds(LESSON_PACKAGES_DATA, uidMap));
        return LESSON_PACKAGES_DATA.length;
      },
    },
    // 11. Ödemeler
    {
      label: "Ödemeler ekleniyor",
      collectionName: `${clubPath}/payments`,
      run: async () => {
        await batchWrite(`${clubPath}/payments`, remapUserIds(PAYMENTS_DATA, uidMap));
        return PAYMENTS_DATA.length;
      },
    },
    // 12. Pansiyon faturaları
    {
      label: "Pansiyon faturaları ekleniyor",
      collectionName: `${clubPath}/boardingInvoices`,
      run: async () => {
        await batchWrite(
          `${clubPath}/boardingInvoices`,
          remapUserIds(BOARDING_INVOICES_DATA, uidMap)
        );
        return BOARDING_INVOICES_DATA.length;
      },
    },
    // 13. Randevular
    {
      label: "Randevular ekleniyor",
      collectionName: `${clubPath}/appointments`,
      run: async () => {
        await batchWrite(`${clubPath}/appointments`, remapUserIds(APPOINTMENTS_DATA, uidMap));
        return APPOINTMENTS_DATA.length;
      },
    },
    // 14. Gözlemler
    {
      label: "Gözlemler ekleniyor",
      collectionName: `${clubPath}/observations`,
      run: async () => {
        await batchWrite(`${clubPath}/observations`, remapUserIds(OBSERVATIONS_DATA, uidMap));
        return OBSERVATIONS_DATA.length;
      },
    },
    // 15. Eğitmen notları
    {
      label: "Eğitmen notları ekleniyor",
      collectionName: `${clubPath}/trainerNotes`,
      run: async () => {
        await batchWrite(`${clubPath}/trainerNotes`, remapUserIds(TRAINER_NOTES_DATA, uidMap));
        return TRAINER_NOTES_DATA.length;
      },
    },
    // 16. Yarışmalar / Etkinlikler
    {
      label: "Yarışma/etkinlikler ekleniyor",
      collectionName: `${clubPath}/competitions`,
      run: async () => {
        await batchWrite(`${clubPath}/competitions`, COMPETITIONS_DATA);
        return COMPETITIONS_DATA.length;
      },
    },
    // 17. Yarışma kayıtları
    {
      label: "Yarışma kayıtları ekleniyor",
      collectionName: `${clubPath}/competitionEntries`,
      run: async () => {
        await batchWrite(
          `${clubPath}/competitionEntries`,
          remapUserIds(COMPETITION_ENTRIES_DATA, uidMap)
        );
        return COMPETITION_ENTRIES_DATA.length;
      },
    },
    // 18. Üyelik türleri
    {
      label: "Üyelik türleri ekleniyor",
      collectionName: `${clubPath}/membershipTypes`,
      run: async () => {
        await batchWrite(`${clubPath}/membershipTypes`, MEMBERSHIP_TYPES_DATA);
        return MEMBERSHIP_TYPES_DATA.length;
      },
    },
    // 19. Üyelik abonelikleri
    {
      label: "Üyelik abonelikleri ekleniyor",
      collectionName: `${clubPath}/membershipSubs`,
      run: async () => {
        await batchWrite(`${clubPath}/membershipSubs`, remapUserIds(MEMBERSHIP_SUBS_DATA, uidMap));
        return MEMBERSHIP_SUBS_DATA.length;
      },
    },
    // 20. Duyurular
    {
      label: "Duyurular ekleniyor",
      collectionName: `${clubPath}/announcements`,
      run: async () => {
        await batchWrite(`${clubPath}/announcements`, remapUserIds(ANNOUNCEMENTS_DATA, uidMap));
        return ANNOUNCEMENTS_DATA.length;
      },
    },
    // 21. Bildirimler
    {
      label: "Bildirimler ekleniyor",
      collectionName: `${clubPath}/notifications`,
      run: async () => {
        await batchWrite(`${clubPath}/notifications`, remapUserIds(NOTIFICATIONS_DATA, uidMap));
        return NOTIFICATIONS_DATA.length;
      },
    },
    // 22. At belgeleri
    {
      label: "At belgeleri ekleniyor",
      collectionName: `${clubPath}/horseDocuments`,
      run: async () => {
        await batchWrite(`${clubPath}/horseDocuments`, HORSE_DOCUMENTS_DATA);
        return HORSE_DOCUMENTS_DATA.length;
      },
    },
    // 23. Ders paketi sablonlari
    {
      label: "Paket sablonlari ekleniyor",
      collectionName: `${clubPath}/packageTemplates`,
      run: async () => {
        await batchWrite(`${clubPath}/packageTemplates`, PACKAGE_TEMPLATES_DATA);
        return PACKAGE_TEMPLATES_DATA.length;
      },
    },
    // 24. Misafir gezinti talepleri
    {
      label: "Misafir gezintileri ekleniyor",
      collectionName: `${clubPath}/guestRides`,
      run: async () => {
        await batchWrite(`${clubPath}/guestRides`, remapUserIds(GUEST_RIDES_DATA, uidMap));
        return GUEST_RIDES_DATA.length;
      },
    },
    // 25. Gunluk cikis/lonj kayitlari
    {
      label: "Gunluk cikis kayitlari ekleniyor",
      collectionName: `${clubPath}/horseActivityLogs`,
      run: async () => {
        await batchWrite(`${clubPath}/horseActivityLogs`, remapUserIds(HORSE_ACTIVITY_LOGS_DATA, uidMap));
        return HORSE_ACTIVITY_LOGS_DATA.length;
      },
    },
    // 26. Uye belgeleri
    {
      label: "Uye belgeleri ekleniyor",
      collectionName: `${clubPath}/memberDocuments`,
      run: async () => {
        await batchWrite(`${clubPath}/memberDocuments`, remapUserIds(MEMBER_DOCUMENTS_DATA, uidMap));
        return MEMBER_DOCUMENTS_DATA.length;
      },
    },
    // 27. Pansiyoner kaynaklari
    {
      label: "Pansiyoner kaynaklari ekleniyor",
      collectionName: `${clubPath}/boarderResources`,
      run: async () => {
        await batchWrite(`${clubPath}/boarderResources`, remapUserIds(BOARDER_RESOURCES_DATA, uidMap));
        return BOARDER_RESOURCES_DATA.length;
      },
    },
  ];
}

// ============================================================
// TEMİZLENECEK ALT KOLEKSİYONLAR
// ============================================================

const SUB_COLLECTIONS = [
  "horses",
  "arenas",
  "stockItems",
  "feedingPlans",
  "healthRecords",
  "equipment",
  "equipmentAssignments",
  "lessonPackages",
  "payments",
  "boardingInvoices",
  "appointments",
  "observations",
  "trainerNotes",
  "competitions",
  "competitionEntries",
  "membershipTypes",
  "membershipSubs",
  "announcements",
  "notifications",
  "horseDocuments",
  "trainingPlans",
  "stockMovements",
  "tasks",
  "packageTemplates",
  "guestRides",
  "horseActivityLogs",
  "memberDocuments",
  "boarderResources",
];

// ============================================================
// DURUM İKONU BİLEŞENİ
// ============================================================

function StatusIcon({ status }: { status: StepStatus }) {
  switch (status) {
    case "pending":
      return <Circle className="h-5 w-5 text-muted-foreground/40" />;
    case "running":
      return <Loader2 className="h-5 w-5 animate-spin text-primary" />;
    case "done":
      return <CheckCircle className="h-5 w-5 text-green-500" />;
    case "error":
      return <AlertTriangle className="h-5 w-5 text-red-500" />;
  }
}

// ============================================================
// ANA SAYFA BİLEŞENİ
// ============================================================

export default function SeedPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [steps, setSteps] = useState<SeedStep[]>([]);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [cleanDone, setCleanDone] = useState(false);

  const isRunning = isSeeding || isCleaning;

  const updateStep = useCallback(
    (index: number, update: Partial<SeedStep>) => {
      setSteps((prev) =>
        prev.map((s, i) => (i === index ? { ...s, ...update } : s))
      );
    },
    []
  );

  // ----------------------------------------------------------
  // VERİ YÜKLEME
  // ----------------------------------------------------------
  async function runSeed() {
    if (!user) {
      toast({
        title: "Hata",
        description: "Oturum açmanız gerekiyor.",
        variant: "destructive",
      });
      return;
    }

    setIsSeeding(true);
    setIsDone(false);
    setCleanDone(false);

    // ── 0. Önce Firebase Auth kullanıcıları oluştur, UID mapping al ──
    logger.info("Firebase Auth kullanıcıları oluşturuluyor...");

    const preparingStep: SeedStep = {
      label: "Firebase Auth kullanıcıları oluşturuluyor",
      collectionName: "Firebase Auth + users",
      status: "running",
      count: 0,
    };
    setSteps([preparingStep]);

    let uidMap: Record<string, string>;
    try {
      const res = await fetch("/api/create-users", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "create-users API hatası");
      uidMap = (data.uidMap as Record<string, string>) ?? {};
      // user_admin → mevcut giriş yapan kullanıcının UID'si
      uidMap["user_admin"] = user.uid;

      logger.info("UID mapping alındı", {
        mappedUsers: Object.keys(uidMap).length,
      });

      setSteps([{ ...preparingStep, status: "done", count: Object.keys(uidMap).length }]);
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.error("create-users API hatası", { error: msg });
      setSteps([{ ...preparingStep, status: "error", error: msg }]);
      toast({
        title: "Hata",
        description: `Kullanıcılar oluşturulamadı: ${msg}`,
        variant: "destructive",
      });
      setIsSeeding(false);
      return;
    }

    // ── Veri yükleme adımları ──
    const stepDefs = buildStepDefinitions(uidMap);

    const initialSteps: SeedStep[] = [
      { ...preparingStep, status: "done", count: Object.keys(uidMap).length },
      ...stepDefs.map((def) => ({
        label: def.label,
        collectionName: def.collectionName.replace("{uid}", user.uid),
        status: "pending" as StepStatus,
        count: 0,
      })),
    ];
    setSteps(initialSteps);

    logger.info("Seed işlemi başlatılıyor", {
      uid: user.uid,
      totalSteps: stepDefs.length,
    });

    let completedCount = 0;
    const stepOffset = 1; // İlk adım (Auth) zaten tamamlandı

    for (let i = 0; i < stepDefs.length; i++) {
      const def = stepDefs[i];
      updateStep(i + stepOffset, { status: "running" });
      logger.info(`Adım ${i + 1}/${stepDefs.length}: ${def.label}`, {
        collection: def.collectionName,
      });

      try {
        const count = await def.run(user.uid);
        updateStep(i + stepOffset, { status: "done", count });
        completedCount++;
        logger.info(`Adım ${i + 1} tamamlandı`, { count });
      } catch (error) {
        const msg = error instanceof Error ? error.message : String(error);
        updateStep(i + stepOffset, { status: "error", error: msg });
        logger.error(`Adım ${i + 1} hatası: ${def.label}`, { error: msg });
        toast({
          title: "Hata",
          description: `${def.label}: ${msg}`,
          variant: "destructive",
        });
      }
    }

    setIsSeeding(false);

    if (completedCount === stepDefs.length) {
      setIsDone(true);
      logger.info("Seed işlemi başarıyla tamamlandı", {
        totalSteps: stepDefs.length,
      });
      toast({
        title: "Başarılı",
        description: "Tüm demo veriler Firestore'a yüklendi!",
      });
    } else {
      logger.warn("Seed işlemi kısmi başarıyla tamamlandı", {
        completed: completedCount,
        total: stepDefs.length,
      });
      toast({
        title: "Kısmi Başarı",
        description: `${completedCount}/${stepDefs.length} adım tamamlandı.`,
        variant: "destructive",
      });
    }
  }

  // ----------------------------------------------------------
  // VERİ TEMİZLEME
  // ----------------------------------------------------------
  async function clearData() {
    if (!confirm("Tüm demo verileri silmek istediğinizden emin misiniz?"))
      return;

    setIsCleaning(true);
    setCleanDone(false);
    logger.info("Temizleme işlemi başlatılıyor");

    try {
      let totalDeleted = 0;

      for (const col of SUB_COLLECTIONS) {
        const path = `clubs/${CLUB_ID}/${col}`;
        logger.info(`Siliniyor: ${path}`);
        const count = await batchDelete(path);
        totalDeleted += count;
        logger.info(`${path}: ${count} belge silindi`);
      }

      // Eski user_* ID'li kullanıcı belgelerini temizle
      const oldSeedIds = USER_DATA.map((u) => u.id);
      for (const seedId of oldSeedIds) {
        try {
          await deleteDoc(doc(db, "users", seedId));
          totalDeleted += 1;
        } catch {
          // Belge yoksa sorun değil
        }
      }
      logger.info("Eski user_* belgeleri temizlendi");

      // Kulüp belgesini sil
      await deleteDoc(doc(db, "clubs", CLUB_ID));
      totalDeleted += 1;
      logger.info("Kulüp belgesi silindi");

      setSteps([]);
      setIsDone(false);
      setCleanDone(true);

      toast({
        title: "Temizlendi",
        description: `Toplam ${totalDeleted} belge silindi.`,
      });
      logger.info("Temizleme işlemi tamamlandı", { totalDeleted });
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      logger.error("Temizleme hatası", { error: msg });
      toast({
        title: "Hata",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsCleaning(false);
    }
  }

  // ----------------------------------------------------------
  // HESAPLANAN DEĞERLER
  // ----------------------------------------------------------
  const totalDocuments = steps.reduce((sum, s) => sum + s.count, 0);
  const completedSteps = steps.filter((s) => s.status === "done").length;
  const errorSteps = steps.filter((s) => s.status === "error").length;

  // ----------------------------------------------------------
  // RENDER
  // ----------------------------------------------------------
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="p-6 max-w-3xl mx-auto space-y-6"
    >
      {/* BAŞLIK */}
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Database className="h-6 w-6" />
          Demo Veri Yükleme
        </h1>
        <p className="text-muted-foreground mt-1">
          Firestore veritabanına demo veriler yükleyin. Bu işlem kulüp, atlar,
          manejler, stok, beslenme planları, sağlık kayıtları, ekipmanlar, ders
          paketleri, ödemeler, yarışma kayıtları, üyelik türleri, duyurular,
          paket sablonlari, misafir gezintileri, at aktivite kayitlari, uye
          belgeleri, pansiyoner kaynaklari ve daha fazlasını (
          {SUB_COLLECTIONS.length}+ koleksiyon) oluşturur. Mevcut kullanıcınız
          ADMIN rolüne yükseltilir. Temizleme işlemi {SUB_COLLECTIONS.length}{" "}
          alt koleksiyonu siler.
        </p>
      </div>

      {/* EYLEM BUTONLARI */}
      <div className="flex flex-wrap gap-3">
        <Button
          onClick={runSeed}
          disabled={isRunning}
          size="lg"
          className="gap-2"
        >
          {isSeeding ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Play className="h-5 w-5" />
          )}
          {isSeeding ? "Yükleniyor..." : "Demo Verileri Yükle"}
        </Button>

        <Button
          onClick={clearData}
          disabled={isRunning}
          variant="destructive"
          size="lg"
          className="gap-2"
        >
          {isCleaning ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Trash2 className="h-5 w-5" />
          )}
          {isCleaning ? "Siliniyor..." : "Verileri Temizle"}
        </Button>
      </div>

      {/* İLERLEME ADIMLARI */}
      <AnimatePresence>
        {steps.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      İlerleme
                    </CardTitle>
                    <CardDescription>
                      {completedSteps}/{steps.length} adım tamamlandı
                      {errorSteps > 0 && ` (${errorSteps} hata)`}
                    </CardDescription>
                  </div>
                  {steps.length > 0 && (
                    <Badge
                      variant={
                        isDone
                          ? "default"
                          : errorSteps > 0
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {isDone
                        ? "Tamamlandı"
                        : isSeeding
                          ? "Devam ediyor"
                          : errorSteps > 0
                            ? "Hatalı"
                            : "Bekliyor"}
                    </Badge>
                  )}
                </div>
                {/* İlerleme çubuğu */}
                <div className="w-full bg-muted rounded-full h-2 mt-2 overflow-hidden">
                  <motion.div
                    className={`h-2 rounded-full ${
                      errorSteps > 0 ? "bg-red-500" : "bg-green-500"
                    }`}
                    initial={{ width: "0%" }}
                    animate={{
                      width: `${steps.length > 0 ? (completedSteps / steps.length) * 100 : 0}%`,
                    }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                  />
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {steps.map((step, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03, duration: 0.25 }}
                      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                        step.status === "running"
                          ? "bg-primary/5"
                          : step.status === "error"
                            ? "bg-red-50 dark:bg-red-950/20"
                            : ""
                      }`}
                    >
                      <StatusIcon status={step.status} />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-medium ${
                              step.status === "done"
                                ? "text-green-700 dark:text-green-400"
                                : step.status === "error"
                                  ? "text-red-600 dark:text-red-400"
                                  : step.status === "running"
                                    ? "text-primary"
                                    : "text-muted-foreground"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                        <span className="text-xs text-muted-foreground truncate block">
                          {step.collectionName}
                        </span>
                        {step.error && (
                          <span className="text-xs text-red-500 block mt-0.5">
                            {step.error}
                          </span>
                        )}
                      </div>

                      {step.status === "done" && (
                        <Badge variant="secondary" className="text-xs shrink-0">
                          {step.count} kayıt
                        </Badge>
                      )}
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ÖZET KARTI */}
      <AnimatePresence>
        {isDone && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <Card className="border-green-200 dark:border-green-800">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-green-700 dark:text-green-400">
                  <BarChart3 className="h-5 w-5" />
                  Özet
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950/30">
                    <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                      {completedSteps}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Tamamlanan Adım
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950/30">
                    <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                      {totalDocuments}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Toplam Belge
                    </div>
                  </div>
                  <div className="text-center p-3 rounded-lg bg-green-50 dark:bg-green-950/30">
                    <div className="text-2xl font-bold text-green-700 dark:text-green-400">
                      {SUB_COLLECTIONS.length}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Koleksiyon
                    </div>
                  </div>
                </div>

                <Separator className="my-4" />

                <div className="space-y-1.5">
                  {steps
                    .filter((s) => s.status === "done" && s.count > 0)
                    .map((step, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="text-muted-foreground">
                          {step.label
                            .replace(" ekleniyor", "")
                            .replace(" oluşturuluyor", "")
                            .replace(" yapılıyor", "")}
                        </span>
                        <span className="font-medium">{step.count}</span>
                      </div>
                    ))}
                </div>
              </CardContent>
              <CardFooter>
                <div className="flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                  <Shield className="h-4 w-4" />
                  <span>
                    Kullanıcınız ADMIN rolüne yükseltildi. Sayfayı yenileyip sol
                    menüden kulüp verilerinizi görüntüleyebilirsiniz.
                  </span>
                </div>
              </CardFooter>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TEMİZLEME TAMAMLANDI */}
      <AnimatePresence>
        {cleanDone && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="border-amber-200 dark:border-amber-800">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 text-amber-700 dark:text-amber-400">
                  <Trash2 className="h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-medium">
                      Tüm demo veriler başarıyla temizlendi.
                    </p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Tekrar yüklemek için &quot;Demo Verileri Yükle&quot;
                      butonunu kullanabilirsiniz.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
