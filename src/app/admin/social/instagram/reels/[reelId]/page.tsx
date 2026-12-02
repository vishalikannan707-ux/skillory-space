import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";
import { requireAdmin } from "@/lib/admin/require-admin";

export const instant = false;

export default async function ConfigureInstagramReelPage({
  params,
}: {
  params: Promise<{ reelId: string }>;
}) {
  await connection();
  await requireAdmin();
  const { reelId } = await params;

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
            <p className="mt-1 break-all font-mono text-sm text-[#F4F7FC]">{reelId}</p>
          </div>
          <span className="rounded-full border border-[#397BFF]/30 bg-[#397BFF]/10 px-3 py-1.5 text-xs font-semibold text-[#AFC8FF]">Waiting for setup</span>
        </div>

        <form className="mt-6 grid gap-5 md:grid-cols-2">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Keyword for this Reel</span>
            <input disabled className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm text-white/50 placeholder:text-white/30" placeholder="Unavailable until Reel setup is connected" />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Resource URL for this Reel</span>
            <input disabled type="url" className="h-12 w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 text-sm text-white/50 placeholder:text-white/30" placeholder="https://" />
          </label>
          <fieldset disabled className="rounded-xl border border-dashed border-white/15 p-4 md:col-span-2">
            <legend className="px-2 text-sm font-semibold text-[#F4F7FC]">Resource upload for this Reel</legend>
            <input type="file" aria-label="Upload a resource for this Reel" className="block w-full text-sm text-white/45 file:mr-4 file:rounded-lg file:border-0 file:bg-[#397BFF]/20 file:px-4 file:py-2 file:font-semibold file:text-[#AFC8FF]" />
            <p className="mt-2 text-xs text-[#B8C4D9]">Upload is unavailable in this UI-only stage.</p>
          </fieldset>
          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Public comment reply</span>
            <textarea disabled rows={3} className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm text-white/50 placeholder:text-white/30" placeholder="A public reply for this Reel" />
          </label>
          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-semibold text-[#F4F7FC]">Private reply</span>
            <textarea disabled rows={3} className="w-full rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm text-white/50 placeholder:text-white/30" placeholder="A private reply for this Reel" />
            <span className="mt-2 block text-xs text-[#B8C4D9]">Private reply availability and permissions have not been verified.</span>
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] p-4 md:col-span-2">
            <input disabled type="checkbox" className="size-4 accent-[#B8F36B]" />
            <span>
              <span className="block text-sm font-semibold text-[#F4F7FC]">Enable automation for this Reel</span>
              <span className="mt-1 block text-xs text-[#B8C4D9]">Automation cannot be enabled until Reel-specific settings can be saved.</span>
            </span>
          </label>
          <button disabled type="button" className="h-11 cursor-not-allowed rounded-xl border border-[#397BFF]/30 bg-[#397BFF]/35 px-5 text-sm font-bold text-white/55 md:col-span-2 md:justify-self-start">Save Reel configuration</button>
        </form>

        <p className="mt-5 rounded-xl border border-[#B8F36B]/15 bg-[#B8F36B]/[0.04] p-4 text-sm leading-6 text-[#B8C4D9]">
          Reel data and settings storage are not connected. This screen does not save, upload, send replies, or activate automation.
        </p>
      </Card>
    </section>
  );
}
