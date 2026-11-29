import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin";
import { createRazorpayClient, hasRazorpayConfig } from "@/lib/payments/razorpay";
import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function POST(request: Request) {
  if (
    !hasRazorpayConfig() ||
    !hasSupabaseConfig() ||
    !hasSupabaseAdminConfig()
  ) {
    return NextResponse.json(
      { error: "Checkout is not configured" },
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
  if (!user.email_confirmed_at) {
    return NextResponse.json({ error: "Email confirmation required" }, { status: 403 });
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

  const { data: existingEntitlement, error: entitlementError } = await supabase
    .from("entitlements")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", product.id)
    .is("revoked_at", null)
    .maybeSingle();
  if (entitlementError) {
    return NextResponse.json({ error: "Could not check product access" }, { status: 500 });
  }
  if (existingEntitlement) {
    return NextResponse.json({ error: "You already have access to this product" }, { status: 409 });
  }

  const subtotalPaise = product.price_inr * 100;
  const discountPaise = Math.round(
    subtotalPaise * product.discount_percent / 100,
  );
  const unitPricePaise = subtotalPaise - discountPaise;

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
      subtotal_paise: subtotalPaise,
      discount_paise: discountPaise,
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
    const { error: cancelError } = await admin
      .from("orders")
      .update({ status: "cancelled" })
      .eq("id", order.id);
    if (cancelError) {
      console.error("Could not cancel incomplete checkout order", {
        code: cancelError.code ?? "unknown",
      });
    }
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

    const { error: orderUpdateError } = await admin
      .from("orders")
      .update({ provider_order_id: providerOrder.id })
      .eq("id", order.id);
    if (orderUpdateError) {
      console.error("Could not save provider order reference", {
        code: orderUpdateError.code ?? "unknown",
      });
      const { error: cancelError } = await admin
        .from("orders")
        .update({ status: "cancelled" })
        .eq("id", order.id);
      if (cancelError) {
        console.error("Could not cancel unlinked provider order", {
          code: cancelError.code ?? "unknown",
        });
      }
      return NextResponse.json({ error: "Could not prepare checkout" }, { status: 500 });
    }

    return NextResponse.json({
      internalOrderId: order.id,
      providerOrderId: providerOrder.id,
      amount: providerOrder.amount,
      currency: providerOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch {
    const { error: cancelError } = await admin
      .from("orders")
      .update({ status: "cancelled" })
      .eq("id", order.id);
    if (cancelError) {
      console.error("Could not cancel failed checkout order", {
        code: cancelError.code ?? "unknown",
      });
    }
    return NextResponse.json(
      { error: "Payment provider order could not be created" },
      { status: 502 },
    );
  }
}
