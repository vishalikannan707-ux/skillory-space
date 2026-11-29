import { updatePassword } from "@/lib/auth/actions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { Suspense } from "react";
import { SubmitButton } from "@/components/ui/submit-button";

export const instant = false;

type ResetPasswordPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

async function PasswordUpdateFeedback({
  searchParams,
}: ResetPasswordPageProps) {
  const query = await searchParams;
  const error = typeof query.error === "string" ? query.error : undefined;
  if (!error) return null;

  return (
    <p role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
      {error === "supabase_not_configured"
        ? "Password recovery is temporarily unavailable. Please try again later."
        : error === "password_too_short" || error === "weak_password"
          ? "Choose a stronger password with at least 8 characters."
          : "We couldn’t update your password. Please request a new reset link and try again."}
    </p>
  );
}

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  if (!hasSupabaseConfig()) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=recovery_session_missing");

  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Account recovery</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Choose a new password</h1>
        <Suspense fallback={null}>
          <PasswordUpdateFeedback searchParams={searchParams} />
        </Suspense>
        <form action={updatePassword} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold">New password</span>
            <Input type="password" name="password" minLength={8} required />
          </label>
          <SubmitButton
            pendingLabel="Updating password..."
            className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory"
          >
            Update password
          </SubmitButton>
        </form>
      </Card>
    </main>
  );
}
