import { createHmac, timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";
import {
  createAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin";
import { recordCapturedPayment } from "@/lib/payments/record-captured-payment";

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !hasSupabaseAdminConfig()) {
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
    typeof payment.amount !== "number" ||
    typeof payment.currency !== "string" ||
    payment.status !== "captured"
  ) {
    return NextResponse.json({ received: true });
  }

  const admin = createAdminClient();
  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id,user_id,total_paise,currency")
    .eq("provider_order_id", payment.order_id)
    .maybeSingle();

  if (orderError) {
    console.error("Could not load webhook order", {
      code: orderError.code ?? "unknown",
    });
    return NextResponse.json({ error: "Could not process webhook" }, { status: 500 });
  }

  if (!order) {
    return NextResponse.json({ received: true });
  }

  if (
    payment.amount !== order.total_paise ||
    payment.currency !== order.currency
  ) {
    return NextResponse.json({ error: "Webhook amount mismatch" }, { status: 400 });
  }

  const recorded = await recordCapturedPayment(admin, {
    orderId: order.id,
    userId: order.user_id,
    paymentId: payment.id,
    amount: payment.amount,
    currency: payment.currency,
  });
  if (!recorded) {
    return NextResponse.json({ error: "Could not finish payment processing" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
