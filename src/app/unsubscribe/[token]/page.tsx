import { connection } from "next/server";
import { Card } from "@/components/ui/card";
import { unsubscribeNewsletter } from "@/lib/leads/actions";
import Link from "next/link";

export const instant = false;

type Props = {
  params: Promise<{ token: string }>;
};

export default async function UnsubscribePage({ params }: Props) {
  await connection();
  const { token } = await params;

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return (
      <main className="mx-auto grid min-h-[70vh] max-w-2xl place-items-center px-5 py-16">
        <Card className="w-full p-8 text-center">
          <h1 className="editorial-heading text-4xl text-oxblood">Service unavailable</h1>
          <p className="mt-4 text-muted">Subscription management is not configured yet.</p>
          <Link href="/" className="mt-5 inline-block font-bold text-burgundy">Return home</Link>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto grid min-h-[70vh] max-w-2xl place-items-center px-5 py-16">
      <Card className="w-full p-8 text-center">
        <h1 className="editorial-heading text-4xl text-oxblood">Unsubscribe from updates</h1>
        <p className="mt-4 text-muted">
          Confirm below to stop receiving Skillory Space newsletters.
        </p>
        <form action={unsubscribeNewsletter} className="mt-6">
          <input type="hidden" name="token" value={token} />
          <button
            type="submit"
            className="h-11 rounded-full bg-burgundy px-6 text-sm font-bold text-ivory"
          >
            Confirm unsubscribe
          </button>
        </form>
      </Card>
    </main>
  );
}
