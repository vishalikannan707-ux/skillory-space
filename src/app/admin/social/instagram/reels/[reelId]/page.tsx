import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";
import { ReelConfigForm } from "@/components/admin/reel-config-form";
import { requireAdmin } from "@/lib/admin/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const instant = false;

type ReelData = {
  id: string;
  instagram_media_id: string;
  caption: string | null;
  permalink: string | null;
  thumbnail_url: string | null;
  published_at: string | null;
};

export default async function ConfigureInstagramReelPage({
  params,
}: {
  params: Promise<{ reelId: string }>;
}) {
  await connection();
  await requireAdmin();
  const { reelId } = await params;
  const admin = createAdminClient();

  const { data: reel, error: reelError } = await admin
    .from("instagram_reels")
    .select("id, instagram_media_id, caption, permalink, thumbnail_url, published_at")
    .eq("id", reelId)
    .maybeSingle();

  const { data: automation, error: automationError } = await admin
    .from("instagram_reel_automations")
    .select("keyword, resource_url, public_reply_template, private_reply_template, enabled, configuration_status, approval_mode")
    .eq("reel_id", reelId)
    .maybeSingle();

  const initial = {
    keyword: automation?.keyword ?? null,
    resource_url: automation?.resource_url ?? null,
    public_reply_template: automation?.public_reply_template ?? null,
    private_reply_template: automation?.private_reply_template ?? null,
    enabled: automation?.enabled ?? false,
    configuration_status: automation?.configuration_status ?? "waiting_for_setup",
  };

  const reelInfo: ReelData = reel ?? {
    id: reelId,
    instagram_media_id: reelId,
    caption: null,
    permalink: null,
    thumbnail_url: null,
    published_at: null,
  };

  return (
    <section>
      <InstagramAutomationNavigation active="reels" />
      <Link href="/admin/social/instagram/reels" className="text-sm font-semibold text-[#B8C4D9] hover:text-[#B8F36B]">← Back to My Reels</Link>
      <p className="mt-7 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Independent Reel setup</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
        Configure <span className="editorial-script text-[#B8F36B]">this Reel.</span>
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B8C4D9]">Every configuration belongs to this Reel only. No settings are shared with other Reels.</p>

      <Card className="mt-8 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#B8C4D9]">Reel reference</p>
            <p className="mt-1 break-all font-mono text-sm text-[#F4F7FC]">{reelInfo.instagram_media_id}</p>
          </div>
          <span className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${initial.configuration_status === "active" ? "border-[#B8F36B]/35 bg-[#B8F36B]/10 text-[#B8F36B]" : "border-[#397BFF]/30 bg-[#397BFF]/10 text-[#AFC8FF]"}`}>
            {initial.configuration_status.replace("_", " ").toUpperCase()}
          </span>
        </div>

        <ReelConfigForm reelId={reelInfo.id} initial={initial} />

        {reelError || automationError ? (
          <p className="mt-5 rounded-xl border border-[#397BFF]/30 bg-[#397BFF]/10 p-4 text-sm text-[#F4F7FC]">Could not load Reel configuration. The Reel may not exist or may not have been synced yet.</p>
        ) : null}

        <p className="mt-5 rounded-xl border border-[#B8F36B]/15 bg-[#B8F36B]/[0.04] p-4 text-sm leading-6 text-[#B8C4D9]">
          Reel-specific settings are saved independently. Keyword matching, resource delivery, and comment replies apply only to this Reel.
        </p>
      </Card>
    </section>
  );
}
