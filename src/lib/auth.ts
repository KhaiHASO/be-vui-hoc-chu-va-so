import crypto from "crypto";
import { cookies } from "next/headers";
import { getDb, getAllSettings, getVietnamDateKey, hashPassword } from "@/lib/db";
import type { UserProfile, EntitlementsInfo } from "@/types/hk1";

export const SESSION_COOKIE_NAME = "bevui_session";
const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 ngày
const MAX_ACTIVE_SESSIONS_PER_USER = 3; // Chống chia sẻ 1 tài khoản VIP cho cả lớp

export function createUserSession(userId: number): { token: string; expiresAt: number } {
  const db = getDb();
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  // Dọn phiên hết hạn cũ
  db.prepare("DELETE FROM sessions WHERE expires_at < ?").run(now);

  // Giới hạn tối đa 3 thiết bị đồng thời/tài khoản (đẩy thiết bị cũ nhất ra nếu vượt)
  const existing = db
    .prepare("SELECT token FROM sessions WHERE user_id = ? ORDER BY created_at DESC")
    .all(userId) as Array<{ token: string }>;
  if (existing.length >= MAX_ACTIVE_SESSIONS_PER_USER) {
    const toRemove = existing.slice(MAX_ACTIVE_SESSIONS_PER_USER - 1);
    const delStmt = db.prepare("DELETE FROM sessions WHERE token = ?");
    for (const s of toRemove) delStmt.run(s.token);
  }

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
        `SELECT u.id, u.username, u.phone, u.email, u.avatar_url, u.auth_provider, u.display_name, u.role, u.tier, u.tier_expires_at,
                u.ai_used_count, u.ai_quota_bonus, u.is_locked, u.admin_note, u.grade, u.school_name, u.created_at, u.last_login_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ? AND s.expires_at > ?`
      )
      .get(token, now) as (Omit<UserProfile, "is_locked"> & { is_locked: number }) | undefined;

    if (!row || row.is_locked) return null;

    // Tự động hạ gói nếu VIP đã hết hạn
    let effectiveTier = row.tier;
    if (
      (row.tier === "pro" || row.tier === "school") &&
      row.tier_expires_at &&
      row.tier_expires_at < now &&
      row.role !== "admin"
    ) {
      db.prepare("UPDATE users SET tier = 'free' WHERE id = ?").run(row.id);
      effectiveTier = "free";
    }

    return {
      ...row,
      tier: effectiveTier,
      is_locked: Boolean(row.is_locked),
    };
  } catch {
    return null;
  }
}

export async function requireAdminUser(): Promise<UserProfile | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") return null;
  return user;
}

export function computeEntitlements(user: UserProfile | null, clientIp: string = ""): EntitlementsInfo {
  const settings = getAllSettings();
  const paywallEnabled = settings.paywall_enabled !== "false";
  const demoFreeAll = settings.demo_free_all === "true";
  const paywallActive = paywallEnabled && !demoFreeAll;

  const now = Date.now();
  const isUserVip =
    Boolean(user) &&
    (user!.role === "admin" ||
      ((user!.tier === "pro" || user!.tier === "school") && (!user!.tier_expires_at || user!.tier_expires_at > now)));

  const effectiveTier: EntitlementsInfo["effectiveTier"] = !user
    ? "guest"
    : isUserVip
    ? user.tier === "school"
      ? "school"
      : "pro"
    : "free";

  const db = getDb();
  const todayVn = getVietnamDateKey(now);

  let hk1DailyUsed = 0;
  if (user) {
    const r = db
      .prepare("SELECT COUNT(*) as cnt FROM usage_logs WHERE feature = 'hk1_attempt' AND date_vn = ? AND user_id = ?")
      .get(todayVn, user.id) as { cnt: number };
    hk1DailyUsed = r?.cnt || 0;
  } else if (clientIp) {
    const r = db
      .prepare(
        "SELECT COUNT(*) as cnt FROM usage_logs WHERE feature = 'hk1_attempt' AND date_vn = ? AND user_id IS NULL AND client_ip = ?"
      )
      .get(todayVn, clientIp) as { cnt: number };
    hk1DailyUsed = r?.cnt || 0;
  }

  if (!paywallActive || isUserVip) {
    return {
      effectiveTier,
      isVip: isUserVip || !paywallActive,
      paywallActive,
      demoFreeAll,
      tierExpiresAt: user?.tier_expires_at ?? null,
      allowedLetters: 29,
      allowedNumbers: 10,
      allowedStrokes: 11,
      allowedDigraphs: 14,
      allowedWorkbookPages: 48,
      canAccessLevel23: true,
      canAccessMockExam: true,
      canSeeExplanations: true,
      hk1DailyLimit: 999,
      hk1DailyUsed,
      hk1QuestionLimit: 10,
      aiQuotaLimit:
        user?.role === "admin"
          ? 9999
          : user && (user.ai_quota_bonus || 0) > 0
          ? user.ai_quota_bonus!
          : Number(settings.pro_ai_quota || 100),
      aiUsedCount: user?.ai_used_count ?? 0,
    };
  }

  if (!user) {
    return {
      effectiveTier: "guest",
      isVip: false,
      paywallActive: true,
      demoFreeAll: false,
      tierExpiresAt: null,
      allowedLetters: Number(settings.guest_free_letters || 3),
      allowedNumbers: Number(settings.guest_free_numbers || 2),
      allowedStrokes: Number(settings.guest_free_strokes || 2),
      allowedDigraphs: Number(settings.guest_free_digraphs || 2),
      allowedWorkbookPages: Number(settings.guest_workbook_pages || 3),
      canAccessLevel23: false,
      canAccessMockExam: false,
      canSeeExplanations: false,
      hk1DailyLimit: Number(settings.guest_hk1_daily_limit || 1),
      hk1DailyUsed,
      hk1QuestionLimit: Number(settings.guest_hk1_questions || 5),
      aiQuotaLimit: 0,
      aiUsedCount: 0,
    };
  }

  return {
    effectiveTier: "free",
    isVip: false,
    paywallActive: true,
    demoFreeAll: false,
    tierExpiresAt: null,
    allowedLetters: Number(settings.free_letters || 5),
    allowedNumbers: Number(settings.free_numbers || 3),
    allowedStrokes: Number(settings.free_strokes || 3),
    allowedDigraphs: Number(settings.free_digraphs || 3),
    allowedWorkbookPages: Number(settings.free_workbook_pages || 5),
    canAccessLevel23: false,
    canAccessMockExam: false,
    canSeeExplanations: false,
    hk1DailyLimit: Number(settings.free_hk1_daily_limit || 1),
    hk1DailyUsed,
    hk1QuestionLimit: Number(settings.free_hk1_questions || 5),
    aiQuotaLimit: Number(settings.free_ai_quota || 2),
    aiUsedCount: user.ai_used_count || 0,
  };
}

