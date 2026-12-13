import { requireAdmin } from "@/lib/admin/require-admin";
import {
  createProduct,
  updateProductStatus,
  uploadProductFile,
} from "@/lib/admin/actions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { connection } from "next/server";

export const instant = false;

export default async function AdminProductsPage() {
  await connection();
  const supabase = await requireAdmin();
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase
      .from("categories")
      .select("id,name")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select("id,title,slug,status,is_free,is_featured,price_inr,discount_percent,difficulty_level")
      .order("updated_at", { ascending: false }),
  ]);

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#B8F36B]">Store management</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Products</h1>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-[#B8F36B]">Create product</h2>
        <form action={createProduct} className="mt-5 grid gap-4 md:grid-cols-2">
          <label>
            <span className="mb-2 block text-sm font-bold">Title</span>
            <Input name="title" required />
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Category</span>
            <select name="categoryId" className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-4 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15">
              <option value="">Uncategorized</option>
              {(categories ?? []).map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>
          <label className="md:col-span-2">
            <span className="mb-2 block text-sm font-bold">Short description</span>
            <Input name="shortDescription" />
          </label>
          <label className="md:col-span-2">
            <span className="mb-2 block text-sm font-bold">Description</span>
            <textarea
              name="description"
              className="min-h-28 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-4 py-3 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15"
            />
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Difficulty</span>
            <select name="difficulty" className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-4 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Status</span>
            <select name="status" className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-4 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Price in INR</span>
            <Input name="priceInr" type="number" min="0" defaultValue="0" />
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Discount percent</span>
            <Input name="discountPercent" type="number" min="0" max="100" defaultValue="0" />
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" name="isFree" />
            Free product
          </label>
          <label className="flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" name="isFeatured" />
            Featured
          </label>
          <button type="submit" className="h-12 rounded-xl border border-[#397BFF] bg-[#397BFF] px-5 text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.22)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] md:justify-self-start">
            Create product
          </button>
        </form>
      </Card>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-[#B8F36B]">Upload private resource</h2>
        <p className="mt-2 text-sm text-[#B8C4D9]">
          PDF, ZIP, JPG, PNG, and WebP files up to 25 MB.
        </p>
        <form action={uploadProductFile} className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label>
            <span className="mb-2 block text-sm font-bold">Product</span>
            <select name="productId" required className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-4 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15">
              <option value="">Select a product</option>
              {(products ?? []).map((product) => (
                <option key={product.id} value={product.id}>{product.title}</option>
              ))}
            </select>
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">File</span>
            <input
              name="file"
              type="file"
              accept=".pdf,.zip,.jpg,.jpeg,.png,.webp"
              required
              className="h-12 w-full rounded-xl border border-white/15 bg-[#0B1429]/90 px-3 py-2 text-sm text-[#F4F7FC] focus:border-[#397BFF] focus:outline-none focus:ring-4 focus:ring-[#397BFF]/15"
            />
          </label>
          <button type="submit" className="h-12 rounded-xl border border-white/20 bg-white/[0.04] px-5 text-sm font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/55 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
            Upload
          </button>
        </form>
      </Card>

      <div className="mt-8 grid gap-5">
        {(products ?? []).map((product) => (
          <Card key={product.id} className="p-6">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl font-bold text-[#F4F7FC]">{product.title}</h2>
                <p className="mt-2 font-mono text-xs text-[#B8C4D9]">
                  {product.status} · {product.difficulty_level} · {product.is_free ? "Free" : `₹${product.price_inr}`}
                </p>
              </div>
              <form action={updateProductStatus} className="flex flex-wrap gap-2">
                <input type="hidden" name="id" value={product.id} />
                {["draft", "published", "archived"].map((status) => (
                  <button
                    key={status}
                    type="submit"
                    name="status"
                    value={status}
                    className={`h-10 rounded-full border px-4 text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F36B] ${
                      product.status === status
                        ? "border-[#B8F36B] bg-[#397BFF] text-[#F4F7FC]"
                        : "border-white/20 text-white/75"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </form>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}
