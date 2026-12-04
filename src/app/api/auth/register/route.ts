import { NextRequest, NextResponse } from "next/server";
import { getDb, hashPassword } from "@/lib/db";
import { createUserSession, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const displayName = String(body.displayName || "").trim() || username;
    const grade = String(body.grade || "Lớp 1").trim();
    const schoolName = String(body.schoolName || "").trim();

    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
      return NextResponse.json(
        { success: false, error: "Tên đăng nhập từ 3–30 ký tự (chữ thường, số, dấu chấm hoặc gạch dưới)." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Mật khẩu cần tối thiểu 6 ký tự." },
        { status: 400 }
      );
    }

    const db = getDb();
    const exists = db.prepare("SELECT id FROM users WHERE LOWER(username) = ?").get(username);
    if (exists) {
      return NextResponse.json(
        { success: false, error: "Tên đăng nhập này đã có người sử dụng." },
        { status: 409 }
      );
    }

    const now = Date.now();
    const info = db
      .prepare(
        `INSERT INTO users (username, password_hash, display_name, role, tier, grade, school_name, created_at)
         VALUES (?, ?, ?, 'student', 'free', ?, ?, ?)`
      )
      .run(username, hashPassword(password), displayName, grade, schoolName, now);

    const userId = Number(info.lastInsertRowid);
    const { token, expiresAt } = createUserSession(userId);

    const user = {
      id: userId,
      username,
      display_name: displayName,
      role: "student" as const,
      tier: "free" as const,
      grade,
      school_name: schoolName,
      created_at: now,
      last_login_at: now,
    };

    const res = NextResponse.json({ success: true, user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: new Date(expiresAt),
    });
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ success: false, error: "Không thể đăng ký tài khoản." }, { status: 500 });
  }
}
