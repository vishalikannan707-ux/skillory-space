import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import Link from "next/link";

export const instant = false;

export default async function LibraryPage() {
  await connection();
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: entitlements } = await supabase
    .from("entitlements")
    .select("id,product_id,granted_at")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("granted_at", { ascending: false });

  const productIds = (entitlements ?? []).map((item) => item.product_id);
  const { data: products } = productIds.length
    ? await supabase
        .from("products")
        .select("id,title,slug,cover_image_url,short_description")
        .in("id", productIds)
    : { data: [] };

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">My library</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Purchased resources</h1>
      {(products ?? []).length === 0 ? (
        <Card className="mt-10 border-dashed p-10 text-center">
          <p className="text-lg font-bold text-ink">No purchased resources yet</p>
          <p className="mt-2 text-sm text-muted">Confirmed purchases will appear here.</p>
        </Card>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(products ?? []).map((product) => (
            <Card key={product.id} className="p-6">
              <h2 className="text-xl font-bold text-ink">{product.title}</h2>
              {product.short_description && (
                <p className="mt-3 text-sm leading-7 text-muted">{product.short_description}</p>
              )}
              <Link
                href={`/store/${product.slug}`}
                className="mt-6 inline-flex h-11 items-center rounded-full border border-burgundy px-5 text-sm font-bold text-burgundy"
              >
                View resource
              </Link>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
