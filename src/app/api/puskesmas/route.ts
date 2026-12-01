import { NextRequest, NextResponse } from "next/server";
import { asc } from "drizzle-orm";
import { db } from "@/db";
import { puskesmas } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const rows = await db
      .select()
      .from(puskesmas)
      .orderBy(asc(puskesmas.name));
    return NextResponse.json({ puskesmas: rows });
  } catch (error) {
    console.error("Error fetching puskesmas:", error);
    return NextResponse.json({ error: "Gagal memuat data puskesmas." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["master"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const [created] = await db
      .insert(puskesmas)
      .values({
        name: String(body.name),
        address: String(body.address ?? ""),
        headName: String(body.headName ?? ""),
        district: String(body.district ?? ""),
      })
      .returning();

    return NextResponse.json({ id: created.id, puskesmas: created }, { status: 201 });
  } catch (error) {
    console.error("Error adding puskesmas:", error);
    return NextResponse.json({ error: "Gagal menambah puskesmas." }, { status: 500 });
  }
}
