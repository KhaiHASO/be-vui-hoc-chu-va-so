import { NextRequest, NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import {
  recordRealEvent,
  getRealStats,
  getAllLogs,
  lookupGeoIp,
  maskIp,
  clearAllLogs,
} from "@/lib/realAccessLogger";

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  try {
    const rawIp =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "127.0.0.1";

    const { searchParams } = new URL(req.url);
    const includeDev = searchParams.get("includeDev") === "1";

    const { stats, isClientDev } = getRealStats(rawIp);
    const logs = getAllLogs({ includeDev });
    const clientGeo = await lookupGeoIp(rawIp);

    return NextResponse.json({
      success: true,
      stats,
      logs: logs.slice(0, 100),
      isClientDev,
      clientIp: maskIp(rawIp),
      clientLocation: `${clientGeo.city}, ${clientGeo.region} (${clientGeo.isp})`,
    });
  } catch (err: unknown) {
    console.error("Lỗi khi đọc nhật ký truy cập thực tế:", err);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawIp =
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "127.0.0.1";
    const userAgent = req.headers.get("user-agent") || "";

    let body: Record<string, unknown> = {};
    try {
      body = await req.json();
    } catch {
      // Body trống
    }

    const actionType = (String(body.actionType || "page_view")) as Parameters<typeof recordRealEvent>[0]["actionType"];
    const actionName = String(body.actionName || "Trải nghiệm học tập tương tác");
    const reqPath = String(body.path || "/");
    const isDev = Boolean(body.isDev);

    await recordRealEvent({
      ip: rawIp,
      userAgent,
      actionType,
      actionName,
      path: reqPath,
      isDevClient: isDev,
    });

    return NextResponse.json({
      success: true,
      recorded: true,
    });
  } catch (err: unknown) {
    console.error("Lỗi khi ghi nhận nhật ký truy cập thực tế:", err);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  try {
    clearAllLogs();
    return NextResponse.json({
      success: true,
      message: "Đã làm mới danh sách nhật ký hiển thị.",
    });
  } catch (err: unknown) {
    console.error("Lỗi khi làm mới nhật ký:", err);
    return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
  }
}
