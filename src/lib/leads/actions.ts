"use server";

import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createResendClient, hasResendConfig } from "@/lib/email/resend";

export async function subscribeNewsletter(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const consent = formData.get("consent") === "on";

  if (!email || !email.includes("@") || !consent) {
    redirect("/newsletter/confirmation?status=invalid");
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    redirect("/newsletter/confirmation?status=setup_required");
  }

  const admin = createAdminClient();
  const consentText =
    "I consent to receive Skillory Space learning updates and newsletters.";

  const { data: subscriber, error } = await admin
    .from("newsletter_subscribers")
    .upsert(
      {
        email,
        consent: true,
        consent_text: consentText,
        source: "homepage",
        unsubscribed_at: null,
      },
      { onConflict: "email" },
    )
    .select("id,email,unsubscribe_token")
    .maybeSingle();

  if (error) redirect("/newsletter/confirmation?status=failed");

  let emailSent = false;
  if (subscriber && hasResendConfig()) {
    try {
      const resend = createResendClient();
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const result = await resend.emails.send({
        from: `Skillory Space <${process.env.RESEND_FROM_EMAIL}>`,
        to: email,
        subject: "Welcome to Skillory Space",
        text: `Thanks for joining Skillory Space. To unsubscribe, visit ${appUrl}/unsubscribe/${subscriber.unsubscribe_token}.`,
      });

      await admin.from("email_events").insert({
        recipient_email: email,
        event_type: "newsletter_welcome",
        provider: "resend",
        provider_message_id: result.data?.id ?? null,
        status: result.error ? "failed" : "sent",
        error_message: result.error?.message ?? null,
      });
      emailSent = !result.error;
    } catch (caught) {
      await admin.from("email_events").insert({
        recipient_email: email,
        event_type: "newsletter_welcome",
        provider: "resend",
        status: "failed",
        error_message: caught instanceof Error ? caught.message : "Email failed",
      });
    }
  }

  redirect(
    `/newsletter/confirmation?status=${emailSent ? "subscribed" : "recorded"}`,
  );
}

export async function unsubscribeNewsletter(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(token)) {
    redirect("/newsletter/confirmation?status=invalid_unsubscribe");
  }

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    redirect("/newsletter/confirmation?status=service_unavailable");
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("newsletter_subscribers")
    .update({ unsubscribed_at: new Date().toISOString() })
    .eq("unsubscribe_token", token)
    .is("unsubscribed_at", null)
    .select("id")
    .maybeSingle();

  if (error) redirect("/newsletter/confirmation?status=unsubscribe_failed");
  if (!data) redirect("/newsletter/confirmation?status=already_unsubscribed");
  redirect("/newsletter/confirmation?status=unsubscribed");
}
