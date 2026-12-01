import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { children } from "@/db/schema";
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
      .from(children)
      .where(eq(children.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Data anak tidak ditemukan." }, { status: 404 });
    }
    if (auth.user.role === "parent" && row.parentId !== auth.user.uid) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json({ child: row });
  } catch (error) {
    console.error("Error fetching child detail:", error);
    return NextResponse.json({ error: "Gagal memuat data anak." }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["master", "puskesmas", "kader"]);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = await req.json();

    const updateData: Record<string, any> = {};
    if (body.name !== undefined) updateData.name = String(body.name);
    if (body.nik !== undefined) updateData.nik = String(body.nik);
    if (body.pob !== undefined) updateData.pob = String(body.pob);
    if (body.dob !== undefined) updateData.dob = new Date(body.dob);
    if (body.parentName !== undefined) updateData.parentName = String(body.parentName);
    if (body.parentId !== undefined) updateData.parentId = body.parentId ? String(body.parentId) : null;

    const [updated] = await db
      .update(children)
      .set(updateData)
      .where(eq(children.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Data anak tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ child: updated });
  } catch (error) {
    console.error("Error updating child:", error);
    return NextResponse.json({ error: "Gagal memperbarui data anak." }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(["master", "puskesmas", "kader"]);
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    await db.delete(children).where(eq(children.id, id));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting child:", error);
    return NextResponse.json({ error: "Gagal menghapus data anak." }, { status: 500 });
  }
}
