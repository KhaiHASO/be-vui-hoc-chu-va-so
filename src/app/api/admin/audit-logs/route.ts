import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getRealStats } from "@/lib/realAccessLogger";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Cần quyền Quản trị viên." }, { status: 403 });
  }

  const db = getDb();
  const auditLogs = db
    .prepare("SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT 100")
    .all();
  const webhookLogs = db
    .prepare("SELECT * FROM webhook_logs ORDER BY created_at DESC LIMIT 30")
    .all();
  const { stats: trafficStats } = getRealStats();

  return NextResponse.json({
    success: true,
    auditLogs,
    webhookLogs,
    trafficStats,
  });
}
