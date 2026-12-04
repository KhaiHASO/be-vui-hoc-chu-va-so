import { NextRequest, NextResponse } from "next/server";
import { getDb, verifyPassword } from "@/lib/db";
import { createUserSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import type { UserProfile } from "@/types/hk1";

function normalizeIdentifier(raw: string): { lower: string; phoneCandidate: string } {
  const trimmed = raw.trim();
  let digits = trimmed.replace(/\D/g, "");
  if (digits.startsWith("84") && digits.length >= 11) {
    digits = "0" + digits.slice(2);
  }
  return {
    lower: trimmed.toLowerCase(),
    phoneCandidate: digits.length >= 9 ? digits : "__no_phone__",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawIdentifier = String(body.phone || body.username || "").trim();
    const password = String(body.password || "");

    if (!rawIdentifier || !password) {
      return NextResponse.json(
        { success: false, error: "Vui lòng nhập Số điện thoại (hoặc tên đăng nhập) và mật khẩu." },
        { status: 400 }
      );
    }

    const { lower, phoneCandidate } = normalizeIdentifier(rawIdentifier);
    const db = getDb();
    const userRow = db
      .prepare(
        `SELECT id, username, phone, password_hash, display_name, role, tier, tier_expires_at,
                ai_used_count, is_locked, admin_note, grade, school_name, created_at, last_login_at
         FROM users WHERE LOWER(username) = ? OR (phone != '' AND phone = ?)`
      )
      .get(lower, phoneCandidate) as (Omit<UserProfile, "is_locked"> & { password_hash: string; is_locked: number }) | undefined;

    if (!userRow || !verifyPassword(password, userRow.password_hash)) {
      return NextResponse.json(
        { success: false, error: "Số điện thoại / tên đăng nhập hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    if (userRow.is_locked) {
      return NextResponse.json(
        { success: false, error: "Tài khoản này đang tạm khóa. Vui lòng liên hệ Quản trị viên để được hỗ trợ." },
        { status: 403 }
      );
    }

    const { token, expiresAt } = createUserSession(userRow.id);
    const { password_hash: _, is_locked: lockedNum, ...rest } = userRow;

    const res = NextResponse.json({
      success: true,
      user: { ...rest, is_locked: Boolean(lockedNum) },
    });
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
