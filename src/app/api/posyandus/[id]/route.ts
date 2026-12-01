import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posyandus } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const [row] = await db
      .select()
      .from(posyandus)
      .where(eq(posyandus.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Posyandu tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ posyandu: row });
  } catch (error) {
    console.error("Error fetching posyandu detail:", error);
    return NextResponse.json({ error: "Gagal memuat detail posyandu." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["master", "puskesmas"]);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    await db.delete(posyandus).where(eq(posyandus.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting posyandu:", error);
    return NextResponse.json({ error: "Gagal menghapus posyandu." }, { status: 500 });
  }
}
