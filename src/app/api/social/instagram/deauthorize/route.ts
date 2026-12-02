import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyInstagramDeauthorizationRequest } from "@/lib/instagram/signed-request";
import {
  InstagramDeauthorizationBodyError,
  readInstagramSignedRequest,
} from "@/lib/instagram/deauthorization-body";

export async function POST(request: Request) {
  const appSecret = process.env.META_APP_SECRET;
  if (!appSecret) {
    return NextResponse.json({ error: "Invalid deauthorization request" }, { status: 400 });
  }

  let signedRequest: string;
  try {
    signedRequest = await readInstagramSignedRequest(request);
  } catch (error) {
    const status = error instanceof InstagramDeauthorizationBodyError && error.code === "body_too_large" ? 413 : 400;
    return NextResponse.json({ error: "Invalid deauthorization request" }, { status });
  }

  const providerAccountId = verifyInstagramDeauthorizationRequest(signedRequest, appSecret);
  if (!providerAccountId) {
    return NextResponse.json({ error: "Invalid deauthorization request" }, { status: 401 });
  }

  const requestHash = createHash("sha256").update(signedRequest).digest("hex");
  const admin = createAdminClient();
  const { error } = await admin.rpc("process_instagram_deauthorization", {
    p_request_sha256: requestHash,
    p_provider_account_id: providerAccountId,
  });
  if (error) return NextResponse.json({ error: "Could not process request" }, { status: 503 });

  // A duplicate, previously accepted signed request is an idempotent success.
  return NextResponse.json({ success: true });
}
