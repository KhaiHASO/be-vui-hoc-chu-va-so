import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb, logAdminAudit } from "@/lib/db";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const planId = Number(id);
    if (!Number.isInteger(planId) || planId <= 0) {
      return NextResponse.json({ success: false, error: "ID gói không hợp lệ." }, { status: 400 });
    }

    const db = getDb();
    const existing = db.prepare("SELECT * FROM pricing_plans WHERE id = ?").get(planId) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ success: false, error: "Không tìm thấy gói cước." }, { status: 404 });
    }

    const body = await req.json();
    const name = body.name !== undefined ? String(body.name).trim() : existing.name;
    const description = body.description !== undefined ? String(body.description).trim() : existing.description;
    const priceVnd = body.price_vnd !== undefined ? Math.max(0, Math.round(Number(body.price_vnd))) : existing.price_vnd;
    const durationDays =
      body.duration_days !== undefined ? Math.max(1, Math.round(Number(body.duration_days))) : existing.duration_days;
    const isPopular = body.is_popular !== undefined ? (body.is_popular ? 1 : 0) : existing.is_popular;
    const isActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active;
    const aiQuota =
      body.ai_quota !== undefined ? Math.max(0, Math.round(Number(body.ai_quota))) : existing.ai_quota ?? 30;
    const featuresJson = Array.isArray(body.features) ? JSON.stringify(body.features) : existing.features_json;

    db.prepare(
      `UPDATE pricing_plans
       SET name = ?, description = ?, price_vnd = ?, duration_days = ?, ai_quota = ?, features_json = ?, is_popular = ?, is_active = ?
       WHERE id = ?`
    ).run(name, description, priceVnd, durationDays, aiQuota, featuresJson, isPopular, isActive, planId);

    logAdminAudit(admin.id, admin.username, "UPDATE_PLAN", String(existing.code), `${name}: ${priceVnd}đ / ${durationDays} ngày / ${aiQuota} AI`);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/admin/plans/[id] error:", err);
    return NextResponse.json({ success: false, error: "Không thể cập nhật gói cước." }, { status: 500 });
  }
}
