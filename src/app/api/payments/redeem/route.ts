import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, grantUserVipDays } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { success: false, error: "Vui lòng đăng nhập tài khoản phụ huynh trước khi nhập mã kích hoạt." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const code = String(body.code || "").trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ success: false, error: "Vui lòng nhập mã kích hoạt." }, { status: 400 });
    }

    const db = getDb();
    const voucher = db.prepare("SELECT * FROM vouchers WHERE UPPER(code) = ?").get(code) as
      | {
          id: number;
          code: string;
          duration_days: number;
          tier: "pro" | "school";
          max_uses: number;
          used_count: number;
          is_active: number;
        }
      | undefined;

    if (!voucher || !voucher.is_active) {
      return NextResponse.json({ success: false, error: "Mã kích hoạt không tồn tại hoặc đã bị khóa." }, { status: 404 });
    }

    if (voucher.used_count >= voucher.max_uses) {
      return NextResponse.json({ success: false, error: "Mã kích hoạt này đã hết lượt sử dụng." }, { status: 400 });
    }

    const alreadyRedeemed = db
      .prepare("SELECT id FROM voucher_redemptions WHERE voucher_id = ? AND user_id = ?")
      .get(voucher.id, user.id);
    if (alreadyRedeemed) {
      return NextResponse.json({ success: false, error: "Tài khoản này đã sử dụng mã kích hoạt trên." }, { status: 400 });
    }

    const now = Date.now();
    let newExpiresAt = now;

    db.exec("BEGIN");
    try {
      const upd = db
        .prepare("UPDATE vouchers SET used_count = used_count + 1 WHERE id = ? AND is_active = 1 AND used_count < max_uses")
        .run(voucher.id);
      if (Number(upd.changes) !== 1) {
        db.exec("ROLLBACK");
        return NextResponse.json({ success: false, error: "Mã kích hoạt đã hết lượt hoặc vừa bị khóa." }, { status: 400 });
      }
      db.prepare("INSERT INTO voucher_redemptions (voucher_id, user_id, redeemed_at) VALUES (?, ?, ?)").run(
        voucher.id,
        user.id,
        now
      );
      newExpiresAt = grantUserVipDays(user.id, voucher.duration_days, voucher.tier, 30);

      const maxRow = db.prepare("SELECT COALESCE(MAX(id), 0) as maxId FROM orders").get() as { maxId: number };
      const orderCode = `BVHV${1001 + (maxRow?.maxId || 0)}`;
      db.prepare(
        `INSERT INTO orders (
          order_code, user_id, phone, student_name, plan_id, plan_name,
          amount_vnd, duration_days, tier, status, payment_method, payment_ref, created_at, paid_at, approved_by
        ) VALUES (?, ?, ?, ?, NULL, ?, 0, ?, ?, 'paid', 'voucher', ?, ?, ?, 'system_voucher')`
      ).run(
        orderCode,
        user.id,
        user.phone || user.email || user.username,
        user.display_name,
        `Mã kích hoạt ${voucher.code}`,
        voucher.duration_days,
        voucher.tier,
        voucher.code,
        now,
        now
      );
      db.exec("COMMIT");
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }

    return NextResponse.json({
      success: true,
      message: `Kích hoạt thành công ${voucher.duration_days} ngày VIP (${voucher.tier.toUpperCase()})!`,
      tier: voucher.tier,
      tier_expires_at: newExpiresAt,
    });
  } catch (err) {
    console.error("POST /api/payments/redeem error:", err);
    return NextResponse.json({ success: false, error: "Không thể kích hoạt mã." }, { status: 500 });
  }
}
