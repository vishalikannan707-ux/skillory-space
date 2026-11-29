import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { sendPasswordReset } from "@/lib/auth/actions";
import { Suspense } from "react";
import { SubmitButton } from "@/components/ui/submit-button";

export const instant = false;

type ForgotPasswordPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

async function PasswordResetFeedback({
  searchParams,
}: ForgotPasswordPageProps) {
  const query = await searchParams;
  const error = typeof query.error === "string" ? query.error : undefined;
  const message = typeof query.message === "string" ? query.message : undefined;

  return (
    <>
      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error === "supabase_not_configured"
            ? "Password recovery is temporarily unavailable. Please try again later."
            : "We couldn’t send a reset link. Please check the address and try again."}
        </p>
      )}
      {message === "reset_sent" && (
        <p role="status" className="mt-5 rounded-xl border border-green-300 bg-green-50 p-4 text-sm text-green-800">
          If an account exists for that email, a password reset link will arrive shortly.
        </p>
      )}
    </>
  );
}

export default function ForgotPasswordPage({
  searchParams,
}: ForgotPasswordPageProps) {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Account recovery</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Reset your password</h1>
        <Suspense fallback={null}>
          <PasswordResetFeedback searchParams={searchParams} />
        </Suspense>
        <form action={sendPasswordReset} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Email</span>
            <Input type="email" name="email" placeholder="you@example.com" required />
          </label>
          <SubmitButton
            pendingLabel="Sending reset link..."
            className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory"
          >
            Send reset link
          </SubmitButton>
        </form>
      </Card>
    </main>
  );
}
