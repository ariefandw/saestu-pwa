import { NextRequest, NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { children } from "@/db/schema";
import { requireAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireAuth();
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const posyanduId = searchParams.get("posyanduId");
    const parentId = searchParams.get("parentId");

    if (auth.user.role === "parent") {
      const rows = await db
        .select()
        .from(children)
        .where(eq(children.parentId, auth.user.uid))
        .orderBy(asc(children.name));
      return NextResponse.json({ children: rows });
    }

    const rows = posyanduId
      ? await db
          .select()
          .from(children)
          .where(eq(children.posyanduId, posyanduId))
          .orderBy(asc(children.name))
      : parentId
        ? await db
            .select()
            .from(children)
            .where(eq(children.parentId, parentId))
            .orderBy(asc(children.name))
        : await db.select().from(children).orderBy(asc(children.name));

    return NextResponse.json({ children: rows });
  } catch (error) {
    console.error("Error fetching children:", error);
    return NextResponse.json({ error: "Gagal memuat data anak." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["master", "puskesmas", "kader"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const [created] = await db
      .insert(children)
      .values({
        name: String(body.name),
        nik: String(body.nik ?? ""),
        gender: body.gender === "P" ? "P" : "L",
        pob: String(body.pob ?? ""),
        dob: new Date(body.dob),
        parentName: String(body.parentName ?? ""),
        parentId: body.parentId ? String(body.parentId) : null,
        posyanduId: String(body.posyanduId),
        initialWeight: Number(body.initialWeight),
        initialHeight: Number(body.initialHeight),
      })
      .returning();

    return NextResponse.json({ id: created.id, child: created }, { status: 201 });
  } catch (error) {
    console.error("Error adding child:", error);
    return NextResponse.json({ error: "Gagal menambah data anak." }, { status: 500 });
  }
}
