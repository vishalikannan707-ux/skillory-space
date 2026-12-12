import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { getAppUrl } from "@/lib/auth/app-url";
import { requireAdmin } from "@/lib/admin/require-admin";
import {
  encryptInstagramTokenBundle,
  hashInstagramOAuthState,
  getActiveInstagramKeyVersion,
} from "@/lib/instagram/crypto";
import {
  exchangeInstagramAuthorizationCode,
  getConfiguredAppOrigin,
  INSTAGRAM_LOGIN_SCOPES,
  InstagramOAuthError,
} from "@/lib/instagram/oauth";
import { createAdminClient } from "@/lib/supabase/admin";

function settingsRedirect(code: string) {
  const origin = (() => {
    try {
      return getConfiguredAppOrigin();
    } catch {
      return new URL(getAppUrl()).origin;
    }
  })();
  const url = new URL("/admin/social/instagram/settings", origin);
  url.searchParams.set("connection", code);
  return NextResponse.redirect(url, 303);
}

export async function GET(request: Request) {
  const sessionClient = await requireAdmin();
  const { data: { user } } = await sessionClient.auth.getUser();
  if (!user) return settingsRedirect("admin_session_required");

  const callbackUrl = new URL(request.url);
  const nonce = callbackUrl.searchParams.get("state") ?? "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(nonce)) return settingsRedirect("invalid_state");

  const admin = createAdminClient();
  const consumedAt = new Date().toISOString();
  const { data: consumed, error: stateError } = await admin
    .from("instagram_oauth_states")
    .update({ consumed_at: consumedAt })
    .eq("nonce_hash", hashInstagramOAuthState(nonce))
    .eq("initiating_admin_user_id", user.id)
    .is("consumed_at", null)
    .gt("expires_at", consumedAt)
    .select("nonce_hash")
    .maybeSingle();
  if (stateError || !consumed) return settingsRedirect("invalid_state");

  if (callbackUrl.searchParams.has("error")) return settingsRedirect("authorization_denied");
  const code = callbackUrl.searchParams.get("code") ?? "";

  try {
    const version = getActiveInstagramKeyVersion();
    const tokenBundle = await exchangeInstagramAuthorizationCode(code);
    const { data: existingAccount, error: accountLookupError } = await admin
      .from("social_accounts")
      .select("id")
      .eq("provider", "instagram")
      .eq("provider_account_id", tokenBundle.user_id)
      .maybeSingle();
    if (accountLookupError) return settingsRedirect("connection_storage_failed");

    const accountId = existingAccount?.id ?? randomUUID();

    const ciphertext = encryptInstagramTokenBundle(tokenBundle, accountId, version);
    const { data: completed, error: completionError } = await admin.rpc(
      "complete_instagram_account_connection",
      {
        p_nonce_hash: hashInstagramOAuthState(nonce),
        p_admin_user_id: user.id,
        p_social_account_id: accountId,
        p_provider_account_id: tokenBundle.user_id,
        p_account_name: tokenBundle.username,
        p_token_ciphertext: ciphertext,
        p_encryption_key_version: version,
        p_token_expires_at: tokenBundle.expires_at,
        p_requested_scopes: [...INSTAGRAM_LOGIN_SCOPES],
      },
    );
    if (completionError || completed !== true) return settingsRedirect("connection_storage_failed");

    return settingsRedirect("connected");
  } catch (error) {
    const safeCode = error instanceof InstagramOAuthError
      ? error.safeCode
      : error instanceof Error && error.name === "InstagramCredentialKeyError"
        ? "encryption_key_unavailable"
        : "connection_failed";
    return settingsRedirect(safeCode);
  }
}
