import type { createClient } from "@/lib/supabase/server";

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>;

export function getUserRole(supabase: SupabaseServerClient, userId: string) {
  return supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .maybeSingle();
}
