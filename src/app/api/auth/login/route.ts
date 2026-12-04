import { NextRequest, NextResponse } from "next/server";
import { getDb, verifyPassword } from "@/lib/db";
import { createUserSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import type { UserProfile } from "@/types/hk1";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!username || !password) {
      return NextResponse.json(
        { success: false, error: "Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu." },
        { status: 400 }
      );
    }

    const db = getDb();
    const userRow = db
      .prepare(
        `SELECT id, username, password_hash, display_name, role, tier, grade, school_name, created_at, last_login_at
         FROM users WHERE LOWER(username) = ?`
      )
      .get(username) as (UserProfile & { password_hash: string }) | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return NextResponse.json(
        { success: false, error: "Tên đăng nhập hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const { token, expiresAt } = createUserSession(userRow.id);
    const { password_hash: _, ...safeUser } = userRow;

    const res = NextResponse.json({ success: true, user: safeUser });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: new Date(expiresAt),
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ success: false, error: "Lỗi máy chủ khi đăng nhập." }, { status: 500 });
  }
}
