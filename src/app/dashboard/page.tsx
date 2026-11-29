import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/lib/auth/logout";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { connection } from "next/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { SubmitButton } from "@/components/ui/submit-button";

export const instant = false;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();

  if (!hasSupabaseConfig()) {
    redirect("/login?error=supabase_not_configured");
  }

  const query = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-16 sm:px-8 lg:px-12">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Customer dashboard</p>
          <h1 className="editorial-heading mt-3 text-5xl text-oxblood">
            Welcome, {profile?.full_name || "learner"}
          </h1>
        </div>
        <form action={logout}>
          <SubmitButton
            pendingLabel="Signing out..."
            className="h-11 rounded-full border border-burgundy px-5 text-sm font-bold text-burgundy"
          >
            Logout
          </SubmitButton>
        </form>
      </div>
      {query.error === "logout_failed" && (
        <p role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          We couldn’t sign you out. Please try again.
        </p>
      )}
      <Link
        href="/dashboard/profile"
        className="mt-6 inline-flex font-bold text-burgundy"
      >
        Manage profile
      </Link>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {[
          ["My library", "Purchased and free learning resources", "/dashboard/library"],
          ["Orders", "Purchase and payment history", "/dashboard/orders"],
          ["Downloads", "Recent secure download activity", "/dashboard/downloads"],
        ].map(([title, description, href]) => (
          <Card key={title} className="p-7">
            <Link href={href} className="text-xl font-bold text-burgundy">{title}</Link>
            <p className="mt-3 text-sm leading-7 text-muted">{description}</p>
          </Card>
        ))}
      </div>
    </main>
  );
}
