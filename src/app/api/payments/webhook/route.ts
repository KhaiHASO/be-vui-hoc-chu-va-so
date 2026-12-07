import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAllSettings, getDb, logAdminAudit, logWebhookEvent } from "@/lib/db";
import { grantUserVipDays } from "@/lib/auth";
import { normalizeWebhookPayload } from "@/lib/webhookParser";

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyWebhookAuth(req: NextRequest, rawBody: string, expectedSecret: string): boolean {
  if (!expectedSecret) return false;

  const authHeader = req.headers.get("authorization") || "";
  const bearerToken = authHeader.replace(/^(Apikey|Bearer)\s+/i, "").trim();
  const cassoToken = (req.headers.get("secure-token") || "").trim();
  const customSecret = (req.headers.get("x-webhook-secret") || "").trim();
  const querySecret = (req.nextUrl.searchParams.get("secret") || "").trim();

  if (
    safeEqualText(bearerToken, expectedSecret) ||
    safeEqualText(cassoToken, expectedSecret) ||
    safeEqualText(customSecret, expectedSecret) ||
    safeEqualText(querySecret, expectedSecret)
  ) {
    return true;
  }

  const sepaySig = (req.headers.get("x-sepay-signature") || "").trim().toLowerCase();
  if (sepaySig) {
    const expectedHmac = crypto
      .createHmac("sha256", expectedSecret)
      .update(rawBody)
      .digest("hex")
      .toLowerCase();
    if (safeEqualText(sepaySig, expectedHmac)) {
      return true;
    }
  }

  return false;
}

