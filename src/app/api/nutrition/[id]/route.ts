import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { masterFoods } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["master", "puskesmas"]);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    await db.delete(masterFoods).where(eq(masterFoods.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting master food:", error);
    return NextResponse.json({ error: "Gagal menghapus data pangan." }, { status: 500 });
  }
}
