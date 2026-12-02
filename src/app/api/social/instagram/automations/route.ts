import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

type AutomationBody = {
  reelId: string;
  keyword?: string | null;
  resourceUrl?: string | null;
  publicReplyTemplate?: string | null;
  privateReplyTemplate?: string | null;
  enabled?: boolean;
};

function validateAutomationBody(body: unknown): asserts body is AutomationBody {
  if (!body || typeof body !== "object") throw new Error("invalid_request_body");
  const b = body as Record<string, unknown>;
  if (typeof b.reelId !== "string" || b.reelId.length === 0) throw new Error("reel_id_required");
  if (b.keyword !== undefined && b.keyword !== null && typeof b.keyword !== "string") {
    throw new Error("invalid_keyword");
  }
  if (b.resourceUrl !== undefined && b.resourceUrl !== null && typeof b.resourceUrl !== "string") {
    throw new Error("invalid_resource_url");
  }
  if (b.publicReplyTemplate !== undefined && b.publicReplyTemplate !== null && typeof b.publicReplyTemplate !== "string") {
    throw new Error("invalid_public_reply_template");
  }
  if (b.privateReplyTemplate !== undefined && b.privateReplyTemplate !== null && typeof b.privateReplyTemplate !== "string") {
    throw new Error("invalid_private_reply_template");
  }
  if (b.enabled !== undefined && typeof b.enabled !== "boolean") {
    throw new Error("invalid_enabled");
  }
}

export async function GET() {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: automations, error } = await admin
    .from("instagram_reel_automations")
    .select(
      `*,
      instagram_reels (
        id, instagram_media_id, caption, permalink, thumbnail_url, published_at, social_account_id
      )
    `,
    )
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "failed_to_load_automations" }, { status: 500 });
  return NextResponse.json({ automations: automations ?? [] });
}

export async function POST(request: Request) {
  await requireAdmin();
  const admin = createAdminClient();

  let body: AutomationBody;
  try {
    body = (await request.json()) as AutomationBody;
    validateAutomationBody(body);
  } catch {
    return NextResponse.json({ error: "invalid_request_body" }, { status: 400 });
  }

  const { data: reel, error: reelError } = await admin
    .from("instagram_reels")
    .select("id, social_account_id")
    .eq("id", body.reelId)
    .maybeSingle();
  if (reelError || !reel) {
    return NextResponse.json({ error: "reel_not_found" }, { status: 404 });
  }

  const values: Record<string, unknown> = {
    reel_id: body.reelId,
    updated_at: new Date().toISOString(),
  };
  if (body.keyword !== undefined) values.keyword = body.keyword === null ? null : body.keyword.trim();
  if (body.resourceUrl !== undefined) values.resource_url = body.resourceUrl === null ? null : body.resourceUrl.trim();
  if (body.publicReplyTemplate !== undefined)
    values.public_reply_template = body.publicReplyTemplate === null ? null : body.publicReplyTemplate.trim();
  if (body.privateReplyTemplate !== undefined)
    values.private_reply_template = body.privateReplyTemplate === null ? null : body.privateReplyTemplate.trim();
  if (body.enabled !== undefined) values.enabled = body.enabled;

  const { data: automation, error: upsertError } = await admin
    .from("instagram_reel_automations")
    .upsert(values, { onConflict: "reel_id" })
    .select()
    .maybeSingle();
  if (upsertError) return NextResponse.json({ error: "failed_to_save_automation" }, { status: 500 });
  return NextResponse.json({ success: true, automation });
}
