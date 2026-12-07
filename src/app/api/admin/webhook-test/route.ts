import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { normalizeWebhookPayload } from "@/lib/webhookParser";

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const rawText =
      body.sampleText !== undefined
        ? String(body.sampleText)
        : body.payload !== undefined
        ? JSON.stringify(body.payload)
        : "";
    const parsedInput = body.payload !== undefined ? body.payload : rawText;
    const txs = normalizeWebhookPayload(rawText, parsedInput);

    const db = getDb();
    const results = txs.map((tx) => {
      let matchedOrder: {
        id: number;
        order_code: string;
        student_name: string;
        amount_vnd: number;
        status: string;
      } | null = null;

      if (tx.orderCode) {
        const found = db
          .prepare(
            "SELECT id, order_code, student_name, amount_vnd, status FROM orders WHERE UPPER(order_code) = ? LIMIT 1"
          )
          .get(tx.orderCode) as
          | { id: number; order_code: string; student_name: string; amount_vnd: number; status: string }
          | undefined;
        if (found) matchedOrder = found;
      }

      return {
        ...tx,
        matchedOrder,
      };
    });

    return NextResponse.json({ success: true, results });
  } catch (err) {
    console.error("POST /api/admin/webhook-test error:", err);
    return NextResponse.json({ success: false, error: "Không thể phân tích mẫu Webhook." }, { status: 500 });
  }
}
