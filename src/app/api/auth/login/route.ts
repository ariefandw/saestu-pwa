import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  SESSION_COOKIE_NAME,
  getSessionCookieOptions,
  signSession,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email dan kata sandi wajib diisi." },
        { status: 400 }
      );
    }

    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!row) {
      return NextResponse.json(
        { error: "Email atau kata sandi yang Anda masukkan salah." },
        { status: 401 }
      );
    }

    const isValid = await verifyPassword(password, row.passwordHash);
    if (!isValid) {
      return NextResponse.json(
        { error: "Email atau kata sandi yang Anda masukkan salah." },
        { status: 401 }
      );
    }

    const token = await signSession({ uid: row.uid, role: row.role });
    const user = {
      uid: row.uid,
      email: row.email,
      name: row.name,
      role: row.role,
      posyanduId: row.posyanduId,
      puskesmasId: row.puskesmasId,
      createdAt: row.createdAt,
    };

    const res = NextResponse.json({ user });
    res.cookies.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions(req));
    return res;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan pada sistem. Silakan coba lagi." },
      { status: 500 }
    );
  }
}
