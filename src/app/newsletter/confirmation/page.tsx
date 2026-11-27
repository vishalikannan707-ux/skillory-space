import Link from "next/link";
import { connection } from "next/server";
import { Card } from "@/components/ui/card";

export const instant = false;

const messages: Record<string, { title: string; description: string }> = {
  subscribed: {
    title: "You're on the list",
    description: "Your subscription is confirmed. Look out for useful learning updates.",
  },
  recorded: {
    title: "Subscription recorded",
    description: "Your consent was saved. Email delivery is not configured yet.",
  },
  unsubscribed: {
    title: "You are unsubscribed",
    description: "Your newsletter preferences have been updated.",
  },
  already_unsubscribed: {
    title: "Already unsubscribed",
    description: "No further newsletter emails will be sent.",
  },
  invalid: {
    title: "Check your details",
    description: "Enter a valid email address and confirm consent to subscribe.",
  },
  setup_required: {
    title: "Not available yet",
    description: "Newsletter signup is not configured yet. Please try again later.",
  },
  failed: {
    title: "Signup could not be saved",
    description: "Please try again later.",
  },
};

type Props = {
  searchParams: Promise<{ status?: string }>;
};

export default async function NewsletterConfirmation({ searchParams }: Props) {
  await connection();
  const { status = "" } = await searchParams;
  const message = messages[status] ?? {
    title: "We could not update your preferences",
    description: "The link may be invalid or the service may be unavailable.",
  };

  return (
    <main className="mx-auto grid min-h-[70vh] max-w-2xl place-items-center px-5 py-16">
      <Card className="w-full p-8 text-center">
        <h1 className="editorial-heading text-4xl text-oxblood">{message.title}</h1>
        <p className="mt-4 text-muted">{message.description}</p>
        <Link
          href="/"
          className="mt-7 inline-flex h-11 items-center rounded-full bg-burgundy px-6 text-sm font-bold text-ivory"
        >
          Return home
        </Link>
      </Card>
    </main>
  );
}
