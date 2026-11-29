import { notFound } from "next/navigation";
import { getStoreProduct } from "@/lib/store/repository";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { claimFreeProduct } from "@/lib/store/actions";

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
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <div className="grid gap-10 lg:grid-cols-[1fr_0.72fr]">
        <div className="aspect-[4/3] rounded-3xl bg-rose-beige/35" />
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-burgundy">
            {product.categories?.name ?? "Digital resource"} · {product.difficulty_level}
          </p>
          <h1 className="editorial-heading mt-3 text-5xl text-oxblood sm:text-6xl">{product.title}</h1>
          {product.description && (
            <p className="mt-6 leading-8 text-muted">{product.description}</p>
          )}
          <Card className="mt-8 p-6">
            <p className="text-sm text-muted">Price</p>
            <p className="mt-1 text-3xl font-bold text-burgundy">
              {product.is_free ? "Free" : `₹${finalPrice}`}
            </p>
            {product.discount_percent > 0 && (
              <p className="mt-2 text-xs text-muted">{product.discount_percent}% discount</p>
            )}
            {query.claim === "failed" && (
              <p role="alert" className="mt-4 text-sm text-burgundy">
                We couldn’t add this resource to your library. Please try again.
              </p>
            )}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {product.is_free ? (
                <form action={claimFreeProduct}>
                  <input type="hidden" name="slug" value={product.slug} />
                  <Button type="submit" className="w-full">Get for free</Button>
                </form>
              ) : (
                <Button asChild>
                  <Link href={`/store/${product.slug}/checkout`}>Buy now</Link>
                </Button>
              )}
              <Button variant="secondary" asChild>
                <Link href="/store">Browse store</Link>
              </Button>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-2">
        <Card className="p-7">
          <h2 className="text-xl font-bold text-burgundy">What you will learn</h2>
          {product.learning_outcomes.length > 0 ? (
            <ul className="mt-5 space-y-3 text-sm leading-7 text-muted">
              {product.learning_outcomes.map((outcome) => <li key={outcome}>• {outcome}</li>)}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">Learning outcomes have not been published.</p>
          )}
        </Card>
        <Card className="p-7">
          <h2 className="text-xl font-bold text-burgundy">What is included</h2>
          {product.contents_included.length > 0 ? (
            <ul className="mt-5 space-y-3 text-sm leading-7 text-muted">
              {product.contents_included.map((item) => <li key={item}>• {item}</li>)}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">Included resources have not been published.</p>
          )}
        </Card>
      </div>
    </main>
  );
}
