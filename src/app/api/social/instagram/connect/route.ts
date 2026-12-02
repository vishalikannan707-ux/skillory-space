import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/auth/app-url";
import { requireAdmin } from "@/lib/admin/require-admin";
import {
  createInstagramOAuthNonce,
  getActiveInstagramKeyVersion,
  hashInstagramOAuthState,
} from "@/lib/instagram/crypto";
import {
  buildInstagramAuthorizationUrl,
  getInstagramOAuthConfig,
} from "@/lib/instagram/oauth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const sessionClient = await requireAdmin();
  const { data: { user } } = await sessionClient.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", getAppUrl()));

  try {
    const config = getInstagramOAuthConfig();
    getActiveInstagramKeyVersion();
    const nonce = createInstagramOAuthNonce();
    const admin = createAdminClient();
    const { error } = await admin.from("instagram_oauth_states").insert({
      nonce_hash: hashInstagramOAuthState(nonce),
      initiating_admin_user_id: user.id,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    if (error) throw new Error("state_storage_failed");

    const response = NextResponse.redirect(
      buildInstagramAuthorizationUrl(config.clientId, config.redirectUri, nonce),
      303,
    );
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  } catch {
    return NextResponse.redirect(new URL("/admin/social/instagram/settings?connection=setup", getAppUrl()), 303);
  }
}
