import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { StoreProduct } from "@/types/store";
import Link from "next/link";

type StoreProductCardProps = {
  product: StoreProduct;
};

export function StoreProductCard({ product }: StoreProductCardProps) {
  const href = `/store/${product.slug}`;
  const price = (
    product.price_inr *
    (100 - product.discount_percent) /
    100
  ).toFixed(0);

  return (
    <Card className="group flex h-full flex-col overflow-hidden border-white/10 transition duration-300 hover:-translate-y-1 hover:border-[#397BFF]/40 hover:shadow-[0_28px_70px_rgba(3,10,28,0.38)]">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-gradient-to-br from-[#18345F] via-[#14284B] to-[#101B35] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#B8F36B]">
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
          <div className="absolute -right-10 -top-14 size-52 rounded-full border border-[#397BFF]/25 bg-[#397BFF]/[0.12] shadow-[0_0_70px_rgba(57,123,255,0.24)]" />
          <div className="absolute -bottom-24 -left-10 size-56 rounded-full border border-white/10" />
        </div>
        {product.cover_image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.cover_image_url}
            alt={`${product.title} cover`}
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        )}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#101B35]/90 via-[#101B35]/20 to-transparent" />
        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-3 sm:inset-x-5 sm:top-5">
          <span className={`inline-flex min-h-8 items-center rounded-full border px-3 text-[0.65rem] font-bold uppercase tracking-[0.12em] backdrop-blur-xl ${product.is_free ? "border-[#B8F36B]/50 bg-[#B8F36B] text-[#101B35]" : "border-white/20 bg-[#101B35]/65 text-[#F4F7FC]"}`}>
            {product.is_free ? "Free resource" : "Paid resource"}
          </span>
          {product.is_featured && (
            <span className="inline-flex min-h-8 items-center rounded-full border border-[#397BFF]/50 bg-[#101B35]/70 px-3 text-[0.65rem] font-semibold text-[#F4F7FC] backdrop-blur-xl">
              Featured
            </span>
          )}
        </div>
        <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3">
          <span className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-white/75">
            SKILLORY SPACE
          </span>
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-full border border-white/20 bg-[#101B35]/55 text-[#B8F36B] backdrop-blur-xl transition group-hover:border-[#B8F36B]/50 group-hover:bg-[#B8F36B] group-hover:text-[#101B35]">
            ↗
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="font-mono text-[0.63rem] font-semibold uppercase tracking-[0.14em] text-[#B8F36B]">
          {product.categories?.name ?? "Uncategorized"} <span className="px-1 text-white/35">·</span> {product.difficulty_level}
        </p>
        <h2 className="mt-3 text-xl font-bold leading-snug text-[#F4F7FC]">
          <Link href={href} className="rounded-sm transition hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F36B]">
            {product.title}
          </Link>
        </h2>
        {product.short_description && (
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-[#B8C4D9]">
            {product.short_description}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-end justify-between gap-4 pt-6">
          <div>
            <p className="text-[0.62rem] font-semibold uppercase tracking-[0.15em] text-white/45">
              {product.is_free ? "Your next resource" : "One-time purchase"}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <p className={`text-2xl font-bold ${product.is_free ? "text-[#B8F36B]" : "text-[#F4F7FC]"}`}>
                {product.is_free ? "Free" : `₹${price}`}
              </p>
              {!product.is_free && product.discount_percent > 0 && (
                <>
                  <del className="text-sm text-white/45">₹{product.price_inr}</del>
                  <span className="text-xs font-semibold text-[#B8F36B]">{product.discount_percent}% off</span>
                </>
              )}
            </div>
          </div>
          <Button asChild className="min-w-32 rounded-xl px-4">
            <Link href={href}>View details</Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
