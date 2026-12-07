import { NextRequest, NextResponse } from "next/server";
import { createUserSession, SESSION_COOKIE_NAME, upsertOAuthUser } from "@/lib/auth";
import { getOAuthConfig, getPublicOrigin, OAUTH_STATE_COOKIE } from "@/lib/oauth";

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  const sp = req.nextUrl.searchParams;
  const errParam = sp.get("error");
  const code = sp.get("code");
  const state = sp.get("state");

  if (errParam || !code || !state) {
    return NextResponse.redirect(`${origin}/?authError=google_cancelled`);
  }

  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!cookieState || cookieState !== state) {
    return NextResponse.redirect(`${origin}/?authError=oauth_state_invalid`);
  }

  const { googleClientId, googleClientSecret } = getOAuthConfig();
  if (!googleClientId || !googleClientSecret) {
    return NextResponse.redirect(`${origin}/?authError=google_not_configured`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: googleClientId,
        client_secret: googleClientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text().catch(() => "");
      console.error("Google token exchange failed:", tokenRes.status, errBody.slice(0, 400));
      return NextResponse.redirect(`${origin}/?authError=google_token_failed`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      console.error("Google token response missing access_token");
      return NextResponse.redirect(`${origin}/?authError=google_token_failed`);
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });

    if (!userInfoRes.ok) {
      const errBody = await userInfoRes.text().catch(() => "");
      console.error("Google userinfo failed:", userInfoRes.status, errBody.slice(0, 400));
      return NextResponse.redirect(`${origin}/?authError=google_profile_failed`);
    }

    const profile = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      picture?: string;
    };

    if (!profile.sub) {
      return NextResponse.redirect(`${origin}/?authError=google_profile_failed`);
    }

    const { userId, locked } = upsertOAuthUser({
      provider: "google",
      providerId: profile.sub,
      email: profile.email || "",
      displayName: profile.name || profile.email || "Phụ huynh Google",
      avatarUrl: profile.picture || "",
    });

    if (locked) {
      return NextResponse.redirect(`${origin}/?authError=account_locked`);
    }

    const { token, expiresAt } = createUserSession(userId);
    const res = NextResponse.redirect(`${origin}/?auth=success`);
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      expires: new Date(expiresAt),
    });
    res.cookies.delete(OAUTH_STATE_COOKIE);
    return res;
  } catch (err) {
    console.error("Google OAuth callback error:", err);
    return NextResponse.redirect(`${origin}/?authError=google_server_error`);
  }
}
