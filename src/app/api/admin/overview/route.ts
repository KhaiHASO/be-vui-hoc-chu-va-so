import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getRealStats } from "@/lib/realAccessLogger";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const db = getDb();

    const qBySubjectLevel = db
      .prepare(
        `SELECT subject, level, COUNT(*) as total, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active
         FROM exam_questions GROUP BY subject, level ORDER BY subject, level`
      )
      .all() as Array<{ subject: string; level: number; total: number; active: number }>;

    const attemptStats = db
      .prepare(
        `SELECT COUNT(*) as totalAttempts,
                COALESCE(ROUND(AVG(score_10), 2), 0) as avgScore,
                SUM(CASE WHEN score_10 >= 8 THEN 1 ELSE 0 END) as excellentCount
         FROM exam_attempts`
      )
      .get() as { totalAttempts: number; avgScore: number; excellentCount: number };

    const userStats = db
      .prepare(
        `SELECT COUNT(*) as totalUsers,
                SUM(CASE WHEN tier = 'pro' OR tier = 'school' THEN 1 ELSE 0 END) as paidUsers,
                SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as studentsCount
         FROM users`
      )
      .get() as { totalUsers: number; paidUsers: number; studentsCount: number };

    const recentAttempts = db
      .prepare(
        `SELECT id, student_name, subject, mode, total_questions, correct_count, score_10, duration_sec, created_at
         FROM exam_attempts ORDER BY created_at DESC LIMIT 8`
      )
      .all();

    const { stats: trafficStats } = getRealStats();

    return NextResponse.json({
      success: true,
      admin,
      questionsBreakdown: qBySubjectLevel,
      totalQuestions: qBySubjectLevel.reduce((acc, r) => acc + r.total, 0),
      activeQuestions: qBySubjectLevel.reduce((acc, r) => acc + (r.active || 0), 0),
      attemptStats,
      userStats,
      recentAttempts,
      trafficStats,
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json({ success: false, error: "Lỗi tải dữ liệu tổng quan." }, { status: 500 });
  }
}
