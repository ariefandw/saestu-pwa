import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { interventions } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const childId = searchParams.get("childId");
    const puskesmasId = searchParams.get("puskesmasId");

    const rows = childId
      ? await db
          .select()
          .from(interventions)
          .where(eq(interventions.childId, childId))
          .orderBy(desc(interventions.date))
      : puskesmasId
        ? await db
            .select()
            .from(interventions)
            .where(eq(interventions.puskesmasId, puskesmasId))
            .orderBy(desc(interventions.date))
        : await db.select().from(interventions).orderBy(desc(interventions.date));

    return NextResponse.json({ interventions: rows });
  } catch (error) {
    console.error("Error fetching interventions:", error);
    return NextResponse.json({ error: "Gagal memuat data intervensi." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["master", "puskesmas", "kader"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const [created] = await db
      .insert(interventions)
      .values({
        childId: String(body.childId),
        posyanduId: String(body.posyanduId),
        puskesmasId: String(body.puskesmasId),
        type: body.type,
        notes: String(body.notes ?? ""),
        date: new Date(body.date),
        status: body.status === "completed" ? "completed" : "pending",
        createdBy: String(body.createdBy || auth.user.uid),
      })
      .returning();

    return NextResponse.json({ id: created.id, intervention: created }, { status: 201 });
  } catch (error) {
    console.error("Error adding intervention:", error);
    return NextResponse.json({ error: "Gagal menyimpan intervensi." }, { status: 500 });
  }
}
