import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/lib/auth/logout";
import { Card } from "@/components/ui/card";
import Link from "next/link";
import { connection } from "next/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { SubmitButton } from "@/components/ui/submit-button";
import { getUserRole } from "@/lib/auth/user-role";
import { CustomerDashboardNavigation } from "@/components/dashboard/customer-dashboard-navigation";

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

  const { data: role, error: roleError } = await getUserRole(supabase, user.id);
  if (
    roleError ||
    (role?.role !== "admin" && role?.role !== "customer")
  ) {
    console.error("Could not verify customer dashboard role", {
      code: roleError?.code ?? (role ? "invalid_role" : "role_missing"),
    });
    redirect("/login?error=role_lookup_failed");
  }
  if (role.role === "admin" && user.email_confirmed_at) redirect("/admin");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-10 text-[#F4F7FC] sm:px-8 sm:py-14 lg:px-12 lg:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[34rem] rounded-full bg-[#397BFF]/12 blur-[120px]" />
        <div className="absolute -right-48 top-1/3 size-[36rem] rounded-full bg-[#397BFF]/[0.08] blur-[130px]" />
      </div>
      <div className="mx-auto max-w-7xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-[#B8F36B]">Customer dashboard</p>
          <h1 className="editorial-heading mt-4 text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
            Welcome, <span className="editorial-script text-[#B8F36B]">{profile?.full_name || "learner"}.</span>
          </h1>
        </div>
        <form action={logout}>
          <SubmitButton
            pendingLabel="Signing out..."
            className="h-11 rounded-full border border-white/20 bg-white/[0.04] px-5 text-sm font-bold text-[#F4F7FC] transition hover:border-[#B8F36B]/55 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
          >
            Logout
          </SubmitButton>
        </form>
      </div>
      <CustomerDashboardNavigation active="overview" />
      {query.error === "logout_failed" && (
        <p role="alert" className="mt-6 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
          We couldn’t sign you out. Please try again.
        </p>
      )}
      <Link
        href="/dashboard/profile"
        className="mt-6 inline-flex font-semibold text-[#B8F36B] transition hover:text-[#D5FFA2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
      >
        Manage profile
      </Link>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[
          ["My library", "Purchased and free learning resources", "/dashboard/library"],
          ["Orders", "Purchase and payment history", "/dashboard/orders"],
          ["Downloads", "Recent secure download activity", "/dashboard/downloads"],
        ].map(([title, description, href]) => (
          <Card key={title} className="group relative overflow-hidden p-6 transition duration-300 hover:-translate-y-1 hover:border-[#397BFF]/40 sm:p-7">
            <span aria-hidden="true" className="absolute -right-10 -top-12 size-36 rounded-full bg-[#397BFF]/10 blur-2xl transition group-hover:bg-[#397BFF]/20" />
            <Link href={href} className="relative inline-flex items-center gap-2 text-xl font-bold text-[#F4F7FC] transition hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
              {title}<span aria-hidden="true" className="text-[#B8F36B] transition group-hover:translate-x-1">↗</span>
            </Link>
            <p className="relative mt-3 text-sm leading-7 text-[#B8C4D9]">{description}</p>
          </Card>
        ))}
      </div>
      </div>
    </main>
  );
}
