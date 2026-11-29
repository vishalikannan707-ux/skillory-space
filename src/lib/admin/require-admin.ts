import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function requireAdmin() {
  if (!hasSupabaseConfig()) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  if (!user.email_confirmed_at) redirect("/dashboard");

  const { data: role, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    console.error("Supabase admin role lookup failed", {
      code: error.code ?? "unknown",
    });
    redirect("/dashboard");
  }

  if (role?.role !== "admin") redirect("/dashboard");
  return supabase;
}
