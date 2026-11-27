import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRazorpayClient } from "@/lib/payments/razorpay";

export async function POST(request: Request) {
  let body: {
    razorpay_order_id?: string;
    razorpay_payment_id?: string;
    razorpay_signature?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (
    !body.razorpay_order_id ||
    !body.razorpay_payment_id ||
    !body.razorpay_signature ||
    !process.env.RAZORPAY_KEY_SECRET
  ) {
    return NextResponse.json({ error: "Incomplete payment data" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const expected = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update(`${body.razorpay_order_id}|${body.razorpay_payment_id}`)
    .digest("hex");

  const supplied = Buffer.from(body.razorpay_signature, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (
    supplied.length !== expectedBuffer.length ||
    !timingSafeEqual(supplied, expectedBuffer)
  ) {
    return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id,user_id,total_paise,currency,status")
    .eq("provider_order_id", body.razorpay_order_id)
    .maybeSingle();

  if (!order || order.user_id !== user.id) {
    return NextResponse.json({ error: "Payment order not found" }, { status: 404 });
  }

  try {
    const razorpay = createRazorpayClient();
    const payment = await razorpay.payments.fetch(body.razorpay_payment_id) as {
      amount: number;
      currency: string;
      order_id: string;
      status: string;
    };

    if (
      payment.status !== "captured" ||
      payment.order_id !== body.razorpay_order_id ||
      payment.amount !== order.total_paise ||
      payment.currency !== order.currency
    ) {
      return NextResponse.json({ error: "Payment was not confirmed" }, { status: 400 });
    }

    const { error: paymentError } = await admin
      .from("payments")
      .upsert(
        {
          order_id: order.id,
          provider_payment_id: body.razorpay_payment_id,
          provider_signature: body.razorpay_signature,
          status: "captured",
          amount_paise: payment.amount,
          currency: payment.currency,
          captured_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "provider_payment_id" },
      );

    if (paymentError) {
      return NextResponse.json({ error: "Could not record payment" }, { status: 500 });
    }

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
          user_id: user.id,
          product_id: item.product_id,
          order_id: order.id,
          granted_at: new Date().toISOString(),
        },
        { onConflict: "user_id,product_id,order_id" },
      );
    }

    return NextResponse.json({
      verified: true,
      orderId: order.id,
      status: "paid",
    });
  } catch {
    return NextResponse.json({ error: "Could not verify payment" }, { status: 502 });
  }
}
