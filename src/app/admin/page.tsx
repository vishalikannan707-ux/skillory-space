import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { connection } from "next/server";

export const instant = false;

export default async function AdminPage() {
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

  const { data: roleData } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .single();

  if (roleData?.role !== "admin") redirect("/dashboard");

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Administration</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Admin overview</h1>
      <p className="mt-6 text-muted">Manage published products, categories, and private resource files.</p>
    </section>
  );
}
