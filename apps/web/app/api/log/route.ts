import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const timestamp = new Date().toISOString();
    const level = body.level || "INFO";
    const message = body.message || "";
    const data = body.data ? JSON.stringify(body.data, null, 2) : "";

    // Bu log Next.js terminalinde gorunecek
    console.log(`\n[${timestamp}] [CLIENT:${level}] ${message}`);
    if (data) {
      console.log(data);
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
