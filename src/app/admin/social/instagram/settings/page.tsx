import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";
import { requireAdmin } from "@/lib/admin/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  isInstagramCredentialExpired,
  isInstagramKeyVersionAvailable,
} from "@/lib/instagram/crypto";

export const instant = false;

const notices: Record<string, string> = {
  connected: "Instagram connected and validated.",
  disconnected: "Instagram was disconnected on this site.",
  authorization_denied: "Instagram authorization was cancelled or denied.",
  invalid_state: "The connection request expired or was already used. Start again.",
  instagram_oauth_not_configured: "Instagram connection is not configured on the server.",
  instagram_provider_unavailable: "Instagram could not be reached. You can safely try again.",
  instagram_authorization_failed: "Instagram could not complete account authorization.",
  instagram_account_validation_failed: "Instagram account details could not be validated.",
  encryption_key_unavailable: "The server encryption key is unavailable. Ask the site administrator to check server configuration.",
  connection_storage_failed: "The connection could not be saved. The account was left disabled.",
  connection_failed: "The Instagram connection could not be completed.",
  setup: "Instagram connection settings are incomplete.",
  disconnect_failed: "The account could not be safely disconnected. Try again or contact the site administrator.",
};

export default async function InstagramSettingsPage({
  searchParams,
}: {
  searchParams?: Promise<{ connection?: string }>;
}) {
  await connection();
  const sessionClient = await requireAdmin();
  const query: { connection?: string } = searchParams ? await searchParams : {};
  const { data: account, error: accountError } = await sessionClient
    .from("social_accounts")
    .select("id,account_name,enabled,provider_account_id")
    .eq("provider", "instagram")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let credential: {
    connection_status: string;
    token_expires_at: string | null;
    encryption_key_version: string | null;
  } | null = null;
  let credentialError = false;
  if (account && !accountError) {
    const admin = createAdminClient();
    const result = await admin
      .from("instagram_account_credentials")
      .select("connection_status,token_expires_at,encryption_key_version")
      .eq("social_account_id", account.id)
      .maybeSingle();
    credential = result.data;
    credentialError = Boolean(result.error);
  }

  let status = "Not connected";
  let detail = "Connect an Instagram professional account to begin.";
  if (accountError || credentialError) {
    status = "Status unavailable";
    detail = "Connection status could not be checked.";
  } else if (credential?.connection_status === "revoked") {
    status = "Authorization revoked";
    detail = "Instagram authorization was revoked. Reconnect to use this account.";
  } else if (credential?.connection_status === "disconnected") {
    status = "Disconnected";
    detail = "The saved Instagram token was removed from this site.";
  } else if (credential?.connection_status === "expired" || (
    isInstagramCredentialExpired(credential?.token_expires_at ?? null)
  )) {
    status = "Token expired";
    detail = "Reconnect the Instagram account before using Instagram features.";
  } else if (credential?.connection_status === "connected") {
    if (!credential.encryption_key_version || !isInstagramKeyVersionAvailable(credential.encryption_key_version)) {
      status = "Encryption key unavailable";
      detail = "The saved credential cannot be opened with the server's configured key. Restore that key version or reconnect.";
    } else if (account?.enabled) {
      status = "Connected";
      detail = account.account_name || "Instagram account validated.";
    } else {
      status = "Disabled";
      detail = "The credential is stored, but the account is disabled.";
    }
  }

  const notice = query.connection && Object.hasOwn(notices, query.connection)
    ? notices[query.connection]
    : null;
  const connected = credential?.connection_status === "connected" && account?.enabled;

  return (
    <section>
      <InstagramAutomationNavigation active="settings" />
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Account preferences</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
        Instagram <span className="editorial-script text-[#B8F36B]">settings.</span>
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B8C4D9]">
        Connect an Instagram professional account with Instagram Login. Credentials are encrypted on the server and never returned to this page.
      </p>

      {notice ? (
        <p className="mt-6 rounded-xl border border-[#397BFF]/30 bg-[#397BFF]/10 p-4 text-sm text-[#F4F7FC]" role="status">
          {notice}
        </p>
      ) : null}

      <Card className="mt-8 max-w-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#B8C4D9]">Instagram connection</p>
            <h2 className="mt-2 text-xl font-bold text-[#F4F7FC]">{status}</h2>
          </div>
          <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${connected ? "border-[#B8F36B]/35 bg-[#B8F36B]/10 text-[#B8F36B]" : "border-[#397BFF]/30 bg-[#397BFF]/10 text-[#AFC8FF]"}`}>
            {connected ? "Authorized" : "Action required"}
          </span>
        </div>
        <p className="mt-4 text-sm leading-6 text-[#B8C4D9]">{detail}</p>
        {account?.provider_account_id ? (
          <p className="mt-3 break-all font-mono text-xs text-[#B8C4D9]">Instagram account ID: {account.provider_account_id}</p>
        ) : null}
        {credential?.token_expires_at ? (
          <p className="mt-2 text-xs text-[#B8C4D9]">Token expiry: {new Date(credential.token_expires_at).toLocaleString()}</p>
        ) : null}

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href="/api/social/instagram/connect"
            className="inline-flex h-11 items-center rounded-xl border border-[#397BFF] bg-[#397BFF] px-5 text-sm font-bold text-white transition hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
          >
            {connected ? "Reconnect Instagram" : "Connect Instagram"}
          </a>
          {credential?.connection_status === "connected" || credential?.connection_status === "expired" ? (
            <form action="/api/social/instagram/disconnect" method="post">
              <button
                type="submit"
                className="inline-flex h-11 items-center rounded-xl border border-white/15 bg-white/[0.04] px-5 text-sm font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/45 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
              >
                Disconnect
              </button>
            </form>
          ) : null}
        </div>

        <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.035] p-4">
          <p className="text-sm font-semibold text-[#F4F7FC]">Credential safety</p>
          <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">
            Access tokens are encrypted with AES-256-GCM before storage. Disconnecting disables the account and removes its saved token. Token renewal is not automatic in this phase; expired credentials require reconnection.
          </p>
        </div>
      </Card>
    </section>
  );
}
