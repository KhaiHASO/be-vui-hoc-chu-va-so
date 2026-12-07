import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { buildVietQrUrl, getAllSettings, getDb } from "@/lib/db";

function extractBankInfo(settings: Record<string, string>) {
  return {
    bank_bin: settings.bank_bin || "970405",
    bank_name: settings.bank_name || "Agribank",
    bank_account_no: settings.bank_account_no || "5900205275181",
    bank_account_name: settings.bank_account_name || "NGUYEN THI PHUONG ANH",
    support_zalo: settings.support_zalo || "",
  };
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
  return NextResponse.json({
    success: true,
    orders: enriched,
    bankInfo: extractBankInfo(settings),
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Vui lòng đăng nhập tài khoản phụ huynh trước khi tạo đơn nâng cấp." },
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
      | {
          id: number;
          name: string;
          price_vnd: number;
          duration_days: number;
          tier: "pro" | "school";
          ai_quota?: number;
        }
      | undefined;

    if (!plan) {
      return NextResponse.json({ success: false, error: "Không tìm thấy gói cước này." }, { status: 404 });
    }

    const settings = getAllSettings();
    const now = Date.now();
    const cutoff24h = now - 24 * 60 * 60 * 1000;

    // Chống tạo trùng đơn spam: tái sử dụng đơn đang chờ trong 24h cho cùng gói
    const existingPending = db
      .prepare(
        `SELECT * FROM orders
         WHERE user_id = ? AND plan_id = ? AND status IN ('pending', 'waiting_confirm') AND created_at >= ?
         ORDER BY created_at DESC LIMIT 1`
      )
      .get(user.id, plan.id, cutoff24h) as Record<string, unknown> | undefined;

    if (existingPending) {
      const qrUrl = buildVietQrUrl(
        settings,
        Number(existingPending.amount_vnd || plan.price_vnd),
        String(existingPending.order_code || "")
      );
      return NextResponse.json(
        {
          success: true,
          reused: true,
          order: { ...existingPending, qrUrl },
          bankInfo: extractBankInfo(settings),
        },
        { status: 200 }
      );
    }

    const aiQuota = Math.max(0, Math.round(Number(plan.ai_quota ?? 30)));
    let createdOrderId = 0;
    let finalOrderCode = "";

    for (let attempt = 0; attempt < 5; attempt++) {
      const maxRow = db.prepare("SELECT COALESCE(MAX(id), 0) as maxId FROM orders").get() as { maxId: number };
      const nextSeq = 1001 + (maxRow?.maxId || 0) + attempt;
      const candidateCode = `BVH${nextSeq}`;
      try {
        const info = db
          .prepare(
            `INSERT INTO orders (
              order_code, user_id, phone, student_name, plan_id, plan_name,
              amount_vnd, duration_days, tier, ai_quota, status, payment_method, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 'vietqr', ?)`
          )
          .run(
            candidateCode,
            user.id,
            user.phone || user.email || user.username,
            user.display_name,
            plan.id,
            plan.name,
            plan.price_vnd,
            plan.duration_days,
            plan.tier,
            aiQuota,
            now
          );
        createdOrderId = Number(info.lastInsertRowid);
        finalOrderCode = candidateCode;
        break;
      } catch (insertErr: unknown) {
        const msg = insertErr instanceof Error ? insertErr.message : String(insertErr);
        if (msg.includes("UNIQUE") && attempt < 4) {
          continue;
        }
        throw insertErr;
      }
    }

    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(createdOrderId) as Record<string, unknown>;
    const qrUrl = buildVietQrUrl(settings, plan.price_vnd, finalOrderCode);

    return NextResponse.json(
      {
        success: true,
        reused: false,
        order: { ...order, qrUrl },
        bankInfo: extractBankInfo(settings),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/payments/orders error:", err);
    return NextResponse.json({ success: false, error: "Không thể tạo đơn hàng thanh toán." }, { status: 500 });
  }
}
