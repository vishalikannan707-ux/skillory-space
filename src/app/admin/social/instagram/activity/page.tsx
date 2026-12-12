import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { InstagramAutomationNavigation } from "@/components/admin/instagram-automation-navigation";
import { requireAdmin } from "@/lib/admin/require-admin";

export const instant = false;

export default async function InstagramActivityPage() {
  await connection();
  const supabase = await requireAdmin();
  const { data: logs, error } = await supabase
    .from("automation_logs")
    .select("id,external_event_id,comment_text,reply_draft,status,received_at")
    .eq("provider", "instagram")
    .order("received_at", { ascending: false })
    .limit(100);

  return (
    <section>
      <InstagramAutomationNavigation active="activity" />
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Audit trail</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
        Activity <span className="editorial-script text-[#B8F36B]">logs.</span>
      </h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B8C4D9]">
        Existing Instagram automation records are shown when available. The current records are account-level and do not identify a Reel.
      </p>

      {error ? (
        <Card className="mt-8 border-[#397BFF]/30 p-6" role="status">
          <h2 className="font-bold text-[#F4F7FC]">Activity is unavailable</h2>
          <p className="mt-2 text-sm text-[#B8C4D9]">The activity records could not be loaded.</p>
        </Card>
      ) : logs?.length ? (
        <div className="mt-8 space-y-3">
          {logs.map((log) => (
            <Card key={log.id} className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full border border-[#397BFF]/30 bg-[#397BFF]/10 px-3 py-1 text-xs font-semibold text-[#AFC8FF]">Account-level · Reel not linked</span>
                <span className="text-xs text-[#B8C4D9]">{new Date(log.received_at).toLocaleString()}</span>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#F4F7FC]">{log.comment_text || "Comment text unavailable"}</p>
              {log.reply_draft ? <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#B8C4D9]">Reply draft: {log.reply_draft}</p> : null}
              <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#B8F36B]">{log.status}</p>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="mt-8 border-dashed border-white/20 p-8 sm:p-10" role="status">
          <h2 className="text-xl font-bold text-[#F4F7FC]">No Instagram activity records</h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#B8C4D9]">There are no records to display. No sample activity is shown.</p>
        </Card>
      )}
    </section>
  );
}
