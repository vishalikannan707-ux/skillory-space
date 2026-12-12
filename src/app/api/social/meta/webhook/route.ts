import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  createAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin";
import {
  matchAutomationRule,
  type AutomationRule,
} from "@/lib/social/matching";

type InstagramWebhookPayload = {
  object?: string;
  entry?: Array<{
    id?: string;
    changes?: Array<{
      field?: string;
      value?: {
        id?: string;
        text?: string;
        from?: { id?: string };
        media_id?: string;
      };
    }>;
  }>;
};

function buildReplyText(template: string | null, resourceUrl: string | null) {
  if (!template || !template.trim()) return null;
  if (template.includes("{resource_url}") && !resourceUrl) return null;
  let text = template.replaceAll("{resource_url}", resourceUrl ?? "").trim();
  if (resourceUrl && !text.includes(resourceUrl)) {
    text = `${text}\n${resourceUrl}`;
  }
  return text || null;
}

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
  if (!appSecret || !hasSupabaseAdminConfig()) {
    return NextResponse.json({ error: "Meta webhook is not configured" }, { status: 503 });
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

  let payload: InstagramWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const instagramAccountId = process.env.INSTAGRAM_ACCOUNT_ID;
  if (!instagramAccountId) {
    return NextResponse.json({ error: "Instagram webhook is not configured" }, { status: 503 });
  }

  const events: Array<{
    eventId: string;
    text: string;
    commenterId: string | null;
    mediaId: string | null;
  }> = [];
  if (payload.object === "instagram") {
    for (const entry of payload.entry ?? []) {
      if (entry.id !== instagramAccountId) continue;
      for (const change of entry.changes ?? []) {
        const value = change.value;
        if (change.field !== "comments" || !value?.id) continue;
        events.push({
          eventId: value.id,
          text: value.text ?? "",
          commenterId: value.from?.id ?? null,
          mediaId: value.media_id ?? null,
        });
      }
    }
  }

  if (events.length === 0) {
    return NextResponse.json({ received: true, processed: 0 });
  }

  const admin = createAdminClient();

  // Load global automation rules as fallback
  const { data: globalRules, error: rulesError } = await admin
    .from("automation_rules")
    .select("id,provider,keyword,resource_url,reply_template,active,approval_required")
    .eq("active", true);
  if (rulesError) {
    return NextResponse.json({ error: "Could not load automation rules" }, { status: 500 });
  }

  let processed = 0;
  for (const event of events) {
    // Look up per-Reel automation by media_id
    let perReelRule: { keyword?: string | null; resource_url?: string | null; public_reply_template?: string | null; private_reply_template?: string | null; enabled?: boolean } | null = null;
    let reelId: string | null = null;

    if (event.mediaId) {
      const { data: reel } = await admin
        .from("instagram_reels")
        .select("id")
        .eq("instagram_media_id", event.mediaId)
        .maybeSingle();
      reelId = reel?.id ?? null;
      if (reelId) {
        const { data: automation } = await admin
          .from("instagram_reel_automations")
          .select("keyword, resource_url, public_reply_template, private_reply_template, enabled")
          .eq("reel_id", reelId)
          .maybeSingle();
        if (automation?.enabled) {
          perReelRule = automation;
        }
      }
    }

    // Determine matching rule: per-Reel takes precedence, fall back to global rules
    let matched = false;
    let replyTemplate: string | null = null;
    let resourceUrl: string | null = null;
    let matchedRuleId: string | null = null;

    if (perReelRule) {
      matched = matchKeyword(event.text, perReelRule.keyword ?? null);
      replyTemplate = perReelRule.public_reply_template ?? null;
      resourceUrl = perReelRule.resource_url ?? null;
    } else {
      const rule = matchAutomationRule(
        event.text,
        "instagram",
        (globalRules ?? []) as AutomationRule[],
      );
      if (rule) {
        matched = true;
        matchedRuleId = rule.id;
        replyTemplate = rule.reply_template ?? null;
        resourceUrl = rule.resource_url ?? null;
      }
    }

    const replyText = replyTemplate ? buildReplyText(replyTemplate, resourceUrl) : null;
    const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
    const apiVersion = process.env.META_GRAPH_API_VERSION;
    if (
      matched &&
      replyText &&
      (!accessToken || !apiVersion || !/^v\d+\.\d+$/.test(apiVersion))
    ) {
      return NextResponse.json({ error: "Instagram messaging is not configured" }, { status: 503 });
    }

    // Claim the comment before sending; the unique event key prevents retries from replying twice.
    const { data: inserted, error } = await admin.from("automation_logs").upsert(
      {
        provider: "instagram",
        external_event_id: event.eventId,
        matched_rule_id: matchedRuleId,
        comment_text: event.text,
        commenter_id: event.commenterId,
        reply_draft: replyText,
        status: matched ? (replyText ? "approved" : "failed") : "unmatched",
        error_message: matched && !replyText ? "Missing usable reply template" : null,
      },
      { onConflict: "provider,external_event_id", ignoreDuplicates: true },
    ).select("id").maybeSingle();
    if (error) {
      return NextResponse.json({ error: "Could not record webhook event" }, { status: 500 });
    }
    if (!inserted) continue;

    processed += 1;
    if (!matched || !replyText || !accessToken || !apiVersion) continue;

    let response: Response;
    try {
      response = await fetch(
        `https://graph.facebook.com/${apiVersion}/${instagramAccountId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            recipient: { comment_id: event.eventId },
            message: { text: replyText },
          }),
          cache: "no-store",
          redirect: "error",
        },
      );
    } catch {
      const { error: updateError } = await admin
        .from("automation_logs")
        .update({
          status: "failed",
          error_message: "Meta private reply request failed",
        })
        .eq("provider", "instagram")
        .eq("external_event_id", event.eventId);
      if (updateError) {
        return NextResponse.json({ error: "Could not record reply outcome" }, { status: 500 });
      }
      continue;
    }

    if (!response.ok) {
      const { error: updateError } = await admin
        .from("automation_logs")
        .update({
          status: "failed",
          error_message: `Meta private reply returned HTTP ${response.status}`,
        })
        .eq("provider", "instagram")
        .eq("external_event_id", event.eventId);
      if (updateError) {
        return NextResponse.json({ error: "Could not record reply outcome" }, { status: 500 });
      }
      continue;
    }

    const { error: updateError } = await admin
      .from("automation_logs")
      .update({ status: "replied", error_message: null })
      .eq("provider", "instagram")
      .eq("external_event_id", event.eventId);
    if (updateError) {
      return NextResponse.json({ error: "Could not record reply outcome" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true, processed });
}
