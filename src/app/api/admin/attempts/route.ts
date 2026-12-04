import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const subject = req.nextUrl.searchParams.get("subject") || "all";
    const limit = Math.min(Math.max(Number(req.nextUrl.searchParams.get("limit")) || 100, 1), 300);

    const db = getDb();
    const rows =
      subject === "toan" || subject === "tieng_viet"
        ? db
            .prepare(
              `SELECT id, user_id, student_name, subject, mode, total_questions, correct_count, score_10, duration_sec, breakdown_json, client_ip, created_at
               FROM exam_attempts WHERE subject = ? ORDER BY created_at DESC LIMIT ?`
            )
            .all(subject, limit)
        : db
            .prepare(
              `SELECT id, user_id, student_name, subject, mode, total_questions, correct_count, score_10, duration_sec, breakdown_json, client_ip, created_at
               FROM exam_attempts ORDER BY created_at DESC LIMIT ?`
            )
            .all(limit);

    const attempts = (rows as Array<Record<string, unknown>>).map((r) => ({
      ...r,
      breakdown: JSON.parse(String(r.breakdown_json || "[]")),
    }));

    return NextResponse.json({ success: true, attempts });
  } catch (err) {
    console.error("GET /api/admin/attempts error:", err);
    return NextResponse.json({ success: false, error: "Không tải được lịch sử bài làm." }, { status: 500 });
  }
}
