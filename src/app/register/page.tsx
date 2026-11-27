import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { register } from "@/lib/auth/actions";
import Link from "next/link";

export default function RegisterPage() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">New account</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Create your account</h1>
        <form action={register} className="mt-8 space-y-5">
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
          <button type="submit" className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory">
            Create account
          </button>
        </form>
        <p className="mt-5 text-sm text-muted">
          Already have an account? <Link href="/login" className="font-bold text-burgundy">Login</Link>
        </p>
      </Card>
    </main>
  );
}
