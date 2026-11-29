"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSafeNextPath } from "@/lib/auth/app-url";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function claimFreeProduct(formData: FormData) {
  const slug = String(formData.get("slug") ?? "").trim();
  if (!slug) redirect("/store");

  if (!hasSupabaseConfig()) {
    redirect("/login?error=supabase_not_configured");
  }

  const productPath = getSafeNextPath(`/store/${encodeURIComponent(slug)}`);
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    console.error("Could not verify free-product claimant", {
      code: userError.code ?? "unknown",
    });
  }
  if (!user || !user.email_confirmed_at) {
    redirect(`/login?next=${encodeURIComponent(productPath)}`);
  }

  const { error } = await supabase.rpc("claim_free_product", {
    p_product_slug: slug,
  });
  if (error) {
    console.error("Could not claim free product", {
      code: error.code ?? "unknown",
    });
    redirect(`${productPath}?claim=failed`);
  }

  revalidatePath("/dashboard/library");
  revalidatePath(productPath);
  redirect("/dashboard/library?message=free_resource_added");
}
