import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

type InstagramCommentWebhookEntry = {
  id?: string;
  changes?: Array<{
    field?: string;
    value?: {
      id?: string;
      text?: string;
      from?: { id?: string };
      media_id?: string;
      media_product_type?: string;
      timestamp?: string;
    };
  }>;
};

type InstagramCommentWebhookPayload = {
  object?: string;
  entry?: InstagramCommentWebhookEntry[];
};

function matchKeyword(text: string, keyword: string | null): boolean {
  if (!keyword || !keyword.trim()) return false;
  const normalizedText = text.toLocaleLowerCase();
  const k = keyword.trim().toLocaleLowerCase();
  const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\p{L}\\p{N}_])${escaped}([^\\p{L}\\p{N}_]|$)`, "u").test(normalizedText);
}

export async function GET(request: NextRequest) {
  const verifyToken = process.env.INSTAGRAM_WEBHOOK_VERIFY_TOKEN;
  const mode = request.nextUrl.searchParams.get("hub.mode");
  const token = request.nextUrl.searchParams.get("hub.verify_token");
  const challenge = request.nextUrl.searchParams.get("hub.challenge");

  if (!verifyToken || mode !== "subscribe" || token !== verifyToken || !challenge) {
    return new Response("Forbidden", { status: 403 });
  }
  return new Response(challenge, { status: 200 });
}

export async function POST(request: Request) {
  const appSecret = process.env.META_APP_SECRET;
  if (!appSecret) {
    return NextResponse.json({ error: "Instagram webhook is not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  if (!signature || !/^sha256=[a-f0-9]{64}$/i.test(signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  const supplied = Buffer.from(signature.slice("sha256=".length), "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: InstagramCommentWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  if (payload.object !== "instagram") {
    return NextResponse.json({ received: true, processed: 0 });
  }

  const admin = createAdminClient();
  let processed = 0;

  for (const entry of payload.entry ?? []) {
    const instagramAccountId = entry.id;
    if (!instagramAccountId) continue;

    const { data: account } = await admin
      .from("social_accounts")
      .select("id, provider_account_id")
      .eq("provider", "instagram")
      .eq("provider_account_id", instagramAccountId)
      .maybeSingle();
    if (!account) continue;

    for (const change of entry.changes ?? []) {
      if (change.field !== "comments") continue;
      const value = change.value;
      if (!value?.id) continue;

      const { data: existing } = await admin
        .from("instagram_comment_events")
        .select("id")
        .eq("social_account_id", account.id)
        .eq("instagram_comment_id", value.id)
        .maybeSingle();
      if (existing) continue;

      // Look up per-Reel automation by media_id
      let reelId: string | null = null;
      let automationId: string | null = null;
      let matchedKeyword: string | null = null;

      if (value.media_id) {
        const { data: reel } = await admin
          .from("instagram_reels")
          .select("id")
          .eq("instagram_media_id", value.media_id)
          .eq("social_account_id", account.id)
          .maybeSingle();
        reelId = reel?.id ?? null;
        if (reelId) {
          const { data: automation } = await admin
            .from("instagram_reel_automations")
            .select("id, keyword, enabled")
            .eq("reel_id", reelId)
            .maybeSingle();
          if (automation?.enabled) {
            automationId = automation.id;
            matchedKeyword = automation.keyword ?? null;
          }
        }
      }

      // reel_id and automation_id are NOT NULL; skip if no configured Reel
      if (!reelId || !automationId) continue;

      const matched = matchKeyword(value.text ?? "", matchedKeyword);

      await admin
        .from("instagram_comment_events")
        .insert({
          social_account_id: account.id,
          provider: "instagram",
          reel_id: reelId,
          automation_id: automationId,
          instagram_comment_id: value.id,
          comment_text: value.text ?? "",
          commenter_id: value.from?.id ?? null,
          commenter_username: null,
          commented_at: value.timestamp ?? null,
          approval_mode: matched ? "automatic" : "manual",
          approval_status: matched ? "pending" : "not_required",
          event_status: matched ? "pending" : "completed",
          matched_keyword: matchedKeyword,
          public_reply_status: "pending",
          private_reply_status: "pending",
          resource_delivery_status: "pending",
        });
      processed += 1;
    }
  }

  return NextResponse.json({ received: true, processed });
}
