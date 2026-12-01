import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { children, measurements } from "@/db/schema";
import { requireAuth } from "@/lib/auth";
import { syncChildLatestMeasurement } from "@/lib/measurement-sync";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const { id } = await context.params;
    const body = await req.json();

    const [existing] = await db
      .select()
      .from(measurements)
      .where(eq(measurements.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Data pengukuran tidak ditemukan." }, { status: 404 });
    }

    // Parent users may only save AI recommendation for their own child's measurement
    const isAiOnlyUpdate =
      body.aiRecommendation !== undefined &&
      body.date === undefined &&
      body.weight === undefined &&
      body.height === undefined &&
      body.notes === undefined;

    if (auth.user.role === "parent") {
      if (!isAiOnlyUpdate) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      const [child] = await db
        .select({ parentId: children.parentId })
        .from(children)
        .where(eq(children.id, existing.childId))
        .limit(1);
      if (!child || child.parentId !== auth.user.uid) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const updated = await db.transaction(async (tx) => {
      const updateData: Record<string, any> = {};
      if (body.date !== undefined) updateData.date = new Date(body.date);
      if (body.weight !== undefined) updateData.weight = Number(body.weight);
      if (body.height !== undefined) updateData.height = Number(body.height);
      if (body.notes !== undefined) updateData.notes = body.notes;
      if (body.aiRecommendation !== undefined) {
        updateData.aiRecommendation = body.aiRecommendation;
      }

      const [row] = await tx
        .update(measurements)
        .set(updateData)
        .where(eq(measurements.id, id))
        .returning();

      if (!isAiOnlyUpdate) {
        await syncChildLatestMeasurement(tx, existing.childId);
      }
      return row;
    });

    return NextResponse.json({ measurement: updated });
  } catch (error) {
    console.error("Error updating measurement:", error);
    return NextResponse.json({ error: "Gagal memperbarui pengukuran." }, { status: 500 });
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

    const deleted = await db.transaction(async (tx) => {
      const [row] = await tx
        .delete(measurements)
        .where(eq(measurements.id, id))
        .returning();

      if (!row) return null;
      await syncChildLatestMeasurement(tx, row.childId);
      return row;
    });

    if (!deleted) {
      return NextResponse.json({ error: "Data pengukuran tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Error deleting measurement:", error);
    return NextResponse.json({ error: "Gagal menghapus pengukuran." }, { status: 500 });
  }
}
