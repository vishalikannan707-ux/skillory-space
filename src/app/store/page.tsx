import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StoreProductCard } from "@/components/store/store-product-card";
import {
  getStoreCategories,
  getStoreProducts,
  type StoreFilters,
} from "@/lib/store/repository";

type StorePageProps = {
  searchParams: Promise<StoreFilters>;
};

export const instant = false;

export default async function StorePage({ searchParams }: StorePageProps) {
  const filters = await searchParams;
  const [categories, products] = await Promise.all([
    getStoreCategories(),
    getStoreProducts(filters),
  ]);

  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-12 text-[#F4F7FC] sm:px-8 sm:py-16 lg:px-12 lg:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[38rem] rounded-full bg-[#397BFF]/14 blur-[130px]" />
        <div className="absolute -right-56 top-1/3 size-[42rem] rounded-full bg-[#397BFF]/[0.08] blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:linear-gradient(rgba(255,255,255,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:84px_84px]" />
      </div>
      <div className="relative mx-auto max-w-7xl">
      <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-[#B8F36B]">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-[#B8F36B] shadow-[0_0_12px_rgba(184,243,107,0.8)]" />
        Digital store
      </p>
      <h1 className="editorial-heading mt-5 max-w-4xl text-[clamp(2.5rem,6vw,5rem)] font-semibold leading-[1.02] tracking-[-0.06em] text-[#F4F7FC]">
        Practical learning <span className="editorial-script text-[#B8F36B]">resources.</span>
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-7 text-[#B8C4D9] sm:text-lg sm:leading-8">
        Explore the resources currently available in the Skillory Space store.
      </p>

      <form className="mt-9 grid gap-3 rounded-[1.5rem] border border-white/12 bg-white/[0.045] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_50px_rgba(3,10,28,0.18)] backdrop-blur-2xl sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(15rem,1.5fr)_repeat(3,minmax(9rem,0.8fr))_auto]" method="get">
        <label>
          <span className="sr-only">Search products</span>
          <input
            name="search"
            defaultValue={filters.search ?? ""}
            placeholder="Search products"
            className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/75 px-4 text-sm text-[#F4F7FC] placeholder:text-white/40 focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15"
          />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select name="category" defaultValue={filters.category ?? ""} className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/75 px-3 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15 [color-scheme:dark]">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>{category.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Level</span>
          <select name="level" defaultValue={filters.level ?? ""} className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/75 px-3 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15 [color-scheme:dark]">
            <option value="">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Sort</span>
          <select name="sort" defaultValue={filters.sort ?? "featured"} className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/75 px-3 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15 [color-scheme:dark]">
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low</option>
            <option value="price-high">Price: high</option>
          </select>
        </label>
        <Button type="submit" className="h-12">Apply</Button>
      </form>

      {products.length === 0 ? (
        <Card className="mt-9 border-dashed border-white/20 p-8 text-center sm:p-12">
          <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">Explore the store</p>
          <h2 className="mt-3 text-xl font-bold text-[#F4F7FC]">No published products found</h2>
          <p className="mt-3 text-sm leading-6 text-[#B8C4D9]">
            Products appear here after they are published in the Skillory Space database.
          </p>
        </Card>
      ) : (
        <div className="mt-9 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => (
            <StoreProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
      </div>
    </main>
  );
}
