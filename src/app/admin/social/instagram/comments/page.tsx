import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";
import { requireAdmin } from "@/lib/admin/require-admin";

export const instant = false;

export default async function InstagramCommentsPage() {
  await connection();
  const supabase = await requireAdmin();
  const { data: comments, error } = await supabase
    .from("instagram_comment_events")
    .select(
      "id, instagram_comment_id, commenter_id, commenter_username, comment_text, commented_at, received_at, approval_mode, approval_status, event_status, public_reply_status, private_reply_status, resource_delivery_status, matched_keyword",
    )
    .eq("provider", "instagram")
    .order("received_at", { ascending: false })
    .limit(100);

  return (
    <section>
      <InstagramAutomationNavigation active="comments" />
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Conversation center</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
        Comments <span className="editorial-script text-[#B8F36B]">& replies.</span>
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B8C4D9]">
        Review comment conversations associated with individual Reels. Each record tracks a single Instagram comment through claim, reply, and delivery states.
      </p>

      {error ? (
        <Card className="mt-8 border-[#397BFF]/30 p-6" role="status">
          <h2 className="font-bold text-[#F4F7FC]">Comments are unavailable</h2>
          <p className="mt-2 text-sm text-[#B8C4D9]">The comment records could not be loaded.</p>
        </Card>
      ) : comments?.length ? (
        <div className="mt-8 space-y-3">
          {comments.map((comment) => (
            <Card key={comment.id} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full border border-[#397BFF]/30 bg-[#397BFF]/10 px-3 py-1 text-xs font-semibold text-[#AFC8FF]">
                  {comment.approval_mode} · {comment.approval_status}
                </span>
                <span className="text-xs text-[#B8C4D9]">{new Date(comment.received_at).toLocaleString()}</span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#F4F7FC]">{comment.comment_text || "Comment text unavailable"}</p>
              {comment.commenter_username && (
                <p className="mt-2 text-xs text-[#B8C4D9]">From @{comment.commenter_username} ({comment.commenter_id})</p>
              )}
              {comment.matched_keyword && (
                <p className="mt-2 text-xs text-[#B8C4D9]">Matched keyword: {comment.matched_keyword}</p>
              )}
              <div className="mt-4 grid gap-2 sm:grid-cols-3 text-xs">
                <div className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
                  <p className="text-[0.65rem] font-semibold text-[#B8C4D9] uppercase tracking-wider">Event</p>
                  <p className="text-sm text-[#F4F7FC]">{comment.event_status}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
                  <p className="text-[0.65rem] font-semibold text-[#B8C4D9] uppercase tracking-wider">Public reply</p>
                  <p className="text-sm text-[#F4F7FC]">{comment.public_reply_status}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/[0.035] p-2">
                  <p className="text-[0.65rem] font-semibold text-[#B8C4D9] uppercase tracking-wider">Resource</p>
                  <p className="text-sm text-[#F4F7FC]">{comment.resource_delivery_status}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="mt-8 border-dashed border-white/20 p-8 sm:p-10" role="status">
          <h2 className="text-xl font-bold text-[#F4F7FC]">No Instagram comment records</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#B8C4D9]">
            There are no comment records to display. Comments appear here when they are received through the Instagram webhook and claimed for automation.
          </p>
        </Card>
      )}
    </section>
  );
}
