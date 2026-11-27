import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { sendPasswordReset } from "@/lib/auth/actions";

export default function ForgotPasswordPage() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Account recovery</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Reset your password</h1>
        <form action={sendPasswordReset} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Email</span>
            <Input type="email" name="email" placeholder="you@example.com" required />
          </label>
          <button type="submit" className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory">
            Send reset link
          </button>
        </form>
      </Card>
    </main>
  );
}