export async function POST(req: NextRequest) {
  let rawBody = "";
  try {
    rawBody = await req.text();
    const settings = getAllSettings();
    const expectedSecret = (settings.webhook_secret || "").trim();

    if (!verifyWebhookAuth(req, rawBody, expectedSecret)) {
      logWebhookEvent({
        source: "unknown",
        status: "unauthorized",
        reason: "Sai hoặc thiếu Webhook Secret",
        rawSnippet: rawBody.slice(0, 240),
      });
      return NextResponse.json({ success: false, error: "Unauthorized webhook secret." }, { status: 401 });
    }

    let parsedJson: unknown = rawBody;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      // Giữ rawBody string cho SMS / plain text
    }

    const txs = normalizeWebhookPayload(rawBody, parsedJson);
    if (txs.length === 0) {
      logWebhookEvent({
        source: "unknown",
        status: "ignored",
        reason: "Payload rỗng hoặc không nhận dạng được giao dịch.",
        rawSnippet: rawBody.slice(0, 240),
      });
      return NextResponse.json({
        success: true,
        ignored: true,
        processed: 0,
        reason: "Payload rỗng.",
        results: [],
      });
    }

    const db = getDb();
    const results: Array<Record<string, unknown>> = [];

    for (const tx of txs) {
      if (tx.transferType === "out") {
        const reason = "Bỏ qua giao dịch tiền ra.";
        logWebhookEvent({
          source: tx.source,
          orderCode: tx.orderCode,
          amountVnd: tx.amountVnd,
          paymentRef: tx.paymentRef,
          status: "ignored",
          reason,
          rawSnippet: tx.rawSnippet,
        });
        results.push({ source: tx.source, ignored: true, reason });
        continue;
      }

      if (!tx.orderCode) {
        const reason = "Không thấy mã đơn BVH trong nội dung.";
        logWebhookEvent({
          source: tx.source,
          amountVnd: tx.amountVnd,
          paymentRef: tx.paymentRef,
          status: "ignored",
          reason,
          rawSnippet: tx.rawSnippet,
        });
        results.push({ source: tx.source, ignored: true, reason });
        continue;
      }

      // Chống trùng mã giao dịch ngân hàng (idempotent theo payment_ref)
      if (tx.paymentRef) {
        const existingRefOrder = db
          .prepare("SELECT order_code FROM orders WHERE payment_ref = ? AND status = 'paid' LIMIT 1")
          .get(tx.paymentRef) as { order_code: string } | undefined;
        if (existingRefOrder) {
          logWebhookEvent({
            source: tx.source,
            orderCode: existingRefOrder.order_code,
            amountVnd: tx.amountVnd,
            paymentRef: tx.paymentRef,
            status: "already_paid",
            reason: `Trùng payment_ref đã kích hoạt đơn ${existingRefOrder.order_code}`,
            rawSnippet: tx.rawSnippet,
          });
          results.push({
            source: tx.source,
            alreadyPaid: true,
            orderCode: existingRefOrder.order_code,
          });
          continue;
        }
      }

      const order = db
        .prepare("SELECT * FROM orders WHERE UPPER(order_code) = ?")
        .get(tx.orderCode) as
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
        const reason = `Không tìm thấy đơn ${tx.orderCode}.`;
        logWebhookEvent({
          source: tx.source,
          orderCode: tx.orderCode,
          amountVnd: tx.amountVnd,
          paymentRef: tx.paymentRef,
          status: "ignored",
          reason,
          rawSnippet: tx.rawSnippet,
        });
        results.push({ source: tx.source, ignored: true, orderCode: tx.orderCode, reason });
        continue;
      }

      if (order.status === "paid") {
        logWebhookEvent({
          source: tx.source,
          orderCode: order.order_code,
          amountVnd: tx.amountVnd,
          paymentRef: tx.paymentRef,
          status: "already_paid",
          reason: `Đơn ${order.order_code} đã thanh toán trước đó`,
          rawSnippet: tx.rawSnippet,
        });
        results.push({ source: tx.source, alreadyPaid: true, orderCode: order.order_code });
        continue;
      }

      if (order.status === "cancelled") {
        const reason = `Đơn ${order.order_code} đã bị hủy trước đó, cần Admin kiểm tra.`;
        logAdminAudit(
          null,
          `${tx.source}_webhook`,
          "PAID_CANCELLED_ORDER",
          order.order_code,
          `Nhận ${tx.amountVnd.toLocaleString("vi-VN")}đ vào đơn ĐÃ HỦY (ref: ${tx.paymentRef || "N/A"})`
        );
        logWebhookEvent({
          source: tx.source,
          orderCode: order.order_code,
          amountVnd: tx.amountVnd,
          paymentRef: tx.paymentRef,
          status: "cancelled_order",
          reason,
          rawSnippet: tx.rawSnippet,
        });
        results.push({ source: tx.source, ignored: true, orderCode: order.order_code, reason });
        continue;
      }

      if (tx.amountVnd < order.amount_vnd) {
        const underpaidMsg = `CK thiếu tiền: nhận ${tx.amountVnd.toLocaleString("vi-VN")}đ / cần ${order.amount_vnd.toLocaleString("vi-VN")}đ (ref: ${tx.paymentRef || "N/A"})`;
        db.prepare("UPDATE orders SET note = ? WHERE id = ?").run(underpaidMsg, order.id);
        logAdminAudit(null, `${tx.source}_webhook`, "UNDERPAID_ORDER", order.order_code, underpaidMsg);
        logWebhookEvent({
          source: tx.source,
          orderCode: order.order_code,
          amountVnd: tx.amountVnd,
          paymentRef: tx.paymentRef,
          status: "underpaid",
          reason: underpaidMsg,
          rawSnippet: tx.rawSnippet,
        });
        results.push({
          source: tx.source,
          ignored: true,
          orderCode: order.order_code,
          reason: `Số tiền chuyển (${tx.amountVnd}) nhỏ hơn giá trị đơn (${order.amount_vnd}).`,
        });
        continue;
      }

      const now = Date.now();
      const aiBonus = Math.max(0, Number(order.ai_quota || 0));
      const approvedBy = `${tx.source}_webhook`;

      db.exec("BEGIN");
      try {
        const upd = db
          .prepare(
            `UPDATE orders
             SET status = 'paid', payment_method = ?, payment_ref = ?, paid_at = ?, approved_by = ?
             WHERE id = ? AND status IN ('pending', 'waiting_confirm')`
          )
          .run(tx.source, tx.paymentRef, now, approvedBy, order.id);

        if (Number(upd.changes) !== 1) {
          db.exec("ROLLBACK");
          results.push({ source: tx.source, alreadyPaid: true, orderCode: order.order_code });
          continue;
        }

        grantUserVipDays(order.user_id, order.duration_days, order.tier, aiBonus);
        logAdminAudit(
          null,
          approvedBy,
          "AUTO_APPROVE_ORDER",
          order.order_code,
          `Tự động kích hoạt +${order.duration_days} ngày VIP, +${aiBonus} lượt AI (${order.amount_vnd.toLocaleString("vi-VN")}đ)`
        );
        db.exec("COMMIT");

        logWebhookEvent({
          source: tx.source,
          orderCode: order.order_code,
          amountVnd: tx.amountVnd,
          paymentRef: tx.paymentRef,
          status: "approved",
          reason: `Kích hoạt tự động +${order.duration_days} ngày VIP & +${aiBonus} AI`,
          rawSnippet: tx.rawSnippet,
        });
        results.push({
          source: tx.source,
          orderCode: order.order_code,
          activatedDays: order.duration_days,
          addedAiQuota: aiBonus,
        });
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
    }

    const first = results[0] || {};
    return NextResponse.json({
      success: true,
      processed: results.length,
      ...(results.length === 1 ? first : {}),
      results,
    });
  } catch (err) {
    console.error("Webhook error:", err);
    return NextResponse.json({ success: false, error: "Webhook processing error." }, { status: 500 });
  }
}
