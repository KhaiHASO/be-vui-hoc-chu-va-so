import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOAuthConfig, getPublicOrigin, OAUTH_STATE_COOKIE } from "@/lib/oauth";

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const { googleClientId, googleClientSecret } = getOAuthConfig();

  if (!googleClientId || !googleClientSecret) {
    return NextResponse.redirect(`${origin}/?authError=google_not_configured`);
  }

  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = `${origin}/api/auth/google/callback`;

  const params = new URLSearchParams({
    client_id: googleClientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    prompt: "select_account",
    state,
  });

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
