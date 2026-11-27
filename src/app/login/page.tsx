import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { login } from "@/lib/auth/actions";
import Link from "next/link";

export default function LoginPage() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Account</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Welcome back</h1>
        <form action={login} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Email</span>
            <Input type="email" name="email" placeholder="you@example.com" required />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold">Password</span>
            <Input type="password" name="password" required />
          </label>
          <button type="submit" className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory">
            Login
          </button>
        </form>
        <div className="mt-5 flex justify-between text-sm">
          <Link href="/register" className="text-burgundy">Create account</Link>
          <Link href="/forgot-password" className="text-burgundy">Forgot password</Link>
        </div>
      </Card>
    </main>
  );
}
