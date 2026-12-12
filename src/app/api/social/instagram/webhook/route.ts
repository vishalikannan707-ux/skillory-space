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

      await admin
        .from("instagram_comment_events")
        .insert({
          social_account_id: account.id,
          provider: "instagram",
          instagram_comment_id: value.id,
          comment_text: value.text ?? "",
          commenter_id: value.from?.id ?? null,
          commenter_username: null,
          commented_at: value.timestamp ?? null,
          approval_mode: "manual",
          approval_status: "pending",
          event_status: "pending",
          public_reply_status: "pending",
          private_reply_status: "pending",
          resource_delivery_status: "pending",
        });
      processed += 1;
    }
  }

  return NextResponse.json({ received: true, processed });
}
