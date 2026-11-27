import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";

export const instant = false;

export default async function OrdersPage() {
  await connection();
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: orders } = await supabase
    .from("orders")
    .select("id,status,total_paise,currency,created_at,provider_order_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto min-h-[70vh] max-w-5xl px-5 py-16 sm:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Payment history</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Orders</h1>
      {(orders ?? []).length === 0 ? (
        <Card className="mt-10 border-dashed p-10 text-center">
          <p className="text-lg font-bold text-ink">No orders yet</p>
          <p className="mt-2 text-sm text-muted">Verified purchases will appear here.</p>
        </Card>
      ) : (
        <div className="mt-10 grid gap-4">
          {(orders ?? []).map((order) => (
            <Card key={order.id} className="p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-xs text-muted">{order.id}</p>
                  <p className="mt-2 text-sm text-muted">
                    {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-bold text-burgundy">
                    ₹{(order.total_paise / 100).toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs font-bold uppercase text-muted">{order.status}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
