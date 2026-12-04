import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const status = sp.get("status") || "all";
    const q = (sp.get("q") || "").trim();
    const page = Math.max(1, Number(sp.get("page")) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(sp.get("pageSize")) || 20));
    const offset = (page - 1) * pageSize;

    const where: string[] = [];
    const params: Array<string | number> = [];

    if (status === "pending_all") {
      where.push("status IN ('pending', 'waiting_confirm')");
    } else if (["pending", "waiting_confirm", "paid", "cancelled"].includes(status)) {
      where.push("status = ?");
      params.push(status);
    }

    if (q) {
      where.push("(order_code LIKE ? OR phone LIKE ? OR student_name LIKE ?)");
      const like = `%${q}%`;
      params.push(like, like, like);
    }

    const whereSql = where.length ? "WHERE " + where.join(" AND ") : "";
    const db = getDb();

    const countRow = db.prepare(`SELECT COUNT(*) as total FROM orders ${whereSql}`).get(...params) as { total: number };
    const orders = db
      .prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, pageSize, offset);

    return NextResponse.json({
      success: true,
      orders,
      total: countRow?.total || 0,
      page,
      totalPages: Math.max(1, Math.ceil((countRow?.total || 0) / pageSize)),
    });
  } catch (err) {
    console.error("GET /api/admin/orders error:", err);
    return NextResponse.json({ success: false, error: "Không tải được danh sách đơn hàng." }, { status: 500 });
  }
}
