import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { getUserRole } from "@/lib/auth/user-role";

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

  const { data: role, error } = await getUserRole(supabase, user.id);

  if (error) {
    console.error("Supabase admin role lookup failed", {
      code: error.code ?? "unknown",
    });
    redirect("/login?error=role_lookup_failed");
  }

  if (role?.role !== "admin") redirect("/dashboard");
  return supabase;
}
