import { requireAdmin } from "@/lib/admin/require-admin";
import { Card } from "@/components/ui/card";
import { connection } from "next/server";

export const instant = false;

export default async function AdminLeadsPage() {
  await connection();
  const supabase = await requireAdmin();
  const [{ data: leads }, { data: subscribers }] = await Promise.all([
    supabase
      .from("leads")
      .select("id,name,email,source,interested_category,consent,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("newsletter_subscribers")
      .select("id,email,consent,source,unsubscribed_at,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Lead management</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Leads and subscribers</h1>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-xl font-bold text-burgundy">Leads</h2>
          <div className="mt-5 space-y-3">
            {(leads ?? []).length === 0 ? (
              <p className="text-sm text-muted">No consented leads recorded.</p>
            ) : (
              (leads ?? []).map((lead) => (
                <div key={lead.id} className="border-t border-burgundy/10 pt-3 text-sm">
                  <p className="font-bold text-ink">{lead.email}</p>
                  <p className="mt-1 text-muted">{lead.source} · {lead.interested_category ?? "General"}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-xl font-bold text-burgundy">Newsletter subscribers</h2>
          <div className="mt-5 space-y-3">
            {(subscribers ?? []).length === 0 ? (
              <p className="text-sm text-muted">No newsletter subscribers recorded.</p>
            ) : (
              (subscribers ?? []).map((subscriber) => (
                <div key={subscriber.id} className="border-t border-burgundy/10 pt-3 text-sm">
                  <p className="font-bold text-ink">{subscriber.email}</p>
                  <p className="mt-1 text-muted">
                    {subscriber.unsubscribed_at ? "Unsubscribed" : "Subscribed"} · {subscriber.source}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
