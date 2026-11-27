import { updatePassword } from "@/lib/auth/actions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function ResetPasswordPage() {
  return (
    <main className="grid min-h-[70vh] place-items-center px-5 py-16">
      <Card className="w-full max-w-md p-7 sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Account recovery</p>
        <h1 className="editorial-heading mt-3 text-4xl text-oxblood">Choose a new password</h1>
        <form action={updatePassword} className="mt-8 space-y-5">
          <label className="block">
            <span className="mb-2 block text-sm font-bold">New password</span>
            <Input type="password" name="password" minLength={8} required />
          </label>
          <button type="submit" className="h-12 w-full rounded-full bg-burgundy text-sm font-bold text-ivory">
            Update password
          </button>
        </form>
      </Card>
    </main>
  );
}
