import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, requireAuth } from "@/lib/auth";

const publicUserColumns = {
  uid: users.uid,
  email: users.email,
  name: users.name,
  role: users.role,
  posyanduId: users.posyanduId,
  puskesmasId: users.puskesmasId,
  createdAt: users.createdAt,
};

export async function GET(req: NextRequest) {
  const auth = await requireAuth(["master", "puskesmas", "kader"]);
  if ("error" in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const puskesmasId = searchParams.get("puskesmasId");
    const posyanduId = searchParams.get("posyanduId");
    const role = searchParams.get("role") as
      | "master"
      | "puskesmas"
      | "kader"
      | "parent"
      | null;

    const conditions = [];
    if (puskesmasId) conditions.push(eq(users.puskesmasId, puskesmasId));
    if (posyanduId) conditions.push(eq(users.posyanduId, posyanduId));
    if (role) conditions.push(eq(users.role, role));

    const rows =
      conditions.length > 0
        ? await db
            .select(publicUserColumns)
            .from(users)
            .where(and(...conditions))
            .orderBy(desc(users.createdAt))
        : await db
            .select(publicUserColumns)
            .from(users)
            .orderBy(desc(users.createdAt));

    return NextResponse.json({ users: rows });
  } catch (error) {
    console.error("Error fetching users:", error);
    return NextResponse.json({ error: "Gagal memuat data pengguna." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(["master", "puskesmas", "kader"]);
  if ("error" in auth) return auth.error;

  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const role = body.role as "master" | "puskesmas" | "kader" | "parent";
    const posyanduId = body.posyanduId ? String(body.posyanduId) : null;
    const puskesmasId = body.puskesmasId ? String(body.puskesmasId) : null;

    if (!email || !password || !name || !role) {
      return NextResponse.json(
        { error: "Email, password, nama, dan role wajib diisi." },
        { status: 400 }
      );
    }

    if (auth.user.role === "kader" && role !== "parent") {
      return NextResponse.json(
        { error: "Kader hanya dapat membuat akun orang tua." },
        { status: 403 }
      );
    }
    if (auth.user.role === "puskesmas" && (role === "master" || role === "puskesmas")) {
      return NextResponse.json(
        { error: "Tidak memiliki izin membuat akun dengan role ini." },
        { status: 403 }
      );
    }

    const passwordHash = await hashPassword(password);

    const [created] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        name,
        role,
        posyanduId,
        puskesmasId,
      })
      .returning(publicUserColumns);

    return NextResponse.json({ uid: created.uid, user: created }, { status: 201 });
  } catch (error: any) {
    if (error?.code === "23505") {
      return NextResponse.json(
        { error: "Email sudah terdaftar." },
        { status: 409 }
      );
    }
    console.error("Error creating user:", error);
    return NextResponse.json({ error: "Gagal membuat akun pengguna." }, { status: 500 });
  }
}
