import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

type ClaimBody = {
  socialAccountId: string;
  reelId: string;
  automationId: string;
  instagramCommentId: string;
  commentText?: string | null;
  commenterId?: string | null;
  commenterUsername?: string | null;
  commentedAt?: string | null;
  leaseSeconds?: number;
};

function validateClaimBody(body: unknown): asserts body is ClaimBody {
  if (!body || typeof body !== "object") throw new Error("invalid_request_body");
  const b = body as Record<string, unknown>;
  for (const field of ["socialAccountId", "reelId", "automationId", "instagramCommentId"]) {
    if (typeof b[field] !== "string" || b[field].length === 0) throw new Error(`${field}_required`);
  }
  if (b.leaseSeconds !== undefined && (typeof b.leaseSeconds !== "number" || b.leaseSeconds < 15 || b.leaseSeconds > 900)) {
    throw new Error("invalid_lease_seconds");
  }
}

export async function POST(request: Request) {
  await requireAdmin();
  const admin = createAdminClient();

  let body: ClaimBody;
  try {
    body = (await request.json()) as ClaimBody;
    validateClaimBody(body);
  } catch {
    return NextResponse.json({ error: "invalid_request_body" }, { status: 400 });
  }

  const { data: result, error } = await admin.rpc("claim_instagram_comment_event", {
    p_social_account_id: body.socialAccountId,
    p_reel_id: body.reelId,
    p_automation_id: body.automationId,
    p_instagram_comment_id: body.instagramCommentId,
    p_comment_text: body.commentText ?? null,
    p_commenter_id: body.commenterId ?? null,
    p_commenter_username: body.commenterUsername ?? null,
    p_commented_at: body.commentedAt ?? null,
    p_lease_seconds: body.leaseSeconds ?? 120,
  });

  if (error) return NextResponse.json({ error: "claim_failed" }, { status: 500 });
  if (!result || !result.claimed) {
    return NextResponse.json({ claimed: false, event_id: result?.event_id ?? null }, { status: 200 });
  }
  return NextResponse.json({ claimed: true, event_id: result.event_id, claim_token: result.claim_token }, { status: 200 });
}
