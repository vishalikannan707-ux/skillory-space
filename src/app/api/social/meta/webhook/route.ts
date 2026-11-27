import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  matchAutomationRule,
  type AutomationRule,
} from "@/lib/social/matching";

export async function GET(request: NextRequest) {
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;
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
  if (!appSecret || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Meta webhook is not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  if (!signature?.startsWith("sha256=")) {
    return NextResponse.json({ error: "Missing signature" }, { status: 401 });
  }

  const expected = createHmac("sha256", appSecret).update(rawBody).digest();
  const supplied = Buffer.from(signature.slice("sha256=".length), "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: {
    entry?: Array<{
      id?: string;
      changes?: Array<{
        field?: string;
        value?: {
          id?: string;
          text?: string;
          from?: { id?: string };
        };
      }>;
    }>;
  };
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: rules, error: rulesError } = await admin
    .from("automation_rules")
    .select("id,provider,keyword,resource_url,reply_template,active,approval_required")
    .eq("active", true);
  if (rulesError) {
    return NextResponse.json({ error: "Could not load automation rules" }, { status: 500 });
  }

  const events = (payload.entry ?? []).flatMap((entry) =>
    (entry.changes ?? [])
      .filter((change) => change.field === "comments" && change.value?.id)
      .map((change) => ({
        accountId: entry.id ?? null,
        eventId: change.value?.id as string,
        text: change.value?.text ?? "",
        commenterId: change.value?.from?.id ?? null,
      })),
  );

  for (const event of events) {
    const rule = matchAutomationRule(
      event.text,
      "instagram",
      (rules ?? []) as AutomationRule[],
    );
    const { error } = await admin.from("automation_logs").upsert(
      {
        provider: "instagram",
        external_event_id: event.eventId,
        matched_rule_id: rule?.id ?? null,
        comment_text: event.text,
        commenter_id: event.commenterId,
        reply_draft: rule?.reply_template
          ? rule.reply_template.replaceAll("{resource_url}", rule.resource_url ?? "")
          : null,
        status: rule ? "pending_review" : "unmatched",
      },
      { onConflict: "provider,external_event_id", ignoreDuplicates: true },
    );
    if (error) {
      return NextResponse.json({ error: "Could not record webhook event" }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true, processed: events.length });
}
