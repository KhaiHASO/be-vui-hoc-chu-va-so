import { NextRequest } from "next/server";
import { getAllSettings } from "@/lib/db";

export const OAUTH_STATE_COOKIE = "bevui_oauth_state";

export interface OAuthConfig {
  googleClientId: string;
  googleClientSecret: string;
  facebookAppId: string;
  facebookAppSecret: string;
}

export function getOAuthConfig(): OAuthConfig {
  const s = getAllSettings();
  return {
    googleClientId: (s.google_client_id || process.env.GOOGLE_CLIENT_ID || "").trim(),
    googleClientSecret: (s.google_client_secret || process.env.GOOGLE_CLIENT_SECRET || "").trim(),
    facebookAppId: (s.facebook_app_id || process.env.FACEBOOK_APP_ID || "").trim(),
    facebookAppSecret: (s.facebook_app_secret || process.env.FACEBOOK_APP_SECRET || "").trim(),
  };
}

export function getPublicOrigin(req: NextRequest): string {
  const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0].trim();
  const host = forwardedHost || req.headers.get("host");
  if (host) {
    const proto = forwardedProto || (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${proto}://${host}`;
  }
  return req.nextUrl.origin;
}
