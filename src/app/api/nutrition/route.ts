import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { masterFoods } from "@/db/schema";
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
          .from(masterFoods)
          .where(eq(masterFoods.puskesmasId, puskesmasId))
          .orderBy(asc(masterFoods.name))
      : await db.select().from(masterFoods).orderBy(asc(masterFoods.name));

    return NextResponse.json({ foods: rows });
  } catch (error) {
    console.error("Error fetching master foods:", error);
    return NextResponse.json({ error: "Gagal memuat data pangan lokal." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["master", "puskesmas"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const puskesmasId = String(body.puskesmasId);
    const foods = Array.isArray(body.foods) ? body.foods : [];

    if (!puskesmasId || foods.length === 0) {
      return NextResponse.json(
        { error: "puskesmasId dan daftar makanan wajib diisi." },
        { status: 400 }
      );
    }

    const values = foods.map((f: any) => ({
      code: String(f.code ?? ""),
      name: String(f.name),
      energyKJ: Number(f.energyKJ ?? 0),
      protein: Number(f.protein ?? 0),
      fat: Number(f.fat ?? 0),
      carbs: Number(f.carbs ?? 0),
      puskesmasId,
    }));

    await db.insert(masterFoods).values(values);

    return NextResponse.json({ ok: true, count: values.length }, { status: 201 });
  } catch (error) {
    console.error("Error adding master foods:", error);
    return NextResponse.json({ error: "Gagal menambah data pangan." }, { status: 500 });
  }
}
