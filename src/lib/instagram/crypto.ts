import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const CIPHER = "aes-256-gcm";
const ACTIVE_KEY_VERSION = "v1";

export class InstagramCredentialKeyError extends Error {
  constructor() {
    super("Instagram credential encryption key is unavailable");
    this.name = "InstagramCredentialKeyError";
  }
}

export class InstagramCredentialFormatError extends Error {
  constructor() {
    super("Instagram credential cannot be decrypted");
    this.name = "InstagramCredentialFormatError";
  }
}

function getKey(version: string): Buffer {
  if (!/^v[1-9][0-9]*$/.test(version)) throw new InstagramCredentialKeyError();
  const encoded = process.env[`INSTAGRAM_TOKEN_ENCRYPTION_KEY_${version.toUpperCase()}`];
  if (!encoded || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
    throw new InstagramCredentialKeyError();
  }

  const key = Buffer.from(encoded, "base64");
  if (key.length !== 32 || key.toString("base64").replace(/=+$/, "") !== encoded.replace(/=+$/, "")) {
    throw new InstagramCredentialKeyError();
  }
  return key;
}

export function getActiveInstagramKeyVersion(): string {
  const version = process.env.INSTAGRAM_TOKEN_ENCRYPTION_ACTIVE_VERSION || ACTIVE_KEY_VERSION;
  getKey(version);
  return version;
}

export function isInstagramKeyVersionAvailable(version: string): boolean {
  try {
    getKey(version);
    return true;
  } catch {
    return false;
  }
}

export function isInstagramCredentialExpired(expiresAt: string | null): boolean {
  return Boolean(expiresAt && Date.parse(expiresAt) <= Date.now());
}

export function hashInstagramOAuthState(nonce: string): string {
  return createHash("sha256").update(nonce, "utf8").digest("hex");
}

export function createInstagramOAuthNonce(): string {
  return randomBytes(32).toString("base64url");
}

export function encryptInstagramTokenBundle(
  bundle: Record<string, unknown>,
  accountId: string,
  version = getActiveInstagramKeyVersion(),
): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv(CIPHER, getKey(version), iv);
  cipher.setAAD(Buffer.from(`skillory.instagram.credentials:${accountId}:${version}`, "utf8"));
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(bundle), "utf8"),
    cipher.final(),
  ]);
  return JSON.stringify({
    format: 1,
    iv: iv.toString("base64url"),
    tag: cipher.getAuthTag().toString("base64url"),
    ciphertext: ciphertext.toString("base64url"),
  });
}

export function decryptInstagramTokenBundle<T extends Record<string, unknown>>(
  encrypted: string,
  accountId: string,
  version: string,
): T {
  const key = getKey(version);
  try {
    const envelope: unknown = JSON.parse(encrypted);
    if (
      !envelope || typeof envelope !== "object" ||
      !("format" in envelope) || envelope.format !== 1 ||
      !("iv" in envelope) || typeof envelope.iv !== "string" ||
      !("tag" in envelope) || typeof envelope.tag !== "string" ||
      !("ciphertext" in envelope) || typeof envelope.ciphertext !== "string"
    ) {
      throw new Error("Invalid encrypted credential envelope");
    }

    const iv = Buffer.from(envelope.iv, "base64url");
    const tag = Buffer.from(envelope.tag, "base64url");
    const ciphertext = Buffer.from(envelope.ciphertext, "base64url");
    if (iv.length !== 12 || tag.length !== 16 || ciphertext.length === 0) {
      throw new Error("Invalid encrypted credential envelope");
    }
    const decipher = createDecipheriv(CIPHER, key, iv);
    decipher.setAAD(Buffer.from(`skillory.instagram.credentials:${accountId}:${version}`, "utf8"));
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    const bundle: unknown = JSON.parse(plaintext);
    if (!bundle || typeof bundle !== "object" || Array.isArray(bundle)) {
      throw new Error("Invalid Instagram token bundle");
    }
    return bundle as T;
  } catch {
    throw new InstagramCredentialFormatError();
  }
}