export function grantUserVipDays(
  userId: number,
  days: number,
  tier: "pro" | "school" = "pro",
  aiQuotaBonus: number = 0
): number {
  const db = getDb();
  const row = db.prepare("SELECT tier, tier_expires_at FROM users WHERE id = ?").get(userId) as
    | { tier: string; tier_expires_at: number | null }
    | undefined;
  const now = Date.now();
  const baseTime =
    row && (row.tier === "pro" || row.tier === "school") && row.tier_expires_at && row.tier_expires_at > now
      ? row.tier_expires_at
      : now;
  const newExpiresAt = baseTime + days * 24 * 60 * 60 * 1000;
  const bonus = Math.max(0, Math.round(Number(aiQuotaBonus) || 0));
  if (bonus > 0) {
    db.prepare(
      "UPDATE users SET tier = ?, tier_expires_at = ?, ai_quota_bonus = COALESCE(ai_quota_bonus, 0) + ? WHERE id = ?"
    ).run(tier, newExpiresAt, bonus, userId);
  } else {
    db.prepare("UPDATE users SET tier = ?, tier_expires_at = ? WHERE id = ?").run(tier, newExpiresAt, userId);
  }
  return newExpiresAt;
}

export function upsertOAuthUser(params: {
  provider: "google" | "facebook";
  providerId: string;
  email: string;
  displayName: string;
  avatarUrl: string;
}): { userId: number; locked?: boolean } {
  const db = getDb();
  const { provider, providerId, email, displayName, avatarUrl } = params;
  const cleanEmail = email.trim().toLowerCase();
  const now = Date.now();

  let existing = db
    .prepare("SELECT id, is_locked, display_name FROM users WHERE auth_provider = ? AND provider_id = ? LIMIT 1")
    .get(provider, providerId) as { id: number; is_locked: number; display_name: string } | undefined;

  if (!existing && cleanEmail) {
    existing = db
      .prepare("SELECT id, is_locked, display_name FROM users WHERE LOWER(email) = ? LIMIT 1")
      .get(cleanEmail) as { id: number; is_locked: number; display_name: string } | undefined;
  }

  if (existing) {
    if (existing.is_locked) {
      return { userId: existing.id, locked: true };
    }
    db.prepare(
      `UPDATE users
       SET email = CASE WHEN ? != '' THEN ? ELSE email END,
           avatar_url = CASE WHEN ? != '' THEN ? ELSE avatar_url END,
           auth_provider = ?,
           provider_id = ?,
           last_login_at = ?
       WHERE id = ?`
    ).run(cleanEmail, cleanEmail, avatarUrl, avatarUrl, provider, providerId, now, existing.id);
    return { userId: existing.id };
  }

  const prefix = provider === "google" ? "gg" : "fb";
  const uniqueUsername = `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
  const randomPasswordHash = hashPassword(crypto.randomBytes(24).toString("hex"));
  const finalName = displayName.trim() || (cleanEmail ? cleanEmail.split("@")[0] : `Phụ huynh ${prefix.toUpperCase()}`);

  const info = db
    .prepare(
      `INSERT INTO users (
        username, phone, email, avatar_url, auth_provider, provider_id,
        password_hash, display_name, role, tier, grade, school_name, created_at, last_login_at
      ) VALUES (?, '', ?, ?, ?, ?, ?, ?, 'student', 'free', 'Lớp 1', '', ?, ?)`
    )
    .run(uniqueUsername, cleanEmail, avatarUrl, provider, providerId, randomPasswordHash, finalName, now, now);

  return { userId: Number(info.lastInsertRowid) };
}
