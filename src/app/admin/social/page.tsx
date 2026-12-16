import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/admin/require-admin";
import {
  createAutomationRule,
  importYouTubeComments,
  reviewAutomationLog,
  setAutomationRuleActive,
} from "@/lib/social/actions";

export const instant = false;

export default async function AdminSocialPage() {
  await connection();
  const supabase = await requireAdmin();
  const [{ data: rules }, { data: logs }] = await Promise.all([
    supabase
      .from("automation_rules")
      .select("id,provider,keyword,resource_url,reply_template,active,approval_required")
      .order("created_at", { ascending: false }),
    supabase
      .from("automation_logs")
      .select("id,provider,external_event_id,comment_text,reply_draft,status,received_at")
      .order("received_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#B8F36B]">Official API integrations</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Social automation</h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-[#B8C4D9]">
        Instagram comments matching active keyword rules receive automatic private replies. YouTube comment matches remain in the manual-review queue.
      </p>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-[#B8F36B]">Add keyword rule</h2>
        <form action={createAutomationRule} className="mt-5 grid gap-4 md:grid-cols-2">
          <label>
            <span className="mb-2 block text-sm font-bold">Keyword</span>
            <Input name="keyword" placeholder="PYTHON" required />
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Platform</span>
            <select name="provider" className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-4 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15">
              <option value="both">Instagram and YouTube</option>
              <option value="instagram">Instagram</option>
              <option value="youtube">YouTube</option>
            </select>
          </label>
          <label className="md:col-span-2">
            <span className="mb-2 block text-sm font-bold">Resource URL</span>
            <Input name="resourceUrl" type="url" placeholder="https://" />
          </label>
          <label className="md:col-span-2">
            <span className="mb-2 block text-sm font-bold">Reply draft (use {"{resource_url}"} for the matched link)</span>
            <textarea name="replyTemplate" className="min-h-24 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-4 py-3 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15" />
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" name="active" />
            Enable matching
          </label>
          <p className="text-xs text-[#B8C4D9]">Manual approval is always required before any reply.</p>
          <button type="submit" className="h-12 rounded-xl border border-[#397BFF] bg-[#397BFF] px-5 text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.22)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] md:justify-self-start">
            Save rule
          </button>
        </form>
      </Card>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-[#B8F36B]">Import YouTube comments</h2>
        <p className="mt-2 text-sm text-[#B8C4D9]">Reads public comments for a video using the server-side YouTube Data API key. It does not publish replies.</p>
        <form action={importYouTubeComments} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Input name="videoId" placeholder="11-character video ID" required maxLength={11} />
          <button type="submit" className="h-12 shrink-0 rounded-xl border border-white/20 bg-white/[0.04] px-5 text-sm font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/55 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
            Import comments
          </button>
        </form>
      </Card>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-xl font-bold text-[#B8F36B]">Keyword rules</h2>
          <div className="grid gap-3">
            {(rules ?? []).map((rule) => (
              <Card key={rule.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-bold text-[#F4F7FC]">{rule.keyword}</p>
                    <p className="mt-1 text-xs text-[#B8C4D9]">
                      {rule.provider === "youtube"
                        ? "YouTube · manual review"
                        : "Instagram · automatic private reply"}
                    </p>
                    {rule.resource_url && <p className="mt-2 break-all text-xs text-[#B8F36B]">{rule.resource_url}</p>}
                  </div>
                  <form action={setAutomationRuleActive}>
                    <input type="hidden" name="id" value={rule.id} />
                    <input type="hidden" name="active" value={String(!rule.active)} />
                    <button className="rounded-full border border-white/20 bg-white/[0.04] px-3 py-2 text-xs font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/55 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
                      {rule.active ? "Disable" : "Enable"}
                    </button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-xl font-bold text-[#B8F36B]">Interaction log</h2>
          <div className="grid gap-3">
            {(logs ?? []).map((log) => (
              <Card key={log.id} className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-xs uppercase text-[#B8F36B]">{log.provider} · {log.status}</p>
                  <p className="text-xs text-[#B8C4D9]">{new Date(log.received_at).toLocaleDateString()}</p>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-[#F4F7FC]">{log.comment_text || "(empty comment)"}</p>
                {log.reply_draft && (
                  <p className="mt-3 rounded-lg bg-white/[0.06] p-3 text-sm text-[#B8C4D9]">Draft: {log.reply_draft}</p>
                )}
                {log.status === "pending_review" && (
                  <form action={reviewAutomationLog} className="mt-4 flex gap-2">
                    <input type="hidden" name="id" value={log.id} />
                    <button name="status" value="approved" className="h-9 rounded-full border border-[#397BFF] bg-[#397BFF] px-4 text-xs font-bold text-[#F4F7FC] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F36B]">Approve draft</button>
                    <button name="status" value="ignored" className="h-9 rounded-full border border-white/20 bg-white/[0.04] px-4 text-xs font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/55 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F36B]">Ignore</button>
                  </form>
                )}
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
