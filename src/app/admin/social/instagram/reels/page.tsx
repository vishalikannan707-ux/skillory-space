import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { SyncReelsButton } from "@/components/admin/sync-reels-button";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";
import { requireAdmin } from "@/lib/admin/require-admin";

export const instant = false;

export default async function InstagramReelsPage() {
  await connection();
  const supabase = await requireAdmin();
  const { data: account } = await supabase
    .from("social_accounts")
    .select("id, account_name")
    .eq("provider", "instagram")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: reels } = await supabase
    .from("instagram_reels")
    .select(
      "id, instagram_media_id, caption, permalink, media_type, thumbnail_url, published_at, fetched_at",
    )
    .eq("provider", "instagram")
    .order("published_at", { ascending: false });

  return (
    <section>
      <InstagramAutomationNavigation active="reels" />
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">
        Instagram library
      </p>
      <div className="mt-3 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="editorial-heading text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
            My <span className="editorial-script text-[#B8F36B]">Reels.</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#B8C4D9]">
            Reel cards are listed here from your connected Instagram account. Sync to fetch the latest Reels.
          </p>
        </div>
        {account ? (
          <SyncReelsButton socialAccountId={account.id} />
        ) : (
          <button
            type="button"
            disabled
            title="Connect an Instagram account before syncing Reels"
            className="h-11 shrink-0 rounded-xl border border-[#397BFF]/40 bg-[#397BFF]/50 px-5 text-sm font-bold text-[#F4F7FC]/70 opacity-70 cursor-not-allowed"
          >
            Sync Reels
          </button>
        )}
      </div>

      {reels && reels.length > 0 ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(reels ?? []).map((reel) => (
            <Card key={reel.id} className="p-5 sm:p-6">
              {reel.thumbnail_url && (
                <img
                  src={reel.thumbnail_url}
                  alt="Reel thumbnail"
                  className="w-full h-48 object-cover rounded-xl mb-4"
                  loading="lazy"
                />
              )}
              <p className="text-sm font-semibold text-[#F4F7FC]">
                {reel.instagram_media_id}
              </p>
              {reel.caption && (
                <p className="mt-2 text-sm leading-6 text-[#B8C4D9] line-clamp-2">
                  {reel.caption}
                </p>
              )}
              {reel.permalink && (
                <a
                  href={reel.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block text-xs text-[#397BFF] hover:text-[#B8F36B]"
                >
                  View on Instagram
                </a>
              )}
              <Link
                href={`/admin/social/instagram/reels/${reel.id}`}
                className="mt-4 inline-flex min-h-10 items-center rounded-lg font-semibold text-[#F4F7FC] transition hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
              >
                Configure Reel <span aria-hidden="true" className="ml-2 text-[#B8F36B]">↗</span>
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="mt-8 border-dashed border-white/20 p-8 text-center sm:p-12">
          <span aria-hidden="true" className="mx-auto grid size-14 place-items-center rounded-2xl border border-[#397BFF]/25 bg-[#397BFF]/[0.09] text-2xl text-[#B8F36B]">
            ◎
          </span>
          <h2 className="mt-5 text-xl font-bold text-[#F4F7FC]">No Reels yet</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-[#B8C4D9]">
            Sync your Instagram Reels to see them here. Once fetched, each card can open its own independent configuration.
          </p>
          {account ? (
            <SyncReelsButton socialAccountId={account.id} />
          ) : (
            <p className="mt-4 text-sm text-[#B8C4D9]">
              Connect an Instagram account to begin syncing Reels.
            </p>
          )}
        </Card>
      )}
    </section>
  );
}
