import crypto from "crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import type { UserProfile } from "@/types/hk1";

export const SESSION_COOKIE_NAME = "bevui_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày

export function createUserSession(userId: number): { token: string; expiresAt: number } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  // Dọn phiên hết hạn cũ
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);
  db.prepare("INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)").run(
    token,
    userId,
    expiresAt,
    now
  );
  db.prepare("UPDATE users SET last_login_at = ? WHERE id = ?").run(now, userId);

  return { token, expiresAt };
}

export function deleteUserSession(token: string) {
  const db = getDb();
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const db = getDb();
    const now = Date.now();
    const row = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.role, u.tier, u.grade, u.school_name, u.created_at, u.last_login_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ? AND s.expires_at > ?`
      )
      .get(token, now) as UserProfile | undefined;

    return row ?? null;
  } catch {
    return null;
  }
}

export async function requireAdminUser(): Promise<UserProfile | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}
