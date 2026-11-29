"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { getAppUrl, getSafeNextPath } from "@/lib/auth/app-url";

function getLoginErrorCode(code: string | undefined, status: number | undefined) {
  if (code === "email_not_confirmed") return "email_not_confirmed";
  if (code === "user_banned") return "account_disabled";
  if (code === "over_request_rate_limit") return "rate_limited";
  if (status !== undefined && status >= 500) return "auth_unavailable";
  return "invalid_credentials";
}

export async function login(formData: FormData) {
  if (!hasSupabaseConfig()) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = getSafeNextPath(String(formData.get("next") ?? ""));

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("Supabase sign-in failed", {
      code: error.code ?? "unknown",
      status: error.status ?? null,
    });
    redirect(`/login?error=${getLoginErrorCode(error.code, error.status)}`);
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function register(formData: FormData) {
  if (!hasSupabaseConfig()) {
    redirect("/register?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("fullName") ?? "").trim();
  const next = getSafeNextPath(String(formData.get("next") ?? ""));
  const appUrl = getAppUrl();

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${appUrl}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });
  if (error) {
    console.error("Supabase signup failed", {
      code: error.code ?? "unknown",
      status: error.status ?? null,
    });
    const errorCode =
      error.code === "weak_password"
        ? "weak_password"
        : error.code === "signup_disabled"
          ? "signup_disabled"
          : "registration_failed";
    redirect(`/register?error=${errorCode}`);
  }

  revalidatePath("/", "layout");
  redirect("/register?status=verify_email");
}

export async function sendPasswordReset(formData: FormData) {
  if (!hasSupabaseConfig()) {
    redirect("/forgot-password?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const email = String(formData.get("email") ?? "").trim();
  const appUrl = getAppUrl();

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${appUrl}/auth/confirm?next=/reset-password`,
  });
  if (error) {
    console.error("Supabase password reset request failed", {
      code: error.code ?? "unknown",
      status: error.status ?? null,
    });
    redirect("/forgot-password?error=reset_failed");
  }

  redirect("/forgot-password?message=reset_sent");
}

export async function updatePassword(formData: FormData) {
  if (!hasSupabaseConfig()) {
    redirect("/reset-password?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const password = String(formData.get("password") ?? "");

  if (password.length < 8) {
    redirect("/reset-password?error=password_too_short");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("Supabase password update failed", {
      code: error.code ?? "unknown",
      status: error.status ?? null,
    });
    redirect(
      `/reset-password?error=${error.code === "weak_password" ? "weak_password" : "reset_failed"}`,
    );
  }

  redirect("/dashboard");
}
