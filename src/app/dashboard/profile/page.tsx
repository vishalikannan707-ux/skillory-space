import { connection } from "next/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateProfile } from "@/lib/profile/actions";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { CustomerDashboardNavigation } from "@/components/dashboard/customer-dashboard-navigation";

type ProfilePageProps = {
  searchParams: Promise<{ error?: string; status?: string }>;
};

export const instant = false;

export default async function ProfilePage({ searchParams }: ProfilePageProps) {
  await connection();
  if (!hasSupabaseConfig()) redirect("/login?error=supabase_not_configured");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    console.error("Could not load customer profile", {
      code: error.code ?? "unknown",
    });
  }

  const query = await searchParams;
  const profileName = profile?.full_name?.trim() || "";
  const profileInitial = (profileName || user.email || "S").charAt(0).toUpperCase();

  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-10 text-[#F4F7FC] sm:px-8 sm:py-14 lg:px-12 lg:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[34rem] rounded-full bg-[#397BFF]/12 blur-[120px]" />
        <div className="absolute -right-48 top-1/3 size-[36rem] rounded-full bg-[#397BFF]/[0.08] blur-[130px]" />
      </div>
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-[#B8F36B]">
              Customer account
            </p>
            <h1 className="editorial-heading mt-4 text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
              Your <span className="editorial-script text-[#B8F36B]">profile.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#B8C4D9]">
              Keep the details connected to your Skillory learning account up to date.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center justify-center self-start rounded-full border border-white/15 bg-white/[0.04] px-5 text-sm font-semibold text-[#F4F7FC] transition hover:border-[#B8F36B]/45 hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] sm:self-auto"
          >
            Back to dashboard
          </Link>
        </div>

        <CustomerDashboardNavigation active="profile" />

        <div className="mt-8 grid gap-5 lg:grid-cols-[0.78fr_1.22fr] lg:items-start">
          <Card className="relative overflow-hidden p-6 sm:p-8">
            <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-[#397BFF]/[0.14] blur-3xl" />
            <div className="relative flex items-center gap-4">
              <div className="grid size-16 shrink-0 place-items-center rounded-2xl border border-[#B8F36B]/45 bg-[#B8F36B]/[0.11] text-2xl font-bold text-[#B8F36B] shadow-[0_0_35px_rgba(184,243,107,0.1)] sm:size-[4.5rem]">
                {profileInitial}
              </div>
              <div className="min-w-0">
                <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#B8F36B]">Profile overview</p>
                <h2 className="mt-1 break-words text-xl font-bold text-[#F4F7FC] sm:text-2xl">
                  {profileName || "Add your name"}
                </h2>
              </div>
            </div>
            <div className="relative mt-7 border-t border-white/10 pt-5">
              <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#B8C4D9]">Account email</p>
              <p className="mt-2 break-all text-sm leading-6 text-[#F4F7FC]">{user.email ?? "Email unavailable"}</p>
              <p className="mt-3 text-xs leading-5 text-[#B8C4D9]">This is the email currently associated with your signed-in account.</p>
            </div>
          </Card>

          <Card className="p-6 sm:p-8 lg:p-9">
            <div className="mb-6">
              <p className="font-mono text-[0.62rem] font-semibold uppercase tracking-[0.18em] text-[#397BFF]">Personal details</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#F4F7FC]">Account information</h2>
              <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">Update the name shown with your Skillory profile.</p>
            </div>

            {error && (
              <p role="alert" className="mb-5 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
                Your profile could not be loaded. Please try again later.
              </p>
            )}
            {query.error && (
              <p role="alert" className="mb-5 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
                {query.error === "missing_name"
                  ? "Enter your name before saving."
                  : "We couldn’t update your profile. Please try again."}
              </p>
            )}
            {query.status === "updated" && (
              <p role="status" className="mb-5 rounded-xl border border-[#B8F36B]/35 bg-[#B8F36B]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
                Your profile has been updated.
              </p>
            )}
            <form action={updateProfile} className="space-y-5">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-white/85">Full name</span>
                <Input
                  name="fullName"
                  defaultValue={profile?.full_name ?? ""}
                  autoComplete="name"
                  required
                  className="min-h-12 border-white/15 bg-[#0B1429]/70 text-[#F4F7FC] placeholder:text-white/35 focus:border-[#397BFF] focus:ring-[#397BFF]/20"
                />
              </label>
              <div>
                <span className="mb-2 block text-sm font-semibold text-white/85">Email</span>
                <p className="min-h-12 break-all rounded-xl border border-white/10 bg-white/[0.035] px-4 py-3 text-sm leading-6 text-[#B8C4D9]">
                  {user.email ?? "Email unavailable"}
                </p>
              </div>
              <SubmitButton
                pendingLabel="Saving profile..."
                className="h-12 w-full rounded-xl border border-[#397BFF] bg-[#397BFF] text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.24)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] sm:w-auto sm:min-w-44"
              >
                Save changes
              </SubmitButton>
            </form>
          </Card>
        </div>
      </div>
    </main>
  );
}
