import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb, logAdminAudit } from "@/lib/db";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }
  const { id } = await context.params;
  const vId = Number(id);
  const body = await req.json();
  const db = getDb();
  const existing = db.prepare("SELECT * FROM vouchers WHERE id = ?").get(vId) as Record<string, unknown> | undefined;
  if (!existing) return NextResponse.json({ success: false, error: "Không tìm thấy mã." }, { status: 404 });

  const isActive = body.is_active !== undefined ? (body.is_active ? 1 : 0) : existing.is_active;
  db.prepare("UPDATE vouchers SET is_active = ? WHERE id = ?").run(isActive, vId);
  logAdminAudit(admin.id, admin.username, "TOGGLE_VOUCHER", String(existing.code), `is_active=${isActive}`);
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }
  const { id } = await context.params;
  const vId = Number(id);
  const db = getDb();
  const existing = db.prepare("SELECT code FROM vouchers WHERE id = ?").get(vId) as { code: string } | undefined;
  db.prepare("DELETE FROM vouchers WHERE id = ?").run(vId);
  if (existing) logAdminAudit(admin.id, admin.username, "DELETE_VOUCHER", existing.code, "Xóa mã kích hoạt");
  return NextResponse.json({ success: true });
}
