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
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Official API integrations</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Social automation</h1>
      <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
        Comments are matched to resource rules and added to a manual-review queue. This foundation does not publish replies or send private messages.
      </p>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-burgundy">Add keyword rule</h2>
        <form action={createAutomationRule} className="mt-5 grid gap-4 md:grid-cols-2">
          <label>
            <span className="mb-2 block text-sm font-bold">Keyword</span>
            <Input name="keyword" placeholder="PYTHON" required />
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Platform</span>
            <select name="provider" className="h-12 w-full rounded-xl border border-burgundy/20 bg-ivory px-4 text-sm">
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
            <textarea name="replyTemplate" className="min-h-24 w-full rounded-xl border border-burgundy/20 bg-ivory px-4 py-3 text-sm" />
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" name="active" />
            Enable matching
          </label>
          <p className="text-xs text-muted">Manual approval is always required before any reply.</p>
          <button type="submit" className="h-12 rounded-full bg-burgundy px-5 text-sm font-bold text-ivory md:justify-self-start">
            Save rule
          </button>
        </form>
      </Card>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-burgundy">Import YouTube comments</h2>
        <p className="mt-2 text-sm text-muted">Reads public comments for a video using the server-side YouTube Data API key. It does not publish replies.</p>
        <form action={importYouTubeComments} className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Input name="videoId" placeholder="11-character video ID" required maxLength={11} />
          <button type="submit" className="h-12 shrink-0 rounded-full border border-burgundy px-5 text-sm font-bold text-burgundy">
            Import comments
          </button>
        </form>
      </Card>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-4 text-xl font-bold text-burgundy">Keyword rules</h2>
          <div className="grid gap-3">
            {(rules ?? []).map((rule) => (
              <Card key={rule.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-bold text-ink">{rule.keyword}</p>
                    <p className="mt-1 text-xs text-muted">{rule.provider} · manual approval required</p>
                    {rule.resource_url && <p className="mt-2 break-all text-xs text-burgundy">{rule.resource_url}</p>}
                  </div>
                  <form action={setAutomationRuleActive}>
                    <input type="hidden" name="id" value={rule.id} />
                    <input type="hidden" name="active" value={String(!rule.active)} />
                    <button className="rounded-full border border-burgundy px-3 py-2 text-xs font-bold text-burgundy">
                      {rule.active ? "Disable" : "Enable"}
                    </button>
                  </form>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-xl font-bold text-burgundy">Interaction log</h2>
          <div className="grid gap-3">
            {(logs ?? []).map((log) => (
              <Card key={log.id} className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-mono text-xs uppercase text-burgundy">{log.provider} · {log.status}</p>
                  <p className="text-xs text-muted">{new Date(log.received_at).toLocaleDateString()}</p>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm text-ink">{log.comment_text || "(empty comment)"}</p>
                {log.reply_draft && (
                  <p className="mt-3 rounded-lg bg-cream p-3 text-sm text-muted">Draft: {log.reply_draft}</p>
                )}
                {log.status === "pending_review" && (
                  <form action={reviewAutomationLog} className="mt-4 flex gap-2">
                    <input type="hidden" name="id" value={log.id} />
                    <button name="status" value="approved" className="h-9 rounded-full bg-burgundy px-4 text-xs font-bold text-ivory">Approve draft</button>
                    <button name="status" value="ignored" className="h-9 rounded-full border border-burgundy px-4 text-xs font-bold text-burgundy">Ignore</button>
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
