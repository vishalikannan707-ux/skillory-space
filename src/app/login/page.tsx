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
    <p role="alert" className="mt-5 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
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
                : error === "role_lookup_failed"
                  ? "We couldn’t verify your account permissions. Please try again shortly."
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
    <main className="relative isolate overflow-hidden bg-[#101B35] px-5 py-12 text-[#F4F7FC] sm:px-8 sm:py-16 lg:py-20">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 top-[-8rem] size-[34rem] rounded-full bg-[#397BFF]/15 blur-[110px]" />
        <div className="absolute -right-40 bottom-[-15rem] size-[38rem] rounded-full bg-[#397BFF]/10 blur-[120px]" />
        <div className="absolute inset-0 opacity-[0.055] [background-image:linear-gradient(rgba(255,255,255,0.13)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.13)_1px,transparent_1px)] [background-size:72px_72px]" />
      </div>
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1fr_0.86fr] lg:gap-20">
        <section className="relative mx-auto w-full max-w-xl lg:mx-0">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-[#B8F36B]">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-[#B8F36B] shadow-[0_0_12px_rgba(184,243,107,0.8)]" />
            Your learning space
          </p>
          <h1 className="editorial-heading mt-6 max-w-xl text-[clamp(2.6rem,5.5vw,4.8rem)] font-semibold leading-[1.02] tracking-[-0.06em] text-[#F4F7FC]">
            Welcome <span className="editorial-script text-[#B8F36B]">back.</span>
          </h1>
          <p className="mt-5 max-w-md text-base leading-7 text-[#B8C4D9] sm:text-lg sm:leading-8">
            Sign in to continue with Skillory Space.
          </p>
          <div aria-hidden="true" className="relative mt-10 hidden max-w-md overflow-hidden rounded-[1.75rem] border border-white/15 bg-gradient-to-br from-white/[0.09] via-[#397BFF]/[0.12] to-[#101B35]/70 p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_28px_70px_rgba(3,10,28,0.28)] backdrop-blur-2xl sm:block">
            <div className="absolute -right-12 -top-16 size-48 rounded-full border border-white/10 bg-[#397BFF]/[0.12] blur-[1px]" />
            <div className="relative flex items-center gap-3">
              <span className="size-2 rounded-full bg-[#B8F36B] shadow-[0_0_14px_rgba(184,243,107,0.9)]" />
              <span className="font-mono text-[0.65rem] font-semibold tracking-[0.16em] text-white/70">SKILLORY SPACE</span>
            </div>
            <div className="relative mt-8 grid grid-cols-3 gap-2.5">
              {["LEARN", "PRACTICE", "BUILD"].map((step, index) => (
                <div key={step} className="rounded-xl border border-white/10 bg-[#101B35]/45 px-3 py-3.5">
                  <span className="block font-mono text-[0.58rem] tracking-[0.12em] text-[#B8F36B]">0{index + 1}</span>
                  <span className="mt-2 block text-[0.65rem] font-semibold tracking-[0.08em] text-white/80">{step}</span>
                </div>
              ))}
            </div>
            <div className="relative mt-4 h-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-[68%] rounded-full bg-[#B8F36B]" />
            </div>
          </div>
        </section>

        <Card className="mx-auto w-full max-w-[30rem] p-6 sm:p-9">
          <p className="font-mono text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-[#B8F36B]">Account access</p>
          <h2 className="editorial-heading mt-3 text-3xl font-semibold tracking-[-0.045em] text-[#F4F7FC] sm:text-4xl">
            Sign in to your <span className="editorial-script text-[#B8F36B]">space.</span>
          </h2>
          <Suspense fallback={null}>
            <LoginFeedback searchParams={searchParams} />
          </Suspense>
          <form action={login} className="mt-7 space-y-5 sm:mt-8">
            <input type="hidden" name="next" value={next} />
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-white/85">Email</span>
              <Input type="email" name="email" placeholder="you@example.com" required />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-white/85">Password</span>
              <Input type="password" name="password" required />
            </label>
            <SubmitButton
              pendingLabel="Signing in..."
              className="h-12 w-full rounded-xl border border-[#397BFF] bg-[#397BFF] text-sm font-bold text-[#F4F7FC] shadow-[0_10px_28px_rgba(57,123,255,0.24)] transition hover:-translate-y-0.5 hover:bg-[#5790FF] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
            >
              Login
            </SubmitButton>
          </form>
          <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-white/10 pt-5 text-sm">
            <Link
              href={next === "/dashboard" ? "/register" : `/register?next=${encodeURIComponent(next)}`}
              className="font-semibold text-[#B8F36B] transition hover:text-[#D5FFA2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]"
            >
              Create account
            </Link>
            <Link href="/forgot-password" className="font-semibold text-white/70 transition hover:text-[#B8F36B] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B]">
              Forgot password
            </Link>
          </div>
        </Card>
      </div>
    </main>
  );
}
