import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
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

    let noteText = "";
    try {
      const body = await req.json();
      if (body && typeof body.note === "string") {
        noteText = body.note.trim().slice(0, 200);
      }
    } catch {
      // Request body có thể rỗng
    }

    const db = getDb();
    const order = db.prepare("SELECT * FROM orders WHERE id = ? AND user_id = ?").get(orderId, user.id) as
      | { id: number; status: string; note: string }
      | undefined;

    if (!order) {
      return NextResponse.json({ success: false, error: "Không tìm thấy đơn hàng." }, { status: 404 });
    }

    if (order.status === "paid") {
      return NextResponse.json({ success: true, status: "paid" });
    }

    if (order.status === "cancelled") {
      return NextResponse.json(
        { success: false, error: "Đơn hàng đã bị hủy, vui lòng tạo đơn mới." },
        { status: 400 }
      );
    }

    if (order.status === "pending") {
      db.prepare(
        "UPDATE orders SET status = 'waiting_confirm', note = CASE WHEN ? != '' THEN ? ELSE note END WHERE id = ? AND status = 'pending'"
      ).run(noteText, noteText, orderId);
    } else if (noteText) {
      db.prepare("UPDATE orders SET note = ? WHERE id = ?").run(noteText, orderId);
    }

    return NextResponse.json({ success: true, status: "waiting_confirm" });
  } catch (err) {
    console.error("confirm-transfer error:", err);
    return NextResponse.json({ success: false, error: "Không thể cập nhật trạng thái đơn." }, { status: 500 });
  }
}
