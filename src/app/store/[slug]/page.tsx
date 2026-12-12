import { notFound } from "next/navigation";
import { getStoreProduct } from "@/lib/store/repository";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { claimFreeProduct } from "@/lib/store/actions";
import { ProductCover } from "@/components/store/product-cover";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ claim?: string }>;
};

export const instant = false;

export default async function ProductPage({
  params,
  searchParams,
}: ProductPageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const product = await getStoreProduct(slug);
  if (!product) notFound();

  const finalPrice = product.is_free
    ? 0
    : Math.round(product.price_inr * (100 - product.discount_percent) / 100);

  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-12 text-[#F4F7FC] sm:px-8 sm:py-16 lg:px-12 lg:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[38rem] rounded-full bg-[#397BFF]/14 blur-[130px]" />
        <div className="absolute -right-56 top-1/3 size-[42rem] rounded-full bg-[#397BFF]/[0.08] blur-[140px]" />
      </div>
      <div className="relative mx-auto max-w-7xl">
      <div className="grid items-start gap-8 xl:grid-cols-[1.05fr_0.95fr] xl:gap-12">
        <ProductCover imageUrl={product.cover_image_url} title={product.title} className="aspect-[4/3]" />
        <div className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-[#B8F36B]">
            {product.categories?.name ?? "Digital resource"} · {product.difficulty_level}
          </p>
          <h1 className="editorial-heading mt-5 text-[clamp(2.5rem,5.5vw,4.75rem)] font-semibold leading-[1.02] tracking-[-0.06em] text-[#F4F7FC]">{product.title}</h1>
          {product.description && (
            <p className="mt-5 max-w-2xl text-base leading-7 text-[#B8C4D9] sm:text-lg sm:leading-8">{product.description}</p>
          )}
          <Card className="mt-7 border-white/10 p-6 sm:p-7">
            <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">Price</p>
            <p className={`mt-2 text-3xl font-bold ${product.is_free ? "text-[#B8F36B]" : "text-[#F4F7FC]"}`}>
              {product.is_free ? "Free" : `₹${finalPrice}`}
            </p>
            {product.discount_percent > 0 && (
              <p className="mt-2 text-xs font-semibold text-[#B8C4D9]">{product.discount_percent}% discount</p>
            )}
            {query.claim === "failed" && (
              <p role="alert" className="mt-4 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
                We couldn’t add this resource to your library. Please try again.
              </p>
            )}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {product.is_free ? (
                <form action={claimFreeProduct}>
                  <input type="hidden" name="slug" value={product.slug} />
                  <Button type="submit" className="w-full rounded-xl">Get for free</Button>
                </form>
              ) : (
                <Button asChild className="w-full rounded-xl">
                  <Link href={`/store/${product.slug}/checkout`}>Buy now</Link>
                </Button>
              )}
              <Button variant="secondary" asChild className="w-full rounded-xl">
                <Link href="/store">Browse store</Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:mt-14">
        <Card className="p-6 sm:p-7">
          <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">Learning outcomes</p>
          <h2 className="mt-2 text-xl font-bold text-[#F4F7FC]">What you will learn</h2>
          {product.learning_outcomes.length > 0 ? (
            <ul className="mt-5 space-y-3 text-sm leading-7 text-[#B8C4D9] marker:text-[#B8F36B]">
              {product.learning_outcomes.map((outcome) => <li key={outcome}>• {outcome}</li>)}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#B8C4D9]">Learning outcomes have not been published.</p>
          )}
        </Card>
        <Card className="p-6 sm:p-7">
          <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">Inside the resource</p>
          <h2 className="mt-2 text-xl font-bold text-[#F4F7FC]">What is included</h2>
          {product.contents_included.length > 0 ? (
            <ul className="mt-5 space-y-3 text-sm leading-7 text-[#B8C4D9] marker:text-[#B8F36B]">
              {product.contents_included.map((item) => <li key={item}>• {item}</li>)}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-[#B8C4D9]">Included resources have not been published.</p>
          )}
        </Card>
      </div>
      </div>
    </main>
  );
}
