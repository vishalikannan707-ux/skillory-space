import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { SyncReelsButton } from "@/components/admin/sync-reels-button";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";
import { requireAdmin } from "@/lib/admin/require-admin";

export const instant = false;

export default async function InstagramOverviewPage() {
  await connection();
  const supabase = await requireAdmin();
  const { data: account, error } = await supabase
    .from("social_accounts")
    .select("id,account_name,enabled")
    .eq("provider", "instagram")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const connectionLabel = error
    ? "Status unavailable"
    : account?.enabled
      ? "Connected"
      : "Disconnected";

  return (
    <section>
      <InstagramAutomationNavigation active="overview" />
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">
        Instagram workspace
      </p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
        Instagram <span className="editorial-script text-[#B8F36B]">automation.</span>
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B8C4D9]">
        Configure each Reel independently. This workspace does not apply a shared keyword or resource across Reels.
      </p>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Card className="p-6 sm:p-7">
          <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#B8C4D9]">
            Instagram connection
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className={`size-2.5 rounded-full ${error ? "bg-[#397BFF]" : account?.enabled ? "bg-[#B8F36B] shadow-[0_0_14px_rgba(184,243,107,0.7)]" : "bg-white/35"}`} />
            <h2 className="text-xl font-bold text-[#F4F7FC]">{connectionLabel}</h2>
          </div>
          <p className="mt-3 text-sm leading-6 text-[#B8C4D9]">
            {error
              ? "Connection status could not be checked."
              : account?.enabled
                ? account.account_name || "An Instagram account is enabled."
                : "No enabled Instagram account is available."}
          </p>
        </Card>

        <Card className="p-6 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">
                Reel library
              </p>
              <h2 className="mt-2 text-xl font-bold text-[#F4F7FC]">Sync Reels</h2>
            </div>
            {account ? (
              <SyncReelsButton socialAccountId={account.id} />
            ) : (
              <button
                type="button"
                disabled
                title="Connect an Instagram account before syncing Reels"
                className="h-11 rounded-xl border border-[#397BFF]/40 bg-[#397BFF]/50 px-5 text-sm font-bold text-[#F4F7FC]/70 opacity-70 cursor-not-allowed"
              >
                Sync Reels
              </button>
            )}
          </div>
          <p className="mt-3 text-sm leading-6 text-[#B8C4D9]">
            {account
              ? "Fetch Reels from your connected Instagram account into the Reel library."
              : "Connect an Instagram account to sync Reels."}
          </p>
        </Card>
      </div>

      <Card className="mt-5 border-[#B8F36B]/20 bg-[#B8F36B]/[0.045] p-5 sm:p-6">
        <p className="text-sm font-semibold text-[#B8F36B]">Independent Reel setup</p>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#B8C4D9]">
          A Reel’s keyword, resource, reply settings and active state belong to that Reel alone. Reel setup and saving are not available until Reel data can be loaded and settings can be stored.
        </p>
        <Link
          href="/admin/social/instagram/reels"
          className="mt-4 inline-flex min-h-10 items-center rounded-lg font-semibold text-[#F4F7FC] transition hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
        >
          Open My Reels <span aria-hidden="true" className="ml-2 text-[#B8F36B]">↗</span>
        </Link>
      </Card>
    </section>
  );
}
