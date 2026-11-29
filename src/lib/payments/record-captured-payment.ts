import { createAdminClient } from "@/lib/supabase/admin";

type CapturedPayment = {
  orderId: string;
  userId: string;
  paymentId: string;
  amount: number;
  currency: string;
};

export async function recordCapturedPayment(
  admin: ReturnType<typeof createAdminClient>,
  payment: CapturedPayment,
) {
  const timestamp = new Date().toISOString();
  const { error: paymentError } = await admin.from("payments").upsert(
    {
      order_id: payment.orderId,
      provider_payment_id: payment.paymentId,
      status: "captured",
      amount_paise: payment.amount,
      currency: payment.currency,
      captured_at: timestamp,
      updated_at: timestamp,
    },
    { onConflict: "provider_payment_id" },
  );
  if (paymentError) {
    console.error("Could not save captured payment", {
      code: paymentError.code ?? "unknown",
    });
    return false;
  }

  const { data: item, error: itemError } = await admin
    .from("order_items")
    .select("product_id")
    .eq("order_id", payment.orderId)
    .maybeSingle();
  if (itemError || !item) {
    console.error("Could not find captured payment order item", {
      code: itemError?.code ?? (item ? "unknown" : "missing_order_item"),
    });
    return false;
  }

  const { error: entitlementError } = await admin.from("entitlements").upsert(
    {
      user_id: payment.userId,
      product_id: item.product_id,
      order_id: payment.orderId,
      granted_at: timestamp,
    },
    { onConflict: "user_id,product_id,order_id" },
  );
  if (entitlementError) {
    console.error("Could not grant captured payment entitlement", {
      code: entitlementError.code ?? "unknown",
    });
    return false;
  }

  const { error: orderError } = await admin
    .from("orders")
    .update({ status: "paid", updated_at: timestamp })
    .eq("id", payment.orderId);
  if (orderError) {
    console.error("Could not mark captured payment order as paid", {
      code: orderError.code ?? "unknown",
    });
    return false;
  }

  return true;
}
