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
    return NextResponse.redirect(`${origin}/?authError=facebook_cancelled`);
  }

  const cookieState = req.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!cookieState || cookieState !== state) {
    return NextResponse.redirect(`${origin}/?authError=oauth_state_invalid`);
  }

  const { facebookAppId, facebookAppSecret } = getOAuthConfig();
  if (!facebookAppId || !facebookAppSecret) {
    return NextResponse.redirect(`${origin}/?authError=facebook_not_configured`);
  }

  try {
    const redirectUri = `${origin}/api/auth/facebook/callback`;
    const tokenParams = new URLSearchParams({
      client_id: facebookAppId,
      redirect_uri: redirectUri,
      client_secret: facebookAppSecret,
      code,
    });

    const tokenRes = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${tokenParams.toString()}`);
    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/?authError=facebook_token_failed`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return NextResponse.redirect(`${origin}/?authError=facebook_token_failed`);
    }

    const profileRes = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(
        tokenJson.access_token
      )}`
    );

    if (!profileRes.ok) {
      return NextResponse.redirect(`${origin}/?authError=facebook_profile_failed`);
    }

    const profile = (await profileRes.json()) as {
      id?: string;
      name?: string;
      email?: string;
      picture?: { data?: { url?: string } };
    };

    if (!profile.id) {
      return NextResponse.redirect(`${origin}/?authError=facebook_profile_failed`);
    }

    const { userId, locked } = upsertOAuthUser({
      provider: "facebook",
      providerId: profile.id,
      email: profile.email || "",
      displayName: profile.name || "Phụ huynh Facebook",
      avatarUrl: profile.picture?.data?.url || "",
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
    console.error("Facebook OAuth callback error:", err);
    return NextResponse.redirect(`${origin}/?authError=facebook_server_error`);
  }
}
