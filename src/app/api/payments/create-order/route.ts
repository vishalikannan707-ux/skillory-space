import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createRazorpayClient, hasRazorpayConfig } from "@/lib/payments/razorpay";

export async function POST(request: Request) {
  if (!hasRazorpayConfig()) {
    return NextResponse.json(
      { error: "Razorpay is not configured" },
      { status: 503 },
    );
  }

  let body: { productId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!body.productId) {
    return NextResponse.json({ error: "Product is required" }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id,title,price_inr,discount_percent,is_free,status")
    .eq("id", body.productId)
    .eq("status", "published")
    .maybeSingle();

  if (productError || !product) {
    return NextResponse.json({ error: "Product not available" }, { status: 404 });
  }

  if (product.is_free) {
    return NextResponse.json({ error: "Free product does not require checkout" }, { status: 400 });
  }

  const unitPricePaise =
    Math.round(product.price_inr * (100 - product.discount_percent) / 100) * 100;

  if (unitPricePaise <= 0) {
    return NextResponse.json({ error: "Invalid product price" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert({
      user_id: user.id,
      provider: "razorpay",
      status: "pending",
      subtotal_paise: product.price_inr * 100,
      discount_paise: (product.price_inr * product.discount_percent / 100) * 100,
      total_paise: unitPricePaise,
      currency: "INR",
    })
    .select("id")
    .single();

  if (orderError || !order) {
    return NextResponse.json({ error: "Could not create order" }, { status: 500 });
  }

  const { error: itemError } = await admin.from("order_items").insert({
    order_id: order.id,
    product_id: product.id,
    product_title: product.title,
    unit_price_paise: unitPricePaise,
    quantity: 1,
  });

  if (itemError) {
    await admin.from("orders").update({ status: "cancelled" }).eq("id", order.id);
    return NextResponse.json({ error: "Could not create order item" }, { status: 500 });
  }

  try {
    const razorpay = createRazorpayClient();
    const providerOrder = await razorpay.orders.create({
      amount: unitPricePaise,
      currency: "INR",
      receipt: order.id,
      notes: { product_id: product.id, internal_order_id: order.id },
    });

    await admin
      .from("orders")
      .update({ provider_order_id: providerOrder.id })
      .eq("id", order.id);

    return NextResponse.json({
      internalOrderId: order.id,
      providerOrderId: providerOrder.id,
      amount: providerOrder.amount,
      currency: providerOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch {
    await admin
      .from("orders")
      .update({ status: "cancelled" })
      .eq("id", order.id);
    return NextResponse.json(
      { error: "Payment provider order could not be created" },
      { status: 502 },
    );
  }
}
