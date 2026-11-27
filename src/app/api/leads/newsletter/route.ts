import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  let body: { email?: string; consent?: boolean; source?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase();
  if (!email || !email.includes("@") || body.consent !== true) {
    return NextResponse.json({ error: "Consent and a valid email are required" }, { status: 400 });
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return NextResponse.json({ error: "Lead service unavailable" }, { status: 503 });
  }

  try {
    const admin = createAdminClient();
    const { error } = await admin
      .from("newsletter_subscribers")
      .upsert(
        {
          email,
          consent: true,
          consent_text:
            "I consent to receive Skillory Space learning updates and newsletters.",
          source: body.source || "api",
          unsubscribed_at: null,
        },
        { onConflict: "email" },
      );

    if (error) {
      return NextResponse.json({ error: "Could not save subscription" }, { status: 500 });
    }
    return NextResponse.json({ subscribed: true });
  } catch {
    return NextResponse.json({ error: "Lead service unavailable" }, { status: 503 });
  }
}
