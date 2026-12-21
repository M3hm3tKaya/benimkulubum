import { NextResponse } from "next/server";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "@benimkulubum/firebase/config";

export async function POST() {
  const results: { id: string; status: string; error?: string }[] = [];

  try {
    const usersSnap = await getDocs(collection(db, "users"));

    for (const d of usersSnap.docs) {
      if (d.id.startsWith("user_")) {
        try {
          await deleteDoc(doc(db, "users", d.id));
          results.push({ id: d.id, status: "deleted" });
        } catch (e) {
          results.push({ id: d.id, status: "error", error: String(e) });
        }
      }
    }

    return NextResponse.json({
      success: true,
      deleted: results.filter((r) => r.status === "deleted").length,
      errors: results.filter((r) => r.status === "error").length,
      results,
    });
  } catch (e) {
    return NextResponse.json({ success: false, error: String(e) });
  }
}
