import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getStoreProduct } from "@/lib/store/repository";
import { Card } from "@/components/ui/card";
import { RazorpayCheckout } from "@/components/store/razorpay-checkout";
import { ProductCover } from "@/components/store/product-cover";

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
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-12 text-[#F4F7FC] sm:px-8 sm:py-16 lg:px-12 lg:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[38rem] rounded-full bg-[#397BFF]/14 blur-[130px]" />
        <div className="absolute -right-56 top-1/3 size-[42rem] rounded-full bg-[#397BFF]/[0.08] blur-[140px]" />
      </div>
      <div className="relative mx-auto grid min-h-[55vh] w-full max-w-4xl place-items-center">
      <Card className="w-full border-white/10 p-6 sm:p-9">
        <ProductCover imageUrl={product.cover_image_url} title={product.title} className="mb-7 aspect-[16/8] sm:aspect-[16/7]" />
        <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">Secure checkout</p>
        <h1 className="editorial-heading mt-4 text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">{product.title}</h1>
        <div className="mt-7 flex items-center justify-between gap-4 border-y border-white/10 py-5">
          <span className="text-sm font-semibold text-[#B8C4D9]">Total</span>
          <span className="text-2xl font-bold text-[#B8F36B]">₹{finalPrice}</span>
        </div>
        {configured ? (
          <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
            <RazorpayCheckout productId={product.id} productTitle={product.title} />
          </div>
        ) : (
          <p role="status" className="mt-6 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
            Razorpay is not configured yet. No payment can be started.
          </p>
        )}
      </Card>
      </div>
    </main>
  );
}
