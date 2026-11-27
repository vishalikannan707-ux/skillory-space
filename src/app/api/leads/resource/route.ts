import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  let body: {
    name?: string;
    email?: string;
    source?: string;
    interestedCategory?: string;
    consent?: boolean;
    utmSource?: string;
    utmMedium?: string;
    utmCampaign?: string;
  };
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
    const { error } = await admin.from("leads").upsert(
      {
        name: body.name?.trim() || null,
        email,
        source: body.source || "free_resource",
        interested_category: body.interestedCategory || null,
        consent: true,
        consent_text:
          "I consent to receive Skillory Space resource and learning updates.",
        utm_source: body.utmSource || null,
        utm_medium: body.utmMedium || null,
        utm_campaign: body.utmCampaign || null,
      },
      { onConflict: "email,source" },
    );

    if (error) {
      return NextResponse.json({ error: "Could not save lead" }, { status: 500 });
    }
    return NextResponse.json({ saved: true });
  } catch {
    return NextResponse.json({ error: "Lead service unavailable" }, { status: 503 });
  }
}
