import { NextRequest, NextResponse } from "next/server";
import { grantUserVipDays, requireAdminUser } from "@/lib/auth";
import { getDb, logAdminAudit } from "@/lib/db";

function csvCell(val: unknown): string {
  const s = String(val ?? "");
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const sp = req.nextUrl.searchParams;
    const status = sp.get("status") || "all";
    const q = (sp.get("q") || "").trim();
    const format = sp.get("format") || "";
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

    if (format === "csv") {
      const allOrders = db
        .prepare(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC LIMIT 2000`)
        .all(...params) as Array<Record<string, unknown>>;

      const headers = [
        "Mã đơn",
        "Ngày tạo",
        "Phụ huynh/Bé",
        "SĐT",
        "Gói",
        "Số tiền (VNĐ)",
        "Số ngày",
        "Lượt AI",
        "Trạng thái",
        "Phương thức",
        "Mã GD",
        "Người duyệt",
        "Ngày thanh toán",
        "Ghi chú",
      ];

      const lines = [headers.map(csvCell).join(",")];
      for (const o of allOrders) {
        const createdStr = o.created_at ? new Date(Number(o.created_at)).toLocaleString("vi-VN") : "";
        const paidStr = o.paid_at ? new Date(Number(o.paid_at)).toLocaleString("vi-VN") : "";
        lines.push(
          [
            o.order_code,
            createdStr,
            o.student_name,
            o.phone,
            o.plan_name,
            o.amount_vnd,
            o.duration_days,
            o.ai_quota ?? 0,
            o.status,
            o.payment_method,
            o.payment_ref,
            o.approved_by,
            paidStr,
            o.note,
          ]
            .map(csvCell)
            .join(",")
        );
      }

      const csvBody = "\uFEFF" + lines.join("\r\n");
      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="don-hang-bevuihoc.csv"',
          "Cache-Control": "no-store",
        },
      });
    }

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

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const db = getDb();
    const now = Date.now();

    // 1. Dọn dẹp đơn chờ quá 48 giờ
    if (body.action === "cancel_expired") {
      const cutoff = now - 48 * 60 * 60 * 1000;
      const res = db
        .prepare(
          "UPDATE orders SET status = 'cancelled', note = CASE WHEN note = '' THEN 'Tự động hủy do quá 48 giờ' ELSE note END WHERE status = 'pending' AND created_at < ?"
        )
        .run(cutoff);
      const cancelledCount = Number(res.changes || 0);
      if (cancelledCount > 0) {
        logAdminAudit(
          admin.id,
          admin.username,
          "CANCEL_EXPIRED_ORDERS",
          "orders",
          `Đã hủy ${cancelledCount} đơn chờ quá 48 giờ`
        );
      }
      return NextResponse.json({ success: true, cancelledCount });
    }

    // 2. Tạo đơn thủ công (khi phụ huynh chuyển khoản trực tiếp qua Zalo)
    const userId = Number(body.userId);
    const planId = Number(body.planId);
    const paymentRef = String(body.paymentRef || "").trim().slice(0, 120);
    const note = String(body.note || "").trim().slice(0, 250);
    const markPaid = body.markPaid !== false;

    if (!Number.isInteger(userId) || userId <= 0 || !Number.isInteger(planId) || planId <= 0) {
      return NextResponse.json({ success: false, error: "Vui lòng chọn học sinh và gói cước hợp lệ." }, { status: 400 });
    }

    const targetUser = db
      .prepare("SELECT id, username, phone, email, display_name FROM users WHERE id = ?")
      .get(userId) as { id: number; username: string; phone: string; email: string; display_name: string } | undefined;
    if (!targetUser) {
      return NextResponse.json({ success: false, error: "Không tìm thấy tài khoản học sinh." }, { status: 404 });
    }

    const plan = db
      .prepare("SELECT id, name, price_vnd, duration_days, tier, ai_quota FROM pricing_plans WHERE id = ?")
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
      return NextResponse.json({ success: false, error: "Không tìm thấy gói cước." }, { status: 404 });
    }

    const aiQuota = Math.max(0, Number(plan.ai_quota ?? 30));
    let createdOrderId = 0;
    let finalOrderCode = "";

    db.exec("BEGIN");
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        const maxRow = db.prepare("SELECT COALESCE(MAX(id), 0) as maxId FROM orders").get() as { maxId: number };
        const candidateCode = `BVHM${1001 + (maxRow?.maxId || 0) + attempt}`;
        try {
          const info = db
            .prepare(
              `INSERT INTO orders (
                order_code, user_id, phone, student_name, plan_id, plan_name,
                amount_vnd, duration_days, tier, ai_quota, status, payment_method, payment_ref, note,
                created_at, paid_at, approved_by
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'manual', ?, ?, ?, ?, ?)`
            )
            .run(
              candidateCode,
              targetUser.id,
              targetUser.phone || targetUser.email || targetUser.username,
              targetUser.display_name,
              plan.id,
              plan.name,
              plan.price_vnd,
              plan.duration_days,
              plan.tier,
              aiQuota,
              markPaid ? "paid" : "pending",
              paymentRef,
              note,
              now,
              markPaid ? now : null,
              markPaid ? admin.username : ""
            );
          createdOrderId = Number(info.lastInsertRowid);
          finalOrderCode = candidateCode;
          break;
        } catch (insertErr: unknown) {
          const msg = insertErr instanceof Error ? insertErr.message : String(insertErr);
          if (msg.includes("UNIQUE") && attempt < 4) continue;
          throw insertErr;
        }
      }

      if (markPaid) {
        grantUserVipDays(targetUser.id, plan.duration_days, plan.tier, aiQuota);
      }
      logAdminAudit(
        admin.id,
        admin.username,
        "MANUAL_ORDER",
        finalOrderCode,
        `${targetUser.display_name} (${targetUser.phone || targetUser.email || targetUser.username}) · ${plan.name} · ${plan.price_vnd.toLocaleString("vi-VN")}đ · ${markPaid ? "Đã kích hoạt VIP" : "Tạo đơn chờ"}`
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(createdOrderId);
    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/orders error:", err);
    return NextResponse.json({ success: false, error: "Không thể xử lý thao tác đơn hàng." }, { status: 500 });
  }
}
