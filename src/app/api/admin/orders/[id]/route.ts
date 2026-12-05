import { NextRequest, NextResponse } from "next/server";
import { grantUserVipDays, requireAdminUser } from "@/lib/auth";
import { getDb, logAdminAudit } from "@/lib/db";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const orderId = Number(id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json({ success: false, error: "ID đơn hàng không hợp lệ." }, { status: 400 });
    }

    const body = await req.json();
    const action = String(body.action || "");
    const note = body.note !== undefined ? String(body.note).trim() : undefined;
    const paymentRefRaw = body.payment_ref ?? body.paymentRef;
    const paymentRef = paymentRefRaw !== undefined ? String(paymentRefRaw).trim().slice(0, 120) : undefined;

    const db = getDb();
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as
      | {
          id: number;
          order_code: string;
          user_id: number;
          duration_days: number;
          amount_vnd: number;
          tier: "pro" | "school";
          ai_quota?: number;
          status: string;
        }
      | undefined;

    if (!order) {
      return NextResponse.json({ success: false, error: "Không tìm thấy đơn hàng." }, { status: 404 });
    }

    if (action === "approve") {
      if (order.status === "paid") {
        return NextResponse.json({ success: false, error: "Đơn hàng này đã được duyệt trước đó." }, { status: 400 });
      }
      if (order.status === "cancelled") {
        return NextResponse.json({ success: false, error: "Không thể duyệt đơn hàng đã bị hủy." }, { status: 400 });
      }
      const now = Date.now();
      const aiBonus = Math.max(0, Number(order.ai_quota || 0));
      let newExpiresAt = now;

      db.exec("BEGIN");
      try {
        const upd = db
          .prepare(
            `UPDATE orders
             SET status = 'paid',
                 paid_at = ?,
                 approved_by = ?,
                 payment_ref = COALESCE(?, payment_ref),
                 note = COALESCE(?, note)
             WHERE id = ? AND status IN ('pending', 'waiting_confirm')`
          )
          .run(now, admin.username, paymentRef ?? null, note ?? null, order.id);

        if (Number(upd.changes) !== 1) {
          db.exec("ROLLBACK");
          return NextResponse.json({ success: false, error: "Đơn hàng không còn ở trạng thái chờ duyệt." }, { status: 409 });
        }

        newExpiresAt = grantUserVipDays(order.user_id, order.duration_days, order.tier, aiBonus);
        logAdminAudit(
          admin.id,
          admin.username,
          "APPROVE_ORDER",
          order.order_code,
          `Duyệt đơn ${order.order_code} (+${order.duration_days} ngày VIP, +${aiBonus} lượt AI, ${order.amount_vnd.toLocaleString("vi-VN")}đ)${paymentRef ? ` · Ref: ${paymentRef}` : ""}`
        );
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }

      return NextResponse.json({ success: true, status: "paid", tier_expires_at: newExpiresAt });
    }

    if (action === "cancel") {
      if (order.status === "paid") {
        return NextResponse.json({ success: false, error: "Không thể hủy đơn hàng đã thanh toán." }, { status: 400 });
      }
      db.prepare("UPDATE orders SET status = 'cancelled', note = COALESCE(?, note) WHERE id = ?").run(
        note ?? null,
        order.id
      );
      logAdminAudit(admin.id, admin.username, "CANCEL_ORDER", order.order_code, note || "Hủy đơn chờ thanh toán");
      return NextResponse.json({ success: true, status: "cancelled" });
    }

    return NextResponse.json({ success: false, error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/admin/orders/[id] error:", err);
    return NextResponse.json({ success: false, error: "Không thể cập nhật đơn hàng." }, { status: 500 });
  }
}
