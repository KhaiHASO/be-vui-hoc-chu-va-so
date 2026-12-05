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

    // Chặn giao dịch tiền ra (SePay transferType = "out")
    if (body.transferType !== undefined && String(body.transferType).trim().toLowerCase() === "out") {
      return NextResponse.json({ success: true, ignored: true, reason: "Bỏ qua giao dịch tiền ra." });
    }

    // Hỗ trợ định dạng payload phổ biến của SePay / Casso
    const content = String(body.content || body.description || body.code || "").toUpperCase();
    const transferAmount = Number(body.transferAmount ?? body.amount ?? 0);
    const paymentRef = String(body.referenceCode || body.id || body.transactionId || "").trim();

    const match = content.match(/BVH[\s-]*([0-9]{3,8})/i);
    if (!match) {
      return NextResponse.json({ success: true, ignored: true, reason: "Không thấy mã đơn BVH trong nội dung." });
    }

    const orderCode = `BVH${match[1]}`;
    const db = getDb();

    // Chống trùng mã giao dịch ngân hàng (idempotent theo payment_ref)
    if (paymentRef) {
      const existingRefOrder = db
        .prepare("SELECT order_code FROM orders WHERE payment_ref = ? AND status = 'paid' LIMIT 1")
        .get(paymentRef) as { order_code: string } | undefined;
      if (existingRefOrder) {
        return NextResponse.json({
          success: true,
          alreadyPaid: true,
          orderCode: existingRefOrder.order_code,
        });
      }
    }

    const order = db.prepare("SELECT * FROM orders WHERE UPPER(order_code) = ?").get(orderCode) as
      | {
          id: number;
          order_code: string;
          user_id: number;
          amount_vnd: number;
          duration_days: number;
          tier: "pro" | "school";
          ai_quota?: number;
          status: string;
          note: string;
        }
      | undefined;

    if (!order) {
      return NextResponse.json({ success: true, ignored: true, reason: `Không tìm thấy đơn ${orderCode}.` });
    }

    if (order.status === "paid") {
      return NextResponse.json({ success: true, alreadyPaid: true, orderCode });
    }

    if (order.status === "cancelled") {
      logAdminAudit(
        null,
        "sepay_webhook",
        "PAID_CANCELLED_ORDER",
        order.order_code,
        `Nhận ${transferAmount.toLocaleString("vi-VN")}đ vào đơn ĐÃ HỦY (ref: ${paymentRef || "N/A"}) — Cần Admin kiểm tra!`
      );
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: `Đơn ${orderCode} đã bị hủy trước đó, đã ghi cảnh báo cho Admin.`,
      });
    }

    if (transferAmount < order.amount_vnd) {
      const underpaidMsg = `CK thiếu tiền: nhận ${transferAmount.toLocaleString("vi-VN")}đ / cần ${order.amount_vnd.toLocaleString("vi-VN")}đ (ref: ${paymentRef || "N/A"})`;
      db.prepare("UPDATE orders SET note = ? WHERE id = ?").run(underpaidMsg, order.id);
      logAdminAudit(null, "sepay_webhook", "UNDERPAID_ORDER", order.order_code, underpaidMsg);
      return NextResponse.json({
        success: true,
        ignored: true,
        reason: `Số tiền chuyển (${transferAmount}) nhỏ hơn giá trị đơn (${order.amount_vnd}).`,
      });
    }

    const now = Date.now();
    const aiBonus = Math.max(0, Number(order.ai_quota || 0));

    db.exec("BEGIN");
    try {
      const upd = db
        .prepare(
          `UPDATE orders
           SET status = 'paid', payment_method = 'webhook', payment_ref = ?, paid_at = ?, approved_by = 'sepay_webhook'
           WHERE id = ? AND status IN ('pending', 'waiting_confirm')`
        )
        .run(paymentRef, now, order.id);

      if (Number(upd.changes) !== 1) {
        db.exec("ROLLBACK");
        return NextResponse.json({ success: true, alreadyPaid: true, orderCode });
      }

      grantUserVipDays(order.user_id, order.duration_days, order.tier, aiBonus);
      logAdminAudit(
        null,
        "sepay_webhook",
        "AUTO_APPROVE_ORDER",
        order.order_code,
        `Tự động kích hoạt +${order.duration_days} ngày VIP, +${aiBonus} lượt AI (${order.amount_vnd.toLocaleString("vi-VN")}đ)`
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({
      success: true,
      orderCode,
      activatedDays: order.duration_days,
      addedAiQuota: aiBonus,
    });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ success: false, error: "Webhook processing error." }, { status: 500 });
  }
}
