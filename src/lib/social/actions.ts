"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";
import { matchAutomationRule, type AutomationRule } from "@/lib/social/matching";
import { createAdminClient } from "@/lib/supabase/admin";

function sluglessKeyword(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleUpperCase();
}

export async function createAutomationRule(formData: FormData) {
  await requireAdmin();
  const provider = String(formData.get("provider") ?? "both");
  const keyword = sluglessKeyword(String(formData.get("keyword") ?? ""));
  const resourceUrl = String(formData.get("resourceUrl") ?? "").trim();
  const replyTemplate = String(formData.get("replyTemplate") ?? "").trim();
  const active = formData.get("active") === "on";

  if (
    !keyword ||
    !["instagram", "youtube", "both"].includes(provider) ||
    (resourceUrl && !URL.canParse(resourceUrl))
  ) {
    redirect("/admin/social?error=invalid_rule");
  }

  const supabase = await createAdminClient();
  const { error } = await supabase.from("automation_rules").insert({
    provider,
    keyword,
    resource_url: resourceUrl || null,
    reply_template: replyTemplate || null,
    active,
    approval_required: true,
  });

  if (error) redirect("/admin/social?error=rule_create_failed");
  revalidatePath("/admin/social");
  redirect("/admin/social?message=rule_created");
}

export async function setAutomationRuleActive(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "true";
  if (!id) redirect("/admin/social?error=invalid_rule");

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("automation_rules")
    .update({ active, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) redirect("/admin/social?error=rule_update_failed");
  revalidatePath("/admin/social");
  redirect("/admin/social?message=rule_updated");
}

export async function reviewAutomationLog(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["approved", "ignored"].includes(status)) {
    redirect("/admin/social?error=invalid_review");
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("automation_logs")
    .update({ status, reviewed_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "pending_review");

  if (error) redirect("/admin/social?error=review_failed");
  revalidatePath("/admin/social");
  redirect("/admin/social?message=review_saved");
}

export async function importYouTubeComments(formData: FormData) {
  await requireAdmin();
  const videoId = String(formData.get("videoId") ?? "").trim();
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) redirect("/admin/social?error=youtube_not_configured");
  if (!/^[\w-]{11}$/.test(videoId)) {
    redirect("/admin/social?error=invalid_video_id");
  }

  let response: Response;
  try {
    response = await fetch(
      `https://youtube.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${encodeURIComponent(videoId)}&maxResults=100&textFormat=plainText&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" },
    );
  } catch {
    redirect("/admin/social?error=youtube_unreachable");
  }
  if (!response.ok) redirect("/admin/social?error=youtube_fetch_failed");

  const payload = (await response.json()) as {
    items?: Array<{
      id?: string;
      snippet?: {
        topLevelComment?: {
          id?: string;
          snippet?: { textOriginal?: string; textDisplay?: string; authorChannelId?: { value?: string } };
        };
      };
    }>;
  };

  const supabase = createAdminClient();
  const { data: rules, error: rulesError } = await supabase
    .from("automation_rules")
    .select("id,provider,keyword,resource_url,reply_template,active,approval_required")
    .eq("active", true);
  if (rulesError) redirect("/admin/social?error=rule_load_failed");

  let processed = 0;
  for (const item of payload.items ?? []) {
    const comment = item.snippet?.topLevelComment;
    const externalEventId = comment?.id ?? item.id;
    if (!externalEventId) continue;

    const text = comment?.snippet?.textOriginal ?? comment?.snippet?.textDisplay ?? "";
    const rule = matchAutomationRule(
      text,
      "youtube",
      (rules ?? []) as AutomationRule[],
    );
    const { error } = await supabase.from("automation_logs").upsert(
      {
        provider: "youtube",
        external_event_id: externalEventId,
        matched_rule_id: rule?.id ?? null,
        comment_text: text,
        commenter_id: comment?.snippet?.authorChannelId?.value ?? null,
        reply_draft: rule?.reply_template
          ? rule.reply_template.replaceAll("{resource_url}", rule.resource_url ?? "")
          : null,
        status: rule ? "pending_review" : "unmatched",
      },
      { onConflict: "provider,external_event_id", ignoreDuplicates: true },
    );
    if (error) redirect("/admin/social?error=comment_save_failed");
    processed += 1;
  }

  revalidatePath("/admin/social");
  redirect(`/admin/social?imported=${processed}`);
}
