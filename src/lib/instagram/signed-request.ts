import { createHmac, timingSafeEqual } from "node:crypto";

function decodeBase64Url(value: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    return Buffer.from(value, "base64url");
  } catch {
    return null;
  }
}

export function verifyInstagramDeauthorizationRequest(
  value: string,
  appSecret: string,
): string | null {
  const parts = value.split(".");
  if (parts.length !== 2) return null;
  const signature = decodeBase64Url(parts[0]);
  const payload = decodeBase64Url(parts[1]);
  if (!signature || !payload || signature.length !== 32) return null;
  const expected = createHmac("sha256", appSecret).update(parts[1]).digest();
  if (!timingSafeEqual(signature, expected)) return null;

  try {
    const parsed: unknown = JSON.parse(payload.toString("utf8"));
    if (
      !parsed || typeof parsed !== "object" || !("user_id" in parsed) ||
      !("algorithm" in parsed) || parsed.algorithm !== "HMAC-SHA256"
    ) return null;
    const userId = String(parsed.user_id);
    return /^[0-9]+$/.test(userId) ? userId : null;
  } catch {
    return null;
  }
}
