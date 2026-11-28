import { updatePassword } from "@/lib/auth/actions";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ResetPasswordPage() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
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
