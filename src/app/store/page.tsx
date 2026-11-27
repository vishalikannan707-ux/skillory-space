import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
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
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Digital store</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood sm:text-6xl">Practical learning resources</h1>

      <form className="mt-10 grid gap-3 rounded-2xl border border-burgundy/10 bg-ivory p-4 sm:grid-cols-[1fr_0.6fr_0.6fr_0.6fr_auto]" method="get">
        <label>
          <span className="sr-only">Search products</span>
          <input
            name="search"
            defaultValue={filters.search ?? ""}
            placeholder="Search products"
            className="h-12 w-full rounded-xl border border-burgundy/20 bg-cream px-4 text-sm"
          />
        </label>
        <label>
          <span className="sr-only">Category</span>
          <select name="category" defaultValue={filters.category ?? ""} className="h-12 w-full rounded-xl border border-burgundy/20 bg-cream px-3 text-sm">
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>{category.name}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Level</span>
          <select name="level" defaultValue={filters.level ?? ""} className="h-12 w-full rounded-xl border border-burgundy/20 bg-cream px-3 text-sm">
            <option value="">All levels</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Sort</span>
          <select name="sort" defaultValue={filters.sort ?? "featured"} className="h-12 w-full rounded-xl border border-burgundy/20 bg-cream px-3 text-sm">
            <option value="featured">Featured</option>
            <option value="newest">Newest</option>
            <option value="price-low">Price: low</option>
            <option value="price-high">Price: high</option>
          </select>
        </label>
        <Button type="submit" className="h-12">Apply</Button>
      </form>

      {products.length === 0 ? (
        <Card className="mt-10 border-dashed p-10 text-center">
          <h2 className="text-xl font-bold text-ink">No published products found</h2>
          <p className="mt-3 text-sm text-muted">
            Products appear here after they are published in the Skillory Space database.
          </p>
        </Card>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Card key={product.id} className="overflow-hidden">
              <div className="aspect-[4/3] bg-rose-beige/35" />
              <div className="p-6">
                <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-burgundy">
                  {product.categories?.name ?? "Uncategorized"} · {product.difficulty_level}
                </p>
                <h2 className="mt-3 text-xl font-bold text-ink">{product.title}</h2>
                {product.short_description && (
                  <p className="mt-3 text-sm leading-7 text-muted">{product.short_description}</p>
                )}
                <div className="mt-6 flex items-end justify-between gap-4">
                  <p className="font-bold text-burgundy">
                    {product.is_free ? "Free" : `₹${(product.price_inr * (100 - product.discount_percent) / 100).toFixed(0)}`}
                  </p>
                  <Button asChild>
                    <Link href={`/store/${product.slug}`}>View details</Link>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
