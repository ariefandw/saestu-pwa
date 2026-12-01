import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { posyandus } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const puskesmasId = searchParams.get("puskesmasId");

    const rows = puskesmasId
      ? await db
          .select()
          .from(posyandus)
          .where(eq(posyandus.puskesmasId, puskesmasId))
          .orderBy(asc(posyandus.name))
      : await db.select().from(posyandus).orderBy(asc(posyandus.name));

    return NextResponse.json({ posyandus: rows });
  } catch (error) {
    console.error("Error fetching posyandus:", error);
    return NextResponse.json({ error: "Gagal memuat data posyandu." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["master", "puskesmas"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const [created] = await db
      .insert(posyandus)
      .values({
        name: String(body.name),
        village: String(body.village ?? ""),
        district: String(body.district ?? ""),
        address: String(body.address ?? ""),
        puskesmasId: String(body.puskesmasId),
      })
      .returning();

    return NextResponse.json({ id: created.id, posyandu: created }, { status: 201 });
  } catch (error) {
    console.error("Error adding posyandu:", error);
    return NextResponse.json({ error: "Gagal menambah posyandu." }, { status: 500 });
  }
}
