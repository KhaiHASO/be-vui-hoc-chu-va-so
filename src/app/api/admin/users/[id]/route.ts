import { NextRequest, NextResponse } from "next/server";
import { grantUserVipDays, requireAdminUser } from "@/lib/auth";
import { getDb, hashPassword, logAdminAudit } from "@/lib/db";

function fetchAdminUserSnapshot(db: ReturnType<typeof getDb>, userId: number) {
  const row = db
    .prepare(
      `SELECT u.id, u.username, u.phone, u.email, u.avatar_url, u.auth_provider, u.display_name, u.role, u.tier, u.tier_expires_at,
              u.ai_used_count, u.ai_quota_bonus, u.is_locked, u.admin_note, u.grade, u.school_name, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM exam_attempts a WHERE a.user_id = u.id) as attempts_count,
              (SELECT ROUND(AVG(score_10), 1) FROM exam_attempts a WHERE a.user_id = u.id) as avg_score,
              (SELECT COALESCE(SUM(o.amount_vnd), 0) FROM orders o WHERE o.user_id = u.id AND o.status = 'paid') as total_spent
       FROM users u WHERE u.id = ?`
    )
    .get(userId) as Record<string, unknown> | undefined;
  return row ? { ...row, is_locked: Boolean(row.is_locked) } : null;
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json({ success: false, error: "ID người dùng không hợp lệ." }, { status: 400 });
    }

    const body = await req.json();
    const db = getDb();
    const existing = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ success: false, error: "Không tìm thấy người dùng." }, { status: 404 });
    }

    const targetName = String(existing.phone || existing.username);

    // 1. Gia hạn nhanh +N ngày VIP
    if (body.extendDays !== undefined) {
      const days = Math.round(Number(body.extendDays));
      if (days > 0) {
        const targetTier = body.tier === "school" ? "school" : "pro";
        const newExp = grantUserVipDays(userId, days, targetTier);
        logAdminAudit(admin.id, admin.username, "GRANT_VIP", targetName, `Cộng +${days} ngày ${targetTier.toUpperCase()}`);
        return NextResponse.json({
          success: true,
          tier_expires_at: newExp,
          user: fetchAdminUserSnapshot(db, userId),
        });
      }
    }

    // 2. Cộng thêm lượt AI chấm chữ
    if (body.addAiQuota !== undefined) {
      const addCount = Math.round(Number(body.addAiQuota));
      if (addCount > 0) {
        db.prepare("UPDATE users SET ai_quota_bonus = COALESCE(ai_quota_bonus, 0) + ? WHERE id = ?").run(
          addCount,
          userId
        );
        logAdminAudit(admin.id, admin.username, "ADD_AI_QUOTA", targetName, `Cộng thêm +${addCount} lượt AI`);
        return NextResponse.json({ success: true, user: fetchAdminUserSnapshot(db, userId) });
      }
    }

    // 3. Đặt lại số lượt AI đã dùng về 0
    if (body.resetAiUsed === true) {
      db.prepare("UPDATE users SET ai_used_count = 0 WHERE id = ?").run(userId);
      logAdminAudit(admin.id, admin.username, "RESET_AI_USED", targetName, "Reset số lượt AI đã dùng về 0");
      return NextResponse.json({ success: true, user: fetchAdminUserSnapshot(db, userId) });
    }

    // 4. Đặt lại mật khẩu cho phụ huynh
    if (body.newPassword !== undefined) {
      const newPass = String(body.newPassword || "");
      if (newPass.length < 6) {
        return NextResponse.json({ success: false, error: "Mật khẩu mới cần tối thiểu 6 ký tự." }, { status: 400 });
      }
      db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(newPass), userId);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
      logAdminAudit(admin.id, admin.username, "RESET_PASSWORD", targetName, "Đặt lại mật khẩu mới");
      return NextResponse.json({ success: true, user: fetchAdminUserSnapshot(db, userId) });
    }

    // 5. Cập nhật thông tin gói / quyền / khóa / ghi chú
    const tier = ["free", "pro", "school"].includes(body.tier) ? body.tier : existing.tier;
    const role = ["student", "teacher", "admin"].includes(body.role) ? body.role : existing.role;
    const isLocked = body.is_locked !== undefined ? (body.is_locked ? 1 : 0) : existing.is_locked;
    const adminNote = body.admin_note !== undefined ? String(body.admin_note) : existing.admin_note;

    if (userId === admin.id && role !== "admin") {
      return NextResponse.json({ success: false, error: "Không thể tự gỡ quyền Admin của chính bạn." }, { status: 400 });
    }
    if (userId === admin.id && isLocked) {
      return NextResponse.json({ success: false, error: "Không thể tự khóa tài khoản của chính bạn." }, { status: 400 });
    }

    let nextExpiresAt = existing.tier_expires_at;
    if (tier === "free") {
      nextExpiresAt = null;
    } else if ((tier === "pro" || tier === "school") && !existing.tier_expires_at) {
      nextExpiresAt = Date.now() + 30 * 24 * 60 * 60 * 1000;
    }

    db.prepare(
      "UPDATE users SET tier = ?, tier_expires_at = ?, role = ?, is_locked = ?, admin_note = ? WHERE id = ?"
    ).run(tier, nextExpiresAt, role, isLocked, adminNote, userId);

    if (isLocked) {
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
    }

    logAdminAudit(
      admin.id,
      admin.username,
      "UPDATE_USER",
      targetName,
      `tier=${tier}, role=${role}, locked=${Boolean(isLocked)}`
    );

    return NextResponse.json({ success: true, user: fetchAdminUserSnapshot(db, userId) });
  } catch (err) {
    console.error("PATCH /api/admin/users/[id] error:", err);
    return NextResponse.json({ success: false, error: "Không thể cập nhật tài khoản." }, { status: 500 });
  }
}
