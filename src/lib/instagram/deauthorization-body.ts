const MAX_DEAUTH_BODY_BYTES = 16_384;
const MAX_SIGNED_REQUEST_CHARS = 12_000;

export class InstagramDeauthorizationBodyError extends Error {
  readonly code: "invalid_body" | "body_too_large";

  constructor(code: "invalid_body" | "body_too_large") {
    super(code);
    this.name = "InstagramDeauthorizationBodyError";
    this.code = code;
  }
}

/** Reads a bounded URL-encoded body; Content-Length is only an early check. */
export async function readInstagramSignedRequest(
  request: Request,
  maxBytes = MAX_DEAUTH_BODY_BYTES,
): Promise<string> {
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/x-www-form-urlencoded" || !request.body) {
    throw new InstagramDeauthorizationBodyError("invalid_body");
  }

  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength)) throw new InstagramDeauthorizationBodyError("invalid_body");
    if (Number(declaredLength) > maxBytes) throw new InstagramDeauthorizationBodyError("body_too_large");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new InstagramDeauthorizationBodyError("body_too_large");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof InstagramDeauthorizationBodyError) throw error;
    throw new InstagramDeauthorizationBodyError("invalid_body");
  } finally {
    reader.releaseLock();
  }

  let body: string;
  try {
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    body = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new InstagramDeauthorizationBodyError("invalid_body");
  }

  const fields = new URLSearchParams(body).getAll("signed_request");
  if (fields.length !== 1 || !fields[0] || fields[0].length > MAX_SIGNED_REQUEST_CHARS) {
    throw new InstagramDeauthorizationBodyError("invalid_body");
  }
  return fields[0];
}
