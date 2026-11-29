import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { register } from "@/lib/auth/actions";
import Link from "next/link";
import { Suspense } from "react";
import { getSafeNextPath } from "@/lib/auth/app-url";
import { SubmitButton } from "@/components/ui/submit-button";

export const instant = false;

type RegisterPageProps = {
  searchParams: Promise<{
    [key: string]: string | string[] | undefined;
  }>;
};

async function RegistrationFeedback({ searchParams }: RegisterPageProps) {
  const query = await searchParams;
  const error = typeof query.error === "string" ? query.error : undefined;
  const status = typeof query.status === "string" ? query.status : undefined;

  return (
    <>
      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-800">
          {error === "supabase_not_configured"
            ? "Registration is temporarily unavailable. Please try again later."
            : error === "weak_password"
              ? "Choose a stronger password with at least 8 characters."
              : error === "signup_disabled"
                ? "New account registration is temporarily unavailable."
                : "We couldn’t create your account. Please check your details and try again."}
        </p>
      )}
      {status === "verify_email" && (
        <p role="status" className="mt-5 rounded-xl border border-green-300 bg-green-50 p-4 text-sm text-green-800">
          Registration successful. Check your inbox for an email confirmation link.
        </p>
      )}
    </>
  );
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const query = await searchParams;
  const next = getSafeNextPath(
    typeof query.next === "string" ? query.next : undefined,
  );

  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">New account</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Create your account</h1>
        <Suspense fallback={null}>
          <RegistrationFeedback searchParams={searchParams} />
        </Suspense>
        <form action={register} className="mt-8 space-y-5">
          <input type="hidden" name="next" value={next} />
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Full name</span>
            <Input name="fullName" required />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Email</span>
            <Input type="email" name="email" placeholder="you@example.com" required />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Password</span>
            <Input type="password" name="password" minLength={8} required />
          </label>
          <SubmitButton
            pendingLabel="Creating account..."
            className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory"
          >
            Create account
          </SubmitButton>
        </form>
        <p className="mt-5 text-sm text-muted">
          Already have an account? <Link href="/login" className="font-bold text-burgundy">Login</Link>
        </p>
      </Card>
    </main>
  );
}
