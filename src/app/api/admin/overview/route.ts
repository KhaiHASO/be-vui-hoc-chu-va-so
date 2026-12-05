import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getAllSettings, getDb, getVietnamDateKey } from "@/lib/db";
import { getRealStats } from "@/lib/realAccessLogger";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const db = getDb();
    const now = Date.now();
    const todayKey = getVietnamDateKey(now);
    const monthPrefix = todayKey.slice(0, 7); // YYYY-MM

    // Mốc đầu ngày VN & đầu tháng VN (UTC+7 -> UTC)
    const startOfTodayMs = new Date(`${todayKey}T00:00:00+07:00`).getTime();
    const startOfMonthMs = new Date(`${monthPrefix}-01T00:00:00+07:00`).getTime();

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
                SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as studentsCount,
                SUM(CASE WHEN (tier = 'pro' OR tier = 'school') AND (tier_expires_at IS NULL OR tier_expires_at > ?) AND role != 'admin' THEN 1 ELSE 0 END) as activeVipUsers,
                SUM(CASE WHEN is_locked = 1 THEN 1 ELSE 0 END) as lockedUsers
         FROM users`
      )
      .get(now) as { totalUsers: number; studentsCount: number; activeVipUsers: number; lockedUsers: number };

    const revenueStats = db
      .prepare(
        `SELECT COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_vnd ELSE 0 END), 0) as totalRevenue,
                COALESCE(SUM(CASE WHEN status = 'paid' AND paid_at >= ? THEN amount_vnd ELSE 0 END), 0) as monthRevenue,
                COALESCE(SUM(CASE WHEN status = 'paid' AND paid_at >= ? THEN amount_vnd ELSE 0 END), 0) as todayRevenue,
                SUM(CASE WHEN status IN ('pending', 'waiting_confirm') THEN 1 ELSE 0 END) as pendingOrdersCount,
                SUM(CASE WHEN status = 'paid' AND amount_vnd > 0 THEN 1 ELSE 0 END) as paidOrdersCount
         FROM orders`
      )
      .get(startOfMonthMs, startOfTodayMs) as {
      totalRevenue: number;
      monthRevenue: number;
      todayRevenue: number;
      pendingOrdersCount: number;
      paidOrdersCount: number;
    };

    const pendingOrders = db
      .prepare(
        `SELECT id, order_code, phone, student_name, plan_name, amount_vnd, duration_days, status, created_at
         FROM orders WHERE status IN ('pending', 'waiting_confirm') ORDER BY created_at DESC LIMIT 6`
      )
      .all();

    const recentAttempts = db
      .prepare(
        `SELECT id, student_name, subject, mode, total_questions, correct_count, score_10, duration_sec, created_at
         FROM exam_attempts ORDER BY created_at DESC LIMIT 6`
      )
      .all();

    // Chuỗi 14 ngày gần nhất: doanh thu + học sinh đăng ký
    const paidOrderRows = db
      .prepare("SELECT amount_vnd, paid_at FROM orders WHERE status = 'paid' AND paid_at IS NOT NULL AND paid_at >= ?")
      .all(now - 14 * 24 * 60 * 60 * 1000) as Array<{ amount_vnd: number; paid_at: number }>;

    const regRows = db
      .prepare("SELECT created_at FROM users WHERE role = 'student' AND created_at >= ?")
      .all(now - 14 * 24 * 60 * 60 * 1000) as Array<{ created_at: number }>;

    const dailyMap = new Map<string, { date: string; revenue: number; registrations: number }>();
    for (let i = 13; i >= 0; i--) {
      const k = getVietnamDateKey(now - i * 24 * 60 * 60 * 1000);
      dailyMap.set(k, { date: k, revenue: 0, registrations: 0 });
    }
    for (const o of paidOrderRows) {
      const k = getVietnamDateKey(o.paid_at);
      const item = dailyMap.get(k);
      if (item) item.revenue += Number(o.amount_vnd || 0);
    }
    for (const u of regRows) {
      const k = getVietnamDateKey(u.created_at);
      const item = dailyMap.get(k);
      if (item) item.registrations += 1;
    }

    const { stats: trafficStats } = getRealStats();
    const settings = getAllSettings();
    const waitingConfirmRow = db
      .prepare("SELECT COUNT(*) as cnt FROM orders WHERE status = 'waiting_confirm'")
      .get() as { cnt: number };

    return NextResponse.json({
      success: true,
      admin,
      questionsBreakdown: qBySubjectLevel,
      totalQuestions: qBySubjectLevel.reduce((acc, r) => acc + r.total, 0),
      activeQuestions: qBySubjectLevel.reduce((acc, r) => acc + (r.active || 0), 0),
      attemptStats,
      userStats,
      revenueStats,
      paymentStatus: {
        configured: Boolean((settings.bank_account_no || "").trim() && (settings.bank_bin || "").trim()),
        bank_name: settings.bank_name || "",
        bank_account_no: settings.bank_account_no || "",
        bank_account_name: settings.bank_account_name || "",
        waitingConfirmCount: waitingConfirmRow?.cnt || 0,
      },
      pendingOrders,
      recentAttempts,
      dailySeries: Array.from(dailyMap.values()),
      trafficStats,
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json({ success: false, error: "Lỗi tải dữ liệu tổng quan." }, { status: 500 });
  }
}
