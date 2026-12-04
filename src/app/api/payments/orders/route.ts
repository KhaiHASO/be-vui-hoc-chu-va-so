import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAllSettings, getDb } from "@/lib/db";

function buildVietQrUrl(
  settings: Record<string, string>,
  amountVnd: number,
  orderCode: string
): string {
  const bankBin = (settings.bank_bin || "").trim();
  const accountNo = (settings.bank_account_no || "").trim();
  const accountName = (settings.bank_account_name || "BE VUI HOC CHU VA SO").trim();
  if (!bankBin || !accountNo) return "";
  return `https://img.vietqr.io/image/${encodeURIComponent(bankBin)}-${encodeURIComponent(accountNo)}-compact2.png?amount=${amountVnd}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(accountName)}`;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Chưa đăng nhập." }, { status: 401 });
  }
  const db = getDb();
  const orders = db
    .prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 20")
    .all(user.id);
  const settings = getAllSettings();
  const enriched = (orders as Array<Record<string, unknown>>).map((o) => ({
    ...o,
    qrUrl: buildVietQrUrl(settings, Number(o.amount_vnd || 0), String(o.order_code || "")),
  }));
  return NextResponse.json({ success: true, orders: enriched });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Vui lòng đăng nhập SĐT phụ huynh trước khi tạo đơn nâng cấp." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const planId = Number(body.planId);
    if (!Number.isInteger(planId) || planId <= 0) {
      return NextResponse.json({ success: false, error: "Gói nâng cấp không hợp lệ." }, { status: 400 });
    }

    const db = getDb();
    const plan = db
      .prepare("SELECT * FROM pricing_plans WHERE id = ? AND is_active = 1")
      .get(planId) as
      | { id: number; name: string; price_vnd: number; duration_days: number; tier: "pro" | "school" }
      | undefined;

    if (!plan) {
      return NextResponse.json({ success: false, error: "Không tìm thấy gói cước này." }, { status: 404 });
    }

    const maxRow = db.prepare("SELECT COALESCE(MAX(id), 0) as maxId FROM orders").get() as { maxId: number };
    const nextSeq = 1001 + (maxRow?.maxId || 0);
    const orderCode = `BVH${nextSeq}`;
    const now = Date.now();

    const info = db
      .prepare(
        `INSERT INTO orders (
          order_code, user_id, phone, student_name, plan_id, plan_name,
          amount_vnd, duration_days, tier, status, payment_method, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'vietqr', ?)`
      )
      .run(
        orderCode,
        user.id,
        user.phone || user.username,
        user.display_name,
        plan.id,
        plan.name,
        plan.price_vnd,
        plan.duration_days,
        plan.tier,
        now
      );

    const orderId = Number(info.lastInsertRowid);
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as Record<string, unknown>;
    const settings = getAllSettings();
    const qrUrl = buildVietQrUrl(settings, plan.price_vnd, orderCode);

    return NextResponse.json(
      {
        success: true,
        order: { ...order, qrUrl },
        bankInfo: {
          bank_bin: settings.bank_bin || "970422",
          bank_name: settings.bank_name || "MB Bank",
          bank_account_no: settings.bank_account_no || "",
          bank_account_name: settings.bank_account_name || "BE VUI HOC CHU VA SO",
          support_zalo: settings.support_zalo || "",
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/payments/orders error:", err);
    return NextResponse.json({ success: false, error: "Không thể tạo đơn hàng thanh toán." }, { status: 500 });
  }
}
