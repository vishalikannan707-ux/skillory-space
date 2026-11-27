import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin/require-admin";
import { setAssistantEnabled } from "@/lib/ai/actions";

export const instant = false;

export default async function AdminAIPage() {
  await connection();
  const supabase = await requireAdmin();
  const [{ data: settings }, { data: messages }] = await Promise.all([
    supabase
      .from("ai_settings")
      .select("assistant_enabled,updated_at")
      .eq("id", true)
      .maybeSingle(),
    supabase
      .from("ai_messages")
      .select("id,conversation_id,role,content,created_at")
      .eq("role", "user")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);
  const enabled = settings?.assistant_enabled ?? false;

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Assistant management</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Skillory AI</h1>
      <Card className="mt-8 flex flex-col gap-5 p-7 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-bold text-ink">Assistant status</p>
          <p className="mt-2 text-sm text-muted">
            {enabled ? "Enabled (subject to API configuration)" : "Disabled"}
          </p>
        </div>
        <form action={setAssistantEnabled}>
          <input type="hidden" name="enabled" value={String(!enabled)} />
          <button className="h-11 rounded-full bg-burgundy px-5 text-sm font-bold text-ivory">
            {enabled ? "Disable assistant" : "Enable assistant"}
          </button>
        </form>
      </Card>
      <p className="mt-5 max-w-3xl text-sm leading-7 text-muted">
        Responses are grounded in published products and a small verified FAQ set. The assistant cannot inspect orders or customer data. Database message logging is enabled; disclose this in the privacy policy before public launch.
      </p>

      <h2 className="mb-4 mt-10 text-xl font-bold text-burgundy">Recent questions</h2>
      <div className="grid gap-3">
        {(messages ?? []).length === 0 ? (
          <Card className="p-6 text-sm text-muted">No assistant conversations recorded.</Card>
        ) : (
          (messages ?? []).map((message) => (
            <Card key={message.id} className="p-5">
              <p className="whitespace-pre-wrap text-sm leading-7 text-ink">{message.content}</p>
              <p className="mt-3 font-mono text-[0.65rem] text-muted">
                {new Date(message.created_at).toLocaleString()}
              </p>
            </Card>
          ))
        )}
      </div>
    </section>
  );
}
