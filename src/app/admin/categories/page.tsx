import { requireAdmin } from "@/lib/admin/require-admin";
import { createCategory, updateCategory } from "@/lib/admin/actions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { connection } from "next/server";

export const instant = false;

export default async function AdminCategoriesPage() {
  await connection();
  const supabase = await requireAdmin();
  const { data: categories } = await supabase
    .from("categories")
    .select("id,name,slug,description,sort_order,is_active")
    .order("sort_order", { ascending: true });

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#B8F36B]">Store setup</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Categories</h1>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-[#B8F36B]">Create category</h2>
        <form action={createCategory} className="mt-5 grid gap-4 md:grid-cols-[1fr_1fr_140px_auto] md:items-end">
          <label>
            <span className="mb-2 block text-sm font-bold">Name</span>
            <Input name="name" required />
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Description</span>
            <Input name="description" />
          </label>
          <label>
            <span className="mb-2 block text-sm font-bold">Sort order</span>
            <Input name="sortOrder" type="number" defaultValue="0" />
          </label>
          <button type="submit" className="h-12 rounded-xl border border-[#397BFF] bg-[#397BFF] px-5 text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.22)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
            Create
          </button>
        </form>
      </Card>

      <div className="mt-8 grid gap-5">
        {(categories ?? []).map((category) => (
          <Card key={category.id} className="p-6">
            <form action={updateCategory} className="grid gap-4 md:grid-cols-[1fr_1.5fr_120px_100px_auto] md:items-end">
              <input type="hidden" name="id" value={category.id} />
              <label>
                <span className="mb-2 block text-sm font-bold">Name</span>
                <Input name="name" defaultValue={category.name} required />
              </label>
              <label>
                <span className="mb-2 block text-sm font-bold">Description</span>
                <Input name="description" defaultValue={category.description ?? ""} />
              </label>
              <label>
                <span className="mb-2 block text-sm font-bold">Order</span>
                <Input name="sortOrder" type="number" defaultValue={category.sort_order} />
              </label>
              <label className="flex h-12 items-center gap-2 text-sm font-bold">
                <input type="checkbox" name="isActive" defaultChecked={category.is_active} />
                Active
              </label>
              <button type="submit" className="h-12 rounded-xl border border-white/20 bg-white/[0.04] px-5 text-sm font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/55 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
                Save
              </button>
            </form>
          </Card>
        ))}
      </div>
    </section>
  );
}
