import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb, logAdminAudit } from "@/lib/db";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  const db = getDb();
  const rows = db.prepare("SELECT * FROM vouchers ORDER BY created_at DESC LIMIT 100").all() as Array<Record<string, unknown>>;
  return NextResponse.json({
    success: true,
    vouchers: rows.map((v) => ({ ...v, is_active: Boolean(v.is_active) })),
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const rawCode = String(body.code || "").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
    const code = rawCode || `VIP${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const durationDays = Math.max(1, Math.round(Number(body.duration_days) || 30));
    const maxUses = Math.max(1, Math.round(Number(body.max_uses) || 1));
    const tier = body.tier === "school" ? "school" : "pro";
    const note = String(body.note || "").trim();

    const db = getDb();
    const info = db
      .prepare(
        `INSERT INTO vouchers (code, duration_days, tier, max_uses, used_count, is_active, note, created_at)
         VALUES (?, ?, ?, ?, 0, 1, ?, ?)`
      )
      .run(code, durationDays, tier, maxUses, note, Date.now());

    logAdminAudit(admin.id, admin.username, "CREATE_VOUCHER", code, `${durationDays} ngày (${maxUses} lượt)`);
    return NextResponse.json({ success: true, id: Number(info.lastInsertRowid), code }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/vouchers error:", err);
    return NextResponse.json({ success: false, error: "Không thể tạo mã kích hoạt (có thể trùng mã)." }, { status: 500 });
  }
}
