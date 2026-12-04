import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const q = (sp.get("q") || "").trim();
    const filter = sp.get("filter") || "all";
    const page = Math.max(1, Number(sp.get("page")) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize")) || 20));
    const offset = (page - 1) * pageSize;

    const now = Date.now();
    const threeDaysLater = now + 3 * 24 * 60 * 60 * 1000;

    const where: string[] = [];
    const params: Array<string | number> = [];

    if (q) {
      where.push("(u.username LIKE ? OR u.phone LIKE ? OR u.email LIKE ? OR u.display_name LIKE ? OR u.school_name LIKE ?)");
      const like = `%${q}%`;
      params.push(like, like, like, like, like);
    }

    if (filter === "free") {
      where.push("u.tier = 'free' AND u.role != 'admin'");
    } else if (filter === "vip") {
      where.push("(u.tier = 'pro' OR u.tier = 'school') AND (u.tier_expires_at IS NULL OR u.tier_expires_at > ?)");
      params.push(now);
    } else if (filter === "expiring") {
      where.push("(u.tier = 'pro' OR u.tier = 'school') AND u.tier_expires_at IS NOT NULL AND u.tier_expires_at BETWEEN ? AND ?");
      params.push(now, threeDaysLater);
    } else if (filter === "locked") {
      where.push("u.is_locked = 1");
    }

    const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
    const db = getDb();

    const countRow = db.prepare(`SELECT COUNT(*) as total FROM users u ${whereSql}`).get(...params) as { total: number };
    const rows = db
      .prepare(
        `SELECT u.id, u.username, u.phone, u.email, u.avatar_url, u.auth_provider, u.display_name, u.role, u.tier, u.tier_expires_at,
                u.ai_used_count, u.is_locked, u.admin_note, u.grade, u.school_name, u.created_at, u.last_login_at,
                (SELECT COUNT(*) FROM exam_attempts a WHERE a.user_id = u.id) as attempts_count,
                (SELECT ROUND(AVG(score_10), 1) FROM exam_attempts a WHERE a.user_id = u.id) as avg_score,
                (SELECT COALESCE(SUM(o.amount_vnd), 0) FROM orders o WHERE o.user_id = u.id AND o.status = 'paid') as total_spent
         FROM users u ${whereSql}
         ORDER BY u.created_at DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, pageSize, offset) as Array<Record<string, unknown>>;

    return NextResponse.json({
      success: true,
      users: rows.map((r) => ({ ...r, is_locked: Boolean(r.is_locked) })),
      total: countRow?.total || 0,
      page,
      totalPages: Math.max(1, Math.ceil((countRow?.total || 0) / pageSize)),
    });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json({ success: false, error: "Không tải được danh sách người dùng." }, { status: 500 });
  }
}
