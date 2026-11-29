import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin";
import { createRazorpayClient } from "@/lib/payments/razorpay";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { recordCapturedPayment } from "@/lib/payments/record-captured-payment";

export async function POST(request: Request) {
  if (
    !hasSupabaseConfig() ||
    !hasSupabaseAdminConfig() ||
    !process.env.RAZORPAY_KEY_ID ||
    !process.env.RAZORPAY_KEY_SECRET
  ) {
    return NextResponse.json({ error: "Payment verification is unavailable" }, { status: 503 });
  }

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
  if (!user.email_confirmed_at) {
    return NextResponse.json({ error: "Email confirmation required" }, { status: 403 });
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
  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id,user_id,total_paise,currency,status")
    .eq("provider_order_id", body.razorpay_order_id)
    .maybeSingle();

  if (orderError) {
    console.error("Could not load payment order", {
      code: orderError.code ?? "unknown",
    });
    return NextResponse.json({ error: "Could not verify payment" }, { status: 500 });
  }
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

    const recorded = await recordCapturedPayment(admin, {
      orderId: order.id,
      userId: user.id,
      paymentId: body.razorpay_payment_id,
      amount: payment.amount,
      currency: payment.currency,
    });
    if (!recorded) {
      return NextResponse.json({ error: "Payment was received but access is still being confirmed" }, { status: 500 });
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
