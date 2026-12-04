import { NextRequest, NextResponse } from "next/server";
import { getDb, hashPassword } from "@/lib/db";
import { createUserSession, SESSION_COOKIE_NAME } from "@/lib/auth";

export function normalizeVietnamPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("84") && digits.length >= 11) {
    digits = "0" + digits.slice(2);
  }
  return digits;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawPhone = String(body.phone || "").trim();
    const rawUsername = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const displayName = String(body.displayName || "").trim();
    const grade = String(body.grade || "Lớp 1").trim();
    const schoolName = String(body.schoolName || "").trim();

    let phone = "";
    let username = "";

    if (rawPhone) {
      phone = normalizeVietnamPhone(rawPhone);
      if (!/^0\d{8,10}$/.test(phone)) {
        return NextResponse.json(
          { success: false, error: "Số điện thoại phụ huynh không hợp lệ (cần 9–11 chữ số, bắt đầu bằng 0)." },
          { status: 400 }
        );
      }
      username = phone;
    } else if (/^[a-z0-9_.-]{3,30}$/.test(rawUsername)) {
      username = rawUsername;
    } else {
      return NextResponse.json(
        { success: false, error: "Vui lòng nhập Số điện thoại phụ huynh hợp lệ." },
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
    const exists = db
      .prepare("SELECT id FROM users WHERE LOWER(username) = ? OR (phone != '' AND phone = ?)")
      .get(username, phone || "__none__");
    if (exists) {
      return NextResponse.json(
        { success: false, error: "Số điện thoại hoặc tên đăng nhập này đã được đăng ký." },
        { status: 409 }
      );
    }

    const finalDisplayName = displayName || (phone ? `Phụ huynh ${phone.slice(-4)}` : username);
    const now = Date.now();
    const info = db
      .prepare(
        `INSERT INTO users (username, phone, password_hash, display_name, role, tier, grade, school_name, created_at)
         VALUES (?, ?, ?, ?, 'student', 'free', ?, ?, ?)`
      )
      .run(username, phone, hashPassword(password), finalDisplayName, grade, schoolName, now);

    const userId = Number(info.lastInsertRowid);
    const { token, expiresAt } = createUserSession(userId);

    const user = {
      id: userId,
      username,
      phone,
      display_name: finalDisplayName,
      role: "student" as const,
      tier: "free" as const,
      tier_expires_at: null,
      ai_used_count: 0,
      is_locked: false,
      admin_note: "",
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
