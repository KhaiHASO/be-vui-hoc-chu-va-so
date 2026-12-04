import { NextRequest, NextResponse } from "next/server";
import { getAllSettings, getDb, logAdminAudit } from "@/lib/db";
import { grantUserVipDays } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const settings = getAllSettings();
    const expectedSecret = (settings.webhook_secret || "").trim();

    const authHeader = req.headers.get("authorization") || "";
    const customSecret = req.headers.get("x-webhook-secret") || "";
    const bearerToken = authHeader.replace(/^(Apikey|Bearer)\s+/i, "").trim();

    if (!expectedSecret || (bearerToken !== expectedSecret && customSecret !== expectedSecret)) {
      return NextResponse.json({ success: false, error: "Unauthorized webhook secret." }, { status: 401 });
    }

    const body = await req.json();
    // Hỗ trợ định dạng payload phổ biến của SePay / Casso
    const content = String(body.content || body.description || body.code || "").toUpperCase();
    const transferAmount = Number(body.transferAmount ?? body.amount ?? 0);
    const paymentRef = String(body.referenceCode || body.id || body.transactionId || "");

    const match = content.match(/BVH\s*([0-9]{3,8})/);
    if (!match) {
      return NextResponse.json({ success: true, ignored: true, reason: "Không thấy mã đơn BVH trong nội dung." });
    }

    const orderCode = `BVH${match[1]}`;
    const db = getDb();
    const order = db.prepare("SELECT * FROM orders WHERE UPPER(order_code) = ?").get(orderCode) as
      | {
          id: number;
          order_code: string;
          user_id: number;
          amount_vnd: number;
          duration_days: number;
          tier: "pro" | "school";
          status: string;
        }
      | undefined;

    if (!order) {
      return NextResponse.json({ success: true, ignored: true, reason: `Không tìm thấy đơn ${orderCode}.` });
    }

    if (order.status === "paid") {
      return NextResponse.json({ success: true, alreadyPaid: true, orderCode });
    }

    if (transferAmount < order.amount_vnd) {
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: `Số tiền chuyển (${transferAmount}) nhỏ hơn giá trị đơn (${order.amount_vnd}).`,
      });
    }

    const now = Date.now();
    db.exec("BEGIN");
    try {
      db.prepare(
        `UPDATE orders
         SET status = 'paid', payment_method = 'webhook', payment_ref = ?, paid_at = ?, approved_by = 'sepay_webhook'
         WHERE id = ?`
      ).run(paymentRef, now, order.id);

      grantUserVipDays(order.user_id, order.duration_days, order.tier);
      logAdminAudit(
        null,
        "sepay_webhook",
        "AUTO_APPROVE_ORDER",
        order.order_code,
        `Tự động kích hoạt +${order.duration_days} ngày VIP (${order.amount_vnd.toLocaleString("vi-VN")}đ)`
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({ success: true, orderCode, activatedDays: order.duration_days });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ success: false, error: "Webhook processing error." }, { status: 500 });
  }
}
