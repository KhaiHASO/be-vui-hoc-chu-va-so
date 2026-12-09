import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getAllSettings, getDb, logAdminAudit } from "@/lib/db";

const ALLOWED_KEYS = new Set([
  "paywall_enabled",
  "demo_free_all",
  "guest_free_letters",
  "guest_free_numbers",
  "guest_free_strokes",
  "guest_free_digraphs",
  "guest_workbook_pages",
  "guest_hk1_questions",
  "guest_hk1_daily_limit",
  "free_letters",
  "free_numbers",
  "free_strokes",
  "free_digraphs",
  "free_workbook_pages",
  "free_hk1_questions",
  "free_hk1_daily_limit",
  "free_ai_quota",
  "pro_ai_quota",
  "bank_bin",
  "bank_name",
  "bank_account_no",
  "bank_account_name",
  "support_zalo",
  "webhook_secret",
  "google_client_id",
  "google_client_secret",
  "facebook_app_id",
  "facebook_app_secret",
]);

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }
  return NextResponse.json({ success: true, settings: getAllSettings() });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const updates = body.settings && typeof body.settings === "object" ? body.settings : body;
    const db = getDb();
    const now = Date.now();
    const stmt = db.prepare(
      `INSERT INTO system_settings (key, value, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
    );

    const changedKeys: string[] = [];
    for (const [k, v] of Object.entries(updates)) {
      if (!ALLOWED_KEYS.has(k)) continue;
      stmt.run(k, String(v ?? "").trim(), now);
      changedKeys.push(k);
    }

    if (changedKeys.length > 0) {
      logAdminAudit(admin.id, admin.username, "UPDATE_SETTINGS", changedKeys.join(", "), "Cập nhật cấu hình hệ thống");
    }

    return NextResponse.json({ success: true, settings: getAllSettings() });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json({ success: false, error: "Không lưu được cấu hình." }, { status: 500 });
  }
}
