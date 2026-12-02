import { createAdminClient } from "@/lib/supabase/admin";
import { decryptInstagramTokenBundle, isInstagramCredentialExpired } from "@/lib/instagram/crypto";
import { instagramGraphHost } from "@/lib/instagram/oauth";

const MAX_PAGES = 10;
const REQUEST_TIMEOUT_MS = 15_000;
const MEDIA_FIELDS =
  "id,caption,media_type,media_product_type,permalink,thumbnail_url,timestamp,username";

export class InstagramReelsError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "InstagramReelsError";
    this.code = code;
  }
}

export interface InstagramReel {
  instagram_media_id: string;
  caption: string | null;
  permalink: string | null;
  media_type: string | null;
  thumbnail_url: string | null;
  published_at: string | null;
}

export interface SyncReelsResult {
  reelsFound: number;
  recordsWritten: number;
}

function getGraphApiVersion(): string {
  const version = process.env.META_GRAPH_API_VERSION?.trim();
  if (!version || !/^v\d+\.\d+$/.test(version)) {
    throw new InstagramReelsError(
      "instagram_graph_not_configured",
      "Instagram Graph API version is not configured on the server.",
    );
  }
  return version;
}

function buildMediaUrl(accessToken: string, igAccountId: string, after?: string): URL {
  const version = getGraphApiVersion();
  const url = new URL(`/${version}/${igAccountId}/media`, instagramGraphHost);
  url.searchParams.set("fields", MEDIA_FIELDS);
  url.searchParams.set("access_token", accessToken);
  if (after) url.searchParams.set("after", after);
  return url;
}

