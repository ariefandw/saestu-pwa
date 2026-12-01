import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ uid: string }> }
) {
  const auth = await requireAuth(["master", "puskesmas"]);
  if ("error" in auth) return auth.error;

  try {
    const { uid } = await context.params;
    await db.delete(users).where(eq(users.uid, uid));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting user:", error);
    return NextResponse.json({ error: "Gagal menghapus pengguna." }, { status: 500 });
  }
}
