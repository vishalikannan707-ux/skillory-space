export const INSTAGRAM_LOGIN_SCOPES = [
  "instagram_business_basic",
  "instagram_business_manage_comments",
  "instagram_business_manage_messages",
] as const;

const GRAPH_HOST = "https://graph.instagram.com";
const AUTHORIZE_URL = "https://www.instagram.com/oauth/authorize";
const CODE_TOKEN_URL = "https://api.instagram.com/oauth/access_token";

export class InstagramOAuthError extends Error {
  readonly safeCode: string;

  constructor(safeCode: string) {
    super(safeCode);
    this.name = "InstagramOAuthError";
    this.safeCode = safeCode;
  }
}

export type InstagramTokenBundle = {
  access_token: string;
  token_type: "bearer";
  user_id: string;
  username: string;
  expires_at: string;
};

export function getInstagramOAuthConfig() {
  const clientId = process.env.META_APP_ID?.trim();
  const clientSecret = process.env.META_APP_SECRET;
  const apiVersion = process.env.META_GRAPH_API_VERSION?.trim();
  const redirectUri = process.env.INSTAGRAM_OAUTH_REDIRECT_URI?.trim();
  if (!clientId || !clientSecret || !apiVersion || !redirectUri || !/^v\d+\.\d+$/.test(apiVersion)) {
    throw new InstagramOAuthError("instagram_oauth_not_configured");
  }

  let callback: URL;
  try {
    callback = new URL(redirectUri);
  } catch {
    throw new InstagramOAuthError("instagram_oauth_not_configured");
  }
  if (
    (callback.protocol !== "https:" && !(callback.protocol === "http:" && callback.hostname === "localhost")) ||
    callback.pathname !== "/api/social/instagram/callback" ||
    callback.search || callback.hash || callback.username || callback.password
  ) {
    throw new InstagramOAuthError("instagram_oauth_not_configured");
  }

  return { clientId, clientSecret, apiVersion, redirectUri: callback.toString() };
}

export function getConfiguredAppOrigin(): string {
  const { redirectUri } = getInstagramOAuthConfig();
  return new URL(redirectUri).origin;
}

export function buildInstagramAuthorizationUrl(
  clientId: string,
  redirectUri: string,
  state: string,
): string {
  const url = new URL(AUTHORIZE_URL);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", INSTAGRAM_LOGIN_SCOPES.join(","));
  url.searchParams.set("state", state);
  return url.toString();
}

type TokenResponse = {
  access_token?: unknown;
  token_type?: unknown;
  user_id?: unknown;
  expires_in?: unknown;
  error_message?: unknown;
  error?: unknown;
};

type ProfileResponse = {
  user_id?: unknown;
  id?: unknown;
  username?: unknown;
  error?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new InstagramOAuthError("instagram_provider_unavailable");
  }
}

async function fetchJson(url: URL, init?: RequestInit, fetcher: typeof fetch = fetch): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetcher(url, {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(12_000),
    });
  } catch {
    throw new InstagramOAuthError("instagram_provider_unavailable");
  }
  const payload = await parseJson(response);
  if (!response.ok || !isRecord(payload) || payload.error) {
    throw new InstagramOAuthError("instagram_authorization_failed");
  }
  return payload;
}

export async function exchangeInstagramAuthorizationCode(
  code: string,
  fetcher: typeof fetch = fetch,
): Promise<InstagramTokenBundle> {
  const config = getInstagramOAuthConfig();
  if (!code || code.length > 4096) throw new InstagramOAuthError("instagram_authorization_failed");

  const body = new URLSearchParams({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: "authorization_code",
    redirect_uri: config.redirectUri,
    code,
  });
  const shortResponse = await fetchJson(
    new URL(CODE_TOKEN_URL),
    { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body },
    fetcher,
  ) as TokenResponse;
  if (typeof shortResponse.access_token !== "string" || !shortResponse.access_token) {
    throw new InstagramOAuthError("instagram_authorization_failed");
  }

  const longUrl = new URL(`/${config.apiVersion}/access_token`, GRAPH_HOST);
  longUrl.searchParams.set("grant_type", "ig_exchange_token");
  // Meta documents client_secret/access_token as query parameters for this
  // exchange and access_token as a query parameter for /me. Do not invent an
  // Authorization-header substitute; redirects are rejected and errors never
  // include request URLs. Deployment tracing must redact these parameter names.
  longUrl.searchParams.set("client_secret", config.clientSecret);
  longUrl.searchParams.set("access_token", shortResponse.access_token);
  const longResponse = await fetchJson(longUrl, undefined, fetcher) as TokenResponse;
  if (
    typeof longResponse.access_token !== "string" || !longResponse.access_token ||
    typeof longResponse.expires_in !== "number" || !Number.isFinite(longResponse.expires_in) ||
    longResponse.expires_in <= 0
  ) {
    throw new InstagramOAuthError("instagram_authorization_failed");
  }

  const profileUrl = new URL(`/${config.apiVersion}/me`, GRAPH_HOST);
  profileUrl.searchParams.set("fields", "user_id,username");
  profileUrl.searchParams.set("access_token", longResponse.access_token);
  const profile = await fetchJson(profileUrl, undefined, fetcher) as ProfileResponse;
  const userId = String(profile.user_id ?? profile.id ?? "");
  const username = typeof profile.username === "string" ? profile.username.trim() : "";
  const shortUserId = shortResponse.user_id == null ? "" : String(shortResponse.user_id);
  if (!userId || !username || (shortUserId && shortUserId !== userId)) {
    throw new InstagramOAuthError("instagram_account_validation_failed");
  }

  return {
    access_token: longResponse.access_token,
    token_type: "bearer",
    user_id: userId,
    username,
    expires_at: new Date(Date.now() + longResponse.expires_in * 1000).toISOString(),
  };
}

export const instagramGraphHost = GRAPH_HOST;
