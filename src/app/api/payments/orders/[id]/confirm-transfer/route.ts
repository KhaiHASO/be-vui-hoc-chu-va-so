import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ success: false, error: "Chưa đăng nhập." }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const orderId = Number(id);
    if (!Number.isInteger(orderId) || orderId <= 0) {
      return NextResponse.json({ success: false, error: "Mã đơn hàng không hợp lệ." }, { status: 400 });
    }

    const db = getDb();
    const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(orderId, user.id) as
      | { id: number; status: string }
      | undefined;

    if (!order) {
      return NextResponse.json({ success: false, error: "Không tìm thấy đơn hàng." }, { status: 404 });
    }

    if (order.status === "paid") {
      return NextResponse.json({ success: true, status: "paid" });
    }

    db.prepare("UPDATE orders SET status = 'waiting_confirm' WHERE id = ?").run(orderId);
    return NextResponse.json({ success: true, status: "waiting_confirm" });
  } catch (err) {
    console.error("confirm-transfer error:", err);
    return NextResponse.json({ success: false, error: "Không thể cập nhật trạng thái đơn." }, { status: 500 });
  }
}
