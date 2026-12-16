import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { CustomerDashboardNavigation } from "@/components/dashboard/customer-dashboard-navigation";

export const instant = false;

export default async function OrdersPage() {
  await connection();
  if (!hasSupabaseConfig()) {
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
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-10 text-[#F4F7FC] sm:px-8 sm:py-14 lg:px-12 lg:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[34rem] rounded-full bg-[#397BFF]/12 blur-[120px]" />
        <div className="absolute -right-48 top-1/3 size-[36rem] rounded-full bg-[#397BFF]/[0.08] blur-[130px]" />
      </div>
      <div className="mx-auto max-w-5xl">
      <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-[#B8F36B]">Payment history</p>
      <h1 className="editorial-heading mt-4 text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Your <span className="editorial-script text-[#B8F36B]">orders.</span></h1>
      <CustomerDashboardNavigation active="orders" />
      {(orders ?? []).length === 0 ? (
        <Card className="mt-8 border-dashed border-white/20 p-8 text-center sm:p-12">
          <p className="text-lg font-bold text-[#F4F7FC]">No orders yet</p>
          <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">Verified purchases will appear here.</p>
        </Card>
      ) : (
        <div className="mt-8 grid gap-3">
          {(orders ?? []).map((order) => (
            <Card key={order.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="break-all font-mono text-xs text-white/60">{order.id}</p>
                  <p className="mt-2 text-sm text-[#B8C4D9]">
                    {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="font-bold text-[#B8F36B]">
                    ₹{(order.total_paise / 100).toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-[#B8C4D9]">{order.status}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      </div>
    </main>
  );
}
