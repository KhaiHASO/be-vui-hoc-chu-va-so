import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, computeEntitlements } from "@/lib/auth";
import { getDb, getAllSettings } from "@/lib/db";
import { getOAuthConfig } from "@/lib/oauth";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const forwarded = req.headers.get("x-forwarded-for");
    const clientIp = forwarded ? forwarded.split(",")[0].trim() : req.headers.get("x-real-ip") || "127.0.0.1";

    const entitlements = computeEntitlements(user, clientIp);
    const db = getDb();
    const planRows = db
      .prepare("SELECT * FROM pricing_plans WHERE is_active = 1 ORDER BY sort_order ASC, id ASC")
      .all() as Array<Record<string, unknown>>;

    const plans = planRows.map((p) => ({
      id: p.id,
      code: p.code,
      name: p.name,
      description: p.description,
      price_vnd: p.price_vnd,
      duration_days: p.duration_days,
      tier: p.tier,
      ai_quota: Number(p.ai_quota || 30),
      features: JSON.parse(String(p.features_json || "[]")),
      is_popular: Boolean(p.is_popular),
      is_active: Boolean(p.is_active),
      sort_order: p.sort_order,
    }));

    const settings = getAllSettings();
    const paymentInfo = {
      bank_bin: settings.bank_bin || "970405",
      bank_name: settings.bank_name || "Agribank",
      bank_account_no: settings.bank_account_no || "5900205275181",
      bank_account_name: settings.bank_account_name || "NGUYEN THI PHUONG ANH",
      support_zalo: settings.support_zalo || "",
    };

    const oauthCfg = getOAuthConfig();
    const oauthProviders = {
      google: Boolean(oauthCfg.googleClientId && oauthCfg.googleClientSecret),
      facebook: Boolean(oauthCfg.facebookAppId && oauthCfg.facebookAppSecret),
    };

    return NextResponse.json({
      success: true,
      user,
      entitlements,
      plans,
      paymentInfo,
      oauthProviders,
    });
  } catch (err) {
    console.error("GET /api/entitlements error:", err);
    return NextResponse.json({ success: false, error: "Không tải được thông tin gói cước." }, { status: 500 });
  }
}
