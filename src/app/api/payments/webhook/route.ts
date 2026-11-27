import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "Webhook is not configured" }, { status: 503 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing webhook signature" }, { status: 400 });
  }

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const supplied = Buffer.from(signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (
    supplied.length !== expectedBuffer.length ||
    !timingSafeEqual(supplied, expectedBuffer)
  ) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          currency?: string;
          status?: string;
        };
      };
    };
  };

  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid webhook body" }, { status: 400 });
  }

  const payment = event.payload?.payment?.entity;
  if (
    event.event !== "payment.captured" ||
    !payment?.id ||
    !payment.order_id ||
    payment.status !== "captured"
  ) {
    return NextResponse.json({ received: true });
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id,user_id,total_paise,currency")
    .eq("provider_order_id", payment.order_id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ received: true });
  }

  if (
    payment.amount !== order.total_paise ||
    payment.currency !== order.currency
  ) {
    return NextResponse.json({ error: "Webhook amount mismatch" }, { status: 400 });
  }

  await admin
    .from("payments")
    .upsert(
      {
        order_id: order.id,
        provider_payment_id: payment.id,
        status: "captured",
        amount_paise: payment.amount,
        currency: payment.currency,
        captured_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "provider_payment_id" },
    );

  await admin
    .from("orders")
    .update({ status: "paid", updated_at: new Date().toISOString() })
    .eq("id", order.id);

  const { data: item } = await admin
    .from("order_items")
    .select("product_id")
    .eq("order_id", order.id)
    .maybeSingle();

  if (item) {
    await admin.from("entitlements").upsert(
      {
        user_id: order.user_id,
        product_id: item.product_id,
        order_id: order.id,
        granted_at: new Date().toISOString(),
      },
      { onConflict: "user_id,product_id,order_id" },
    );
  }

  return NextResponse.json({ received: true });
}
