import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStoreProduct } from "@/lib/store/repository";
import { Card } from "@/components/ui/card";
import { RazorpayCheckout } from "@/components/store/razorpay-checkout";

export const instant = false;

type CheckoutPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  await connection();
  const { slug } = await params;
  const product = await getStoreProduct(slug);
  if (!product) redirect("/store");
  if (product.is_free) redirect(`/store/${slug}`);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const configured =
    Boolean(process.env.RAZORPAY_KEY_ID) &&
    Boolean(process.env.RAZORPAY_KEY_SECRET) &&
    Boolean(process.env.RAZORPAY_WEBHOOK_SECRET);

  const finalPrice = Math.round(
    product.price_inr * (100 - product.discount_percent) / 100,
  );

  return (
    <main className="mx-auto grid min-h-[70vh] max-w-4xl place-items-center px-5 py-16 sm:px-8">
      <Card className="w-full p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-burgundy">Secure checkout</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">{product.title}</h1>
        <div className="mt-8 flex items-center justify-between border-y border-burgundy/10 py-5">
          <span className="text-sm text-muted">Total</span>
          <span className="text-2xl font-bold text-burgundy">₹{finalPrice}</span>
        </div>
        {configured ? (
          <div className="mt-6">
            <RazorpayCheckout productId={product.id} productTitle={product.title} />
          </div>
        ) : (
          <p className="mt-6 rounded-xl border border-burgundy/10 bg-cream p-4 text-sm text-burgundy">
            Razorpay is not configured yet. No payment can be started.
          </p>
        )}
      </Card>
    </main>
  );
}
