import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { login } from "@/lib/auth/actions";
import Link from "next/link";
import { Suspense } from "react";
import { getSafeNextPath } from "@/lib/auth/app-url";
import { SubmitButton } from "@/components/ui/submit-button";

export const instant = false;

type LoginPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

async function LoginFeedback({ searchParams }: LoginPageProps) {
  const query = await searchParams;
  const error = typeof query.error === "string" ? query.error : undefined;

  if (!error) return null;

  return (
    <p role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
      {error === "supabase_not_configured"
        ? "Login is temporarily unavailable. Please try again later."
        : error === "email_not_confirmed"
          ? "Please confirm your email address using the link we sent before logging in."
          : error === "account_disabled"
            ? "This account is currently disabled. Please contact support."
            : error === "rate_limited"
              ? "There have been too many attempts. Please wait a moment and try again."
              : error === "auth_unavailable"
                ? "The login service is temporarily unavailable. Please try again later."
                : error === "confirmation_failed"
                  ? "That confirmation link is invalid or expired. Request a new email and try again."
                  : error === "recovery_session_missing"
                    ? "The password reset link is invalid or expired. Request a new link and try again."
                    : "We couldn’t sign you in. Check your email and password, then try again."}
    </p>
  );
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const query = await searchParams;
  const next = getSafeNextPath(
    typeof query.next === "string" ? query.next : undefined,
  );

  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Account</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Welcome back</h1>
        <Suspense fallback={null}>
          <LoginFeedback searchParams={searchParams} />
        </Suspense>
        <form action={login} className="mt-8 space-y-5">
          <input type="hidden" name="next" value={next} />
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Email</span>
            <Input type="email" name="email" placeholder="you@example.com" required />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Password</span>
            <Input type="password" name="password" required />
          </label>
          <SubmitButton
            pendingLabel="Signing in..."
            className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory"
          >
            Login
          </SubmitButton>
        </form>
        <div className="mt-5 flex justify-between text-sm">
          <Link
            href={next === "/dashboard" ? "/register" : `/register?next=${encodeURIComponent(next)}`}
            className="text-burgundy"
          >
            Create account
          </Link>
          <Link href="/forgot-password" className="text-burgundy">Forgot password</Link>
        </div>
      </Card>
    </main>
  );
}
