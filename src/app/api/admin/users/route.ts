import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const db = getDb();
    const users = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.role, u.tier, u.grade, u.school_name, u.created_at, u.last_login_at,
                (SELECT COUNT(*) FROM exam_attempts a WHERE a.user_id = u.id) as attempts_count,
                (SELECT ROUND(AVG(score_10), 1) FROM exam_attempts a WHERE a.user_id = u.id) as avg_score
         FROM users u ORDER BY u.created_at DESC LIMIT 200`
      )
      .all();

    return NextResponse.json({ success: true, users });
  } catch (err) {
    console.error("GET /api/admin/users error:", err);
    return NextResponse.json({ success: false, error: "Không tải được danh sách người dùng." }, { status: 500 });
  }
}
