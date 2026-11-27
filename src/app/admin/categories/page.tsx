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
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Store setup</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Categories</h1>

      <Card className="mt-8 p-7">
        <h2 className="text-xl font-bold text-burgundy">Create category</h2>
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
          <button type="submit" className="h-12 rounded-full bg-burgundy px-5 text-sm font-bold text-ivory">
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
              <button type="submit" className="h-12 rounded-full border border-burgundy px-5 text-sm font-bold text-burgundy">
                Save
              </button>
            </form>
          </Card>
        ))}
      </div>
    </section>
  );
}
