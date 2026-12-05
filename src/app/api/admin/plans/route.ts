import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb, logAdminAudit } from "@/lib/db";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }
  const db = getDb();
  const rows = db.prepare("SELECT * FROM pricing_plans ORDER BY sort_order ASC, id ASC").all() as Array<Record<string, unknown>>;
  const plans = rows.map((p) => ({
    ...p,
    ai_quota: Number(p.ai_quota ?? 30),
    features: JSON.parse(String(p.features_json || "[]")),
    is_popular: Boolean(p.is_popular),
    is_active: Boolean(p.is_active),
  }));
  return NextResponse.json({ success: true, plans });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const priceVnd = Math.max(0, Math.round(Number(body.price_vnd) || 0));
    const durationDays = Math.max(1, Math.round(Number(body.duration_days) || 30));
    const tier = body.tier === "school" ? "school" : "pro";
    const aiQuota = Math.max(0, Math.round(Number(body.ai_quota ?? 30)));
    const features = Array.isArray(body.features) ? body.features : [];
    const isPopular = body.is_popular ? 1 : 0;

    if (!code || !name) {
      return NextResponse.json({ success: false, error: "Thiếu mã gói hoặc tên gói." }, { status: 400 });
    }

    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO pricing_plans (code, name, description, price_vnd, duration_days, tier, ai_quota, features_json, is_popular, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 99)`
      )
      .run(code, name, description, priceVnd, durationDays, tier, aiQuota, JSON.stringify(features), isPopular);

    logAdminAudit(admin.id, admin.username, "CREATE_PLAN", code, `${name} (${priceVnd}đ / ${durationDays} ngày / ${aiQuota} AI)`);
    return NextResponse.json({ success: true, id: Number(info.lastInsertRowid) }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/plans error:", err);
    return NextResponse.json({ success: false, error: "Không thể tạo gói cước (có thể trùng mã gói)." }, { status: 500 });
  }
}
