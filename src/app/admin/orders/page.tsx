import { Card } from "@/components/ui/card";
import { requireAdmin } from "@/lib/admin/require-admin";

export const instant = false;

export default async function AdminOrdersPage() {
  const supabase = await requireAdmin();
  const { data: orders, error } = await supabase
    .from("orders")
    .select(
      "id,user_id,status,total_paise,currency,created_at,order_items(product_title,quantity),payments(status,captured_at)",
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    console.error("Could not load admin order list", {
      code: error.code ?? "unknown",
    });
  }

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">
        Administration
      </p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Orders</h1>
      <p className="mt-4 text-sm leading-7 text-muted">
        Verified payment records are read-only here. Payment and entitlement state is changed only by verified provider events.
      </p>
      {error ? (
        <p role="alert" className="mt-8 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          Orders could not be loaded. Please try again later.
        </p>
      ) : (orders ?? []).length === 0 ? (
        <Card className="mt-8 border-dashed p-8 text-center">
          <p className="font-bold text-ink">No orders yet</p>
        </Card>
      ) : (
        <div className="mt-8 space-y-4">
          {orders?.map((order) => (
            <Card key={order.id} className="p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-mono text-xs text-muted">{order.id}</p>
                  <p className="mt-2 text-sm text-muted">
                    Customer ID: {order.user_id}
                  </p>
                  <p className="mt-2 font-bold text-ink">
                    {(order.order_items ?? [])
                      .map((item) => `${item.product_title} × ${item.quantity}`)
                      .join(", ") || "No order item"}
                  </p>
                  <p className="mt-2 text-xs text-muted">
                    {new Date(order.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-bold text-burgundy">
                    {order.currency} {(order.total_paise / 100).toFixed(2)}
                  </p>
                  <p className="mt-1 text-sm font-bold uppercase text-muted">
                    {order.status}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    Payment: {(order.payments ?? []).map((payment) => payment.status).join(", ") || "not recorded"}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
