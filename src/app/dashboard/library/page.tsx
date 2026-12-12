import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { DownloadResourceButton } from "@/components/store/download-resource-button";
import { CustomerDashboardNavigation } from "@/components/dashboard/customer-dashboard-navigation";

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
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-10 text-[#F4F7FC] sm:px-8 sm:py-14 lg:px-12 lg:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[34rem] rounded-full bg-[#397BFF]/12 blur-[120px]" />
        <div className="absolute -right-48 top-1/3 size-[36rem] rounded-full bg-[#397BFF]/[0.08] blur-[130px]" />
      </div>
      <div className="mx-auto max-w-7xl">
      <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-[#B8F36B]">My library</p>
      <h1 className="editorial-heading mt-4 text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Purchased <span className="editorial-script text-[#B8F36B]">resources.</span></h1>
      <CustomerDashboardNavigation active="library" />
      {entitlementsError && (
        <p role="alert" className="mt-6 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
          Your library could not be loaded. Please try again later.
        </p>
      )}
      {(products ?? []).length === 0 ? (
        <Card className="mt-8 border-dashed border-white/20 p-8 text-center sm:p-12">
          <p className="text-lg font-bold text-[#F4F7FC]">No resources in your library yet</p>
          <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">Claim free resources or browse the store to get started.</p>
          <Link href="/resources" className="mt-6 inline-flex min-h-11 items-center rounded-xl border border-[#397BFF] bg-[#397BFF] px-5 text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.22)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
            Browse free resources
          </Link>
        </Card>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {(products ?? []).map((product) => (
            <Card key={product.id} className="flex h-full flex-col p-5 sm:p-6">
              <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">In your library</p>
              <h2 className="mt-3 text-xl font-bold leading-snug text-[#F4F7FC]">{product.title}</h2>
              {product.short_description && (
                <p className="mt-3 text-sm leading-7 text-[#B8C4D9]">{product.short_description}</p>
              )}
              {filesError && (
                <p role="alert" className="mt-4 text-sm text-[#B8F36B]">
                  Download links are temporarily unavailable.
                </p>
              )}
              {(files ?? [])
                .filter((file) => file.product_id === product.id)
                .map((file) => (
                  <div key={file.id} className="mt-auto pt-5">
                    <DownloadResourceButton fileId={file.id} fileName={file.name} />
                  </div>
                ))}
              <Link
                href={`/store/${product.slug}`}
                className="mt-4 inline-flex h-11 items-center justify-center rounded-xl border border-white/20 bg-white/[0.04] px-5 text-sm font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/55 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
              >
                View resource
              </Link>
            </Card>
          ))}
        </div>
      )}
      </div>
    </main>
  );
}
