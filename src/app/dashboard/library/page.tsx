import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { DownloadResourceButton } from "@/components/store/download-resource-button";

export const instant = false;

export default async function LibraryPage() {
  await connection();
  if (!hasSupabaseConfig()) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: entitlements, error: entitlementsError } = await supabase
    .from("entitlements")
    .select("id,product_id,granted_at")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .order("granted_at", { ascending: false });

  if (entitlementsError) {
    console.error("Could not load customer entitlements", {
      code: entitlementsError.code ?? "unknown",
    });
  }

  const productIds = (entitlements ?? []).map((item) => item.product_id);
  const { data: products, error: productsError } = productIds.length
    ? await supabase
        .from("products")
        .select("id,title,slug,cover_image_url,short_description")
        .in("id", productIds)
    : { data: [], error: null };
  const { data: files, error: filesError } = productIds.length
    ? await supabase
        .from("product_files")
        .select("id,product_id,name")
        .in("product_id", productIds)
    : { data: [], error: null };

  if (productsError || filesError) {
    console.error("Could not load customer library files", {
      code: productsError?.code ?? filesError?.code ?? "unknown",
    });
  }

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">My library</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Purchased resources</h1>
      {entitlementsError && (
        <p role="alert" className="mt-6 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          Your library could not be loaded. Please try again later.
        </p>
      )}
      {(products ?? []).length === 0 ? (
        <Card className="mt-10 border-dashed p-10 text-center">
          <p className="text-lg font-bold text-ink">No resources in your library yet</p>
          <p className="mt-2 text-sm text-muted">Claim free resources or browse the store to get started.</p>
          <Link href="/resources" className="mt-5 inline-flex font-bold text-burgundy">
            Browse free resources
          </Link>
        </Card>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(products ?? []).map((product) => (
            <Card key={product.id} className="p-6">
              <h2 className="text-xl font-bold text-ink">{product.title}</h2>
              {product.short_description && (
                <p className="mt-3 text-sm leading-7 text-muted">{product.short_description}</p>
              )}
              {filesError && (
                <p role="alert" className="mt-4 text-sm text-burgundy">
                  Download links are temporarily unavailable.
                </p>
              )}
              {(files ?? [])
                .filter((file) => file.product_id === product.id)
                .map((file) => (
                  <div key={file.id} className="mt-4">
                    <DownloadResourceButton fileId={file.id} fileName={file.name} />
                  </div>
                ))}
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
