import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/ui/submit-button";
import { updateProfile } from "@/lib/profile/actions";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";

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

  return (
    <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-16 sm:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">
        Customer account
      </p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Your profile</h1>
      <Card className="mt-8 p-7 sm:p-9">
        {error && (
          <p role="alert" className="mb-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
            Your profile could not be loaded. Please try again later.
          </p>
        )}
        {query.error && (
          <p role="alert" className="mb-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
            {query.error === "missing_name"
              ? "Enter your name before saving."
              : "We couldn’t update your profile. Please try again."}
          </p>
        )}
        {query.status === "updated" && (
          <p role="status" className="mb-5 rounded-xl border border-green-300 bg-green-50 p-4 text-sm text-green-800">
            Your profile has been updated.
          </p>
        )}
        <form action={updateProfile} className="space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Name</span>
            <Input name="fullName" defaultValue={profile?.full_name ?? ""} required />
          </label>
          <div>
            <span className="mb-2 block text-sm font-bold">Email</span>
            <p className="rounded-xl border border-burgundy/20 bg-cream px-4 py-3 text-sm text-muted">
              {user.email ?? "Email unavailable"}
            </p>
          </div>
          <SubmitButton
            pendingLabel="Saving profile..."
            className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory"
          >
            Save changes
          </SubmitButton>
        </form>
      </Card>
    </main>
  );
}
