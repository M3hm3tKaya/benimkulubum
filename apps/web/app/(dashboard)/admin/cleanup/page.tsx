"use client";

import { useState } from "react";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Trash2, Loader2, CheckCircle, CalendarX, MessageSquare } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/use-toast";

type DeleteResult = { count: number; collectionName: string };

export default function CleanupPage() {
  const { userData } = useAuth();
  const { toast } = useToast();
  const clubId = userData?.clubId;

  // Placeholder user cleanup state
  const [userLoading, setUserLoading] = useState(false);
  const [userResults, setUserResults] = useState<{ id: string; email?: string; status: string }[]>([]);
  const [userDone, setUserDone] = useState(false);

  // Appointments cleanup state (appointments + related data)
  const [apptsLoading, setApptsLoading] = useState(false);
  const [apptsResult, setApptsResult] = useState<DeleteResult[] | null>(null);
  const [apptsConfirmOpen, setApptsConfirmOpen] = useState(false);

  // Feedbacks cleanup state
  const [feedbacksLoading, setFeedbacksLoading] = useState(false);
  const [feedbacksResult, setFeedbacksResult] = useState<DeleteResult[] | null>(null);
  const [feedbacksConfirmOpen, setFeedbacksConfirmOpen] = useState(false);

  // ---- Placeholder users cleanup ----
  async function handleUserCleanup() {
    setUserLoading(true);
    const res: typeof userResults = [];
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      for (const d of usersSnap.docs) {
        if (d.id.startsWith("user_")) {
          try {
            const data = d.data();
            await deleteDoc(doc(db, "users", d.id));
            res.push({ id: d.id, email: data.email, status: "silindi" });
          } catch (e) {
            res.push({ id: d.id, status: `hata: ${e}` });
          }
        }
      }
      setUserResults(res);
      setUserDone(true);
    } catch (e) {
      setUserResults([{ id: "-", status: `Genel hata: ${e}` }]);
    } finally {
      setUserLoading(false);
    }
  }

  // ---- Helper: delete all documents in a club subcollection ----
  async function deleteAllInCollection(collectionName: string): Promise<number> {
    if (!clubId) return 0;
    const snap = await getDocs(collection(db, "clubs", clubId, collectionName));
    let count = 0;
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
      count++;
    }
    return count;
  }

  // ---- Appointments + related data cleanup ----
  async function handleDeleteAppointments() {
    if (!clubId) {
      toast({ title: "Hata", description: "Kulup bilgisi bulunamadi.", variant: "destructive" });
      return;
    }
    setApptsLoading(true);
    setApptsConfirmOpen(false);
    try {
      const appointmentsCount = await deleteAllInCollection("appointments");
      const notesCount = await deleteAllInCollection("trainerNotes");
      const trainerFeedbacksCount = await deleteAllInCollection("trainerFeedbacks");
      const slotReservationsCount = await deleteAllInCollection("slotReservations");
      const tasksCount = await deleteAllInCollection("tasks");
      const results: DeleteResult[] = [
        { count: appointmentsCount, collectionName: "appointments" },
        { count: notesCount, collectionName: "trainerNotes" },
        { count: trainerFeedbacksCount, collectionName: "trainerFeedbacks" },
        { count: slotReservationsCount, collectionName: "slotReservations" },
        { count: tasksCount, collectionName: "tasks" },
      ];
      setApptsResult(results);
      toast({
        title: "Tamamlandi",
        description: `${results.reduce((a, b) => a + b.count, 0)} kayit silindi.`,
      });
    } catch (e) {
      toast({ title: "Hata", description: String(e), variant: "destructive" });
    } finally {
      setApptsLoading(false);
    }
  }

  // ---- Feedbacks (trainerFeedbacks + feedbacks) ----
  async function handleDeleteFeedbacks() {
    if (!clubId) {
      toast({ title: "Hata", description: "Kulup bilgisi bulunamadi.", variant: "destructive" });
      return;
    }
    setFeedbacksLoading(true);
    setFeedbacksConfirmOpen(false);
    try {
      const trainerFeedbacksCount = await deleteAllInCollection("trainerFeedbacks");
      const feedbacksCount = await deleteAllInCollection("feedbacks");
      setFeedbacksResult([
        { count: trainerFeedbacksCount, collectionName: "trainerFeedbacks" },
        { count: feedbacksCount, collectionName: "feedbacks" },
      ]);
      toast({
        title: "Tamamlandi",
        description: `${trainerFeedbacksCount + feedbacksCount} geri bildirim silindi.`,
      });
    } catch (e) {
      toast({ title: "Hata", description: String(e), variant: "destructive" });
    } finally {
      setFeedbacksLoading(false);
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* ---- Appointments + related data cleanup ---- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarX className="h-5 w-5" />
            Randevulari Sil
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Tum randevular ve iliskili veriler silinir: randevular, antrenor degerlendirmeleri,
            antrenor puanlamalari, saat kapatma talepleri ve seyis gorevleri. Sifirdan baslatmak
            icin kullanilir. Bu islem geri alinamaz.
          </p>

          {apptsResult ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-green-600">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">
                  Toplam {apptsResult.reduce((a, b) => a + b.count, 0)} kayit silindi
                </span>
              </div>
              <ul className="text-xs text-muted-foreground space-y-0.5 pl-7">
                {apptsResult.map((r) => (
                  <li key={r.collectionName}>
                    <code>{r.collectionName}</code>: {r.count} kayit
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Button
              onClick={() => setApptsConfirmOpen(true)}
              disabled={apptsLoading}
              variant="destructive"
            >
              {apptsLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Siliniyor...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Randevulari Sil
                </>
              )}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* ---- Feedbacks cleanup ---- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Geri Bildirimleri Sil
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Ogrencilerin antrenorlere verdigi puanlar (<code>trainerFeedbacks</code>) ve
            genel oneri/sikayet bildirimleri (<code>feedbacks</code>) silinir. Bu islem geri alinamaz.
          </p>

          {feedbacksResult ? (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">
                {feedbacksResult.reduce((a, b) => a + b.count, 0)} geri bildirim silindi (
                {feedbacksResult.map((r) => `${r.collectionName}: ${r.count}`).join(", ")})
              </span>
            </div>
          ) : (
            <Button
              onClick={() => setFeedbacksConfirmOpen(true)}
              disabled={feedbacksLoading}
              variant="destructive"
            >
              {feedbacksLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Siliniyor...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Geri Bildirimleri Sil
                </>
              )}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* ---- Placeholder users cleanup (existing) ---- */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trash2 className="h-5 w-5" />
            Placeholder Kullanicilari Temizle
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Firestore &quot;users&quot; koleksiyonundaki <code>user_</code> ile baslayan eski
            placeholder belgeleri siler. Gercek UID&apos;li belgeler korunur.
          </p>

          {!userDone ? (
            <Button onClick={handleUserCleanup} disabled={userLoading} variant="destructive">
              {userLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Siliniyor...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Temizligi Baslat
                </>
              )}
            </Button>
          ) : (
            <div className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">
                {userResults.filter((r) => r.status === "silindi").length} belge silindi
              </span>
            </div>
          )}

          {userResults.length > 0 && (
            <div className="border rounded-md overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-muted">
                  <tr>
                    <th className="text-left p-2">Belge ID</th>
                    <th className="text-left p-2">Email</th>
                    <th className="text-left p-2">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {userResults.map((r, i) => (
                    <tr key={i} className="border-t">
                      <td className="p-2 font-mono text-xs">{r.id}</td>
                      <td className="p-2 text-xs">{r.email || "-"}</td>
                      <td className="p-2 text-xs">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ---- Confirm dialog: appointments ---- */}
      <AlertDialog open={apptsConfirmOpen} onOpenChange={setApptsConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tum randevulari silmek istediginizden emin misiniz?</AlertDialogTitle>
            <AlertDialogDescription>
              Randevular, degerlendirmeler, antrenor puanlamalari, saat kapatma talepleri ve
              iliskili seyis gorevleri kalici olarak silinecek. Bu islem geri alinamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Vazgec</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAppointments} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Evet, Sil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ---- Confirm dialog: feedbacks ---- */}
      <AlertDialog open={feedbacksConfirmOpen} onOpenChange={setFeedbacksConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Geri bildirimleri silmek istediginizden emin misiniz?</AlertDialogTitle>
            <AlertDialogDescription>
              Tum antrenor puanlamalari ve oneri/sikayet bildirimleri kalici olarak silinecek. Bu islem geri alinamaz.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Vazgec</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteFeedbacks} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Evet, Sil
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
