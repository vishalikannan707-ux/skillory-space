"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function logout() {
  if (!hasSupabaseConfig()) redirect("/login?error=supabase_not_configured");

  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error("Supabase sign-out failed", {
      code: error.code ?? "unknown",
      status: error.status ?? null,
    });
    redirect("/dashboard?error=logout_failed");
  }

  revalidatePath("/", "layout");
  redirect("/");
}
