import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getOAuthConfig, getPublicOrigin, OAUTH_STATE_COOKIE } from "@/lib/oauth";

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const { facebookAppId, facebookAppSecret } = getOAuthConfig();

  if (!facebookAppId || !facebookAppSecret) {
    return NextResponse.redirect(`${origin}/?authError=facebook_not_configured`);
  }

  const state = crypto.randomBytes(16).toString("hex");
  const redirectUri = `${origin}/api/auth/facebook/callback`;

  const params = new URLSearchParams({
    client_id: facebookAppId,
    redirect_uri: redirectUri,
    scope: "public_profile,email",
    response_type: "code",
    state,
  });

  const res = NextResponse.redirect(`https://www.facebook.com/v21.0/dialog/oauth?${params.toString()}`);
  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