function parseNextUrl(value: unknown): URL | null {
  if (typeof value !== "string" || value.length === 0) return null;
  try {
    const parsed = new URL(value);
    if (parsed.hostname !== "graph.instagram.com") return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function fetchInstagramReels(
  accessToken: string,
  igAccountId: string,
  fetcher: typeof fetch = fetch,
): Promise<InstagramReel[]> {
  const reels: InstagramReel[] = [];
  let url: URL | null = buildMediaUrl(accessToken, igAccountId);
  let pages = 0;

  while (url && pages < MAX_PAGES) {
    pages += 1;

    let response: Response;
    try {
      response = await fetcher(url, {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new InstagramReelsError(
        "instagram_provider_unavailable",
        "Instagram Graph API could not be reached.",
      );
    }

    if (response.status === 429) {
      throw new InstagramReelsError(
        "instagram_rate_limited",
        "Instagram Graph API rate limit was reached.",
      );
    }

    if (!response.ok) {
      throw new InstagramReelsError(
        "instagram_provider_error",
        `Instagram Graph API returned HTTP ${response.status}.`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new InstagramReelsError(
        "instagram_provider_error",
        "Instagram Graph API returned an invalid response.",
      );
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      throw new InstagramReelsError(
        "instagram_provider_error",
        "Instagram Graph API returned an invalid response.",
      );
    }

    const record = payload as Record<string, unknown>;
    const data = record.data;
    if (!Array.isArray(data)) break;

    for (const item of data) {
      if (!item || typeof item !== "object") continue;
      const media = item as Record<string, unknown>;
      if (media.media_product_type !== "REEL") continue;
      if (typeof media.id !== "string" || media.id.length === 0) continue;

      reels.push({
        instagram_media_id: media.id,
        caption: typeof media.caption === "string" ? media.caption : null,
        permalink: typeof media.permalink === "string" ? media.permalink : null,
        media_type: typeof media.media_type === "string" ? media.media_type : null,
        thumbnail_url: typeof media.thumbnail_url === "string" ? media.thumbnail_url : null,
        published_at: typeof media.timestamp === "string" ? media.timestamp : null,
      });
    }

    const paging = record.paging;
    url =
      paging && typeof paging === "object" && !Array.isArray(paging)
        ? parseNextUrl((paging as Record<string, unknown>).next)
        : null;
  }

  return reels;
}

async function findConnectedInstagramAccountId(admin: ReturnType<typeof createAdminClient>): Promise<string | null> {
  const { data: account } = await admin
    .from("social_accounts")
    .select("id")
    .eq("provider", "instagram")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return account?.id ?? null;
}

export async function syncInstagramReels(socialAccountId?: string): Promise<SyncReelsResult> {
  const admin = createAdminClient();
  const now = new Date().toISOString();

  const targetAccountId =
    socialAccountId ?? (await findConnectedInstagramAccountId(admin));

  try {
    if (!targetAccountId) {
      throw new InstagramReelsError(
        "account_not_found",
        "No connected Instagram account was found.",
      );
    }

    const { data: account, error: accountError } = await admin
      .from("social_accounts")
      .select("id, provider_account_id, account_name, enabled")
      .eq("id", targetAccountId)
      .eq("provider", "instagram")
      .maybeSingle();

    if (accountError || !account) {
      throw new InstagramReelsError(
        "account_not_found",
        "Connected Instagram account was not found.",
      );
    }

    const { data: credential, error: credentialError } = await admin
      .from("instagram_account_credentials")
      .select(
        "token_ciphertext, encryption_key_version, token_expires_at, connection_status",
      )
      .eq("social_account_id", account.id)
      .maybeSingle();

    if (credentialError || !credential) {
      throw new InstagramReelsError(
        "credential_not_found",
        "Instagram credential was not found.",
      );
    }
    if (credential.connection_status !== "connected") {
      throw new InstagramReelsError(
        "account_not_connected",
        "Instagram account is not connected.",
      );
    }
    if (isInstagramCredentialExpired(credential.token_expires_at)) {
      throw new InstagramReelsError(
        "token_expired",
        "Instagram token has expired. Reconnect the account.",
      );
    }
    if (!credential.token_ciphertext || !credential.encryption_key_version) {
      throw new InstagramReelsError(
        "credential_incomplete",
        "Instagram credential is incomplete.",
      );
    }

    const tokenBundle = decryptInstagramTokenBundle<{
      access_token: string;
      user_id: string;
    }>(credential.token_ciphertext, account.id, credential.encryption_key_version);

    const igAccountId = account.provider_account_id || tokenBundle.user_id;
    if (!igAccountId) {
      throw new InstagramReelsError(
        "account_not_found",
        "Instagram account ID was not found.",
      );
    }

    const reels = await fetchInstagramReels(tokenBundle.access_token, igAccountId);

    const rows = reels.map((reel) => ({
      social_account_id: account.id,
      provider: "instagram",
      instagram_media_id: reel.instagram_media_id,
      caption: reel.caption,
      permalink: reel.permalink,
      media_type: reel.media_type,
      thumbnail_url: reel.thumbnail_url,
      published_at: reel.published_at,
      fetched_at: now,
    }));

    let recordsWritten = 0;
    if (rows.length > 0) {
      const { error: upsertError } = await admin
        .from("instagram_reels")
        .upsert(rows, { onConflict: "social_account_id,instagram_media_id" });
      if (upsertError) {
        throw new InstagramReelsError("upsert_failed", "Failed to save Reel records.");
      }
      recordsWritten = rows.length;
    }

    await admin.from("social_sync_runs").insert({
      social_account_id: account.id,
      provider: "instagram",
      source: "meta_graph_api",
      status: "succeeded",
      records_written: recordsWritten,
      completed_at: now,
    });

    return { reelsFound: reels.length, recordsWritten };
  } catch (error) {
    if (targetAccountId) {
      await admin.from("social_sync_runs").insert({
        social_account_id: targetAccountId,
        provider: "instagram",
        source: "meta_graph_api",
        status: "failed",
        records_written: 0,
        error_code: error instanceof InstagramReelsError ? error.code : "unknown_error",
        completed_at: now,
      });
    }
    throw error;
  }
}

