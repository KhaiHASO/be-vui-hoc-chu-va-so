import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const userId = Number(id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return NextResponse.json({ success: false, error: "ID người dùng không hợp lệ." }, { status: 400 });
    }

    const body = await req.json();
    const db = getDb();
    const existing = db.prepare("SELECT * FROM users WHERE id = ?").get(userId) as Record<string, unknown> | undefined;
    if (!existing) {
      return NextResponse.json({ success: false, error: "Không tìm thấy người dùng." }, { status: 404 });
    }

    const tier = ["free", "pro", "school"].includes(body.tier) ? body.tier : existing.tier;
    const role = ["student", "teacher", "admin"].includes(body.role) ? body.role : existing.role;

    // Không cho phép tự hạ quyền admin duy nhất của chính mình
    if (userId === admin.id && role !== "admin") {
      return NextResponse.json({ success: false, error: "Không thể tự gỡ quyền Admin của chính bạn." }, { status: 400 });
    }

    db.prepare("UPDATE users SET tier = ?, role = ? WHERE id = ?").run(tier, role, userId);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/admin/users/[id] error:", err);
    return NextResponse.json({ success: false, error: "Không thể cập nhật tài khoản." }, { status: 500 });
  }
}
