"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig, hasSupabaseConfig } from "@/lib/supabase/config";
import { getAppUrl, getSafeNextPath } from "@/lib/auth/app-url";
import { getUserRole } from "@/lib/auth/user-role";

function getLoginErrorCode(code: string | undefined, status: number | undefined) {
  if (code === "email_not_confirmed") return "email_not_confirmed";
  if (code === "user_banned") return "account_disabled";
  if (code === "over_request_rate_limit") return "rate_limited";
  if (status !== undefined && status >= 500) return "auth_unavailable";
  return "invalid_credentials";
}

function getSafeSignInErrorMessage(
  message: string,
  sensitiveValues: Array<string | undefined>,
) {
  let safeMessage = message;
  for (const value of sensitiveValues) {
    if (value) safeMessage = safeMessage.split(value).join("[redacted]");
  }

  return (
    safeMessage
      .replace(/https?:\/\/[^\s"'<>]+/gi, "[redacted-url]")
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]")
      .replace(/\bBearer\s+[^\s,;]+/gi, "Bearer [redacted]")
      .replace(/\beyJ[A-Za-z0-9_-]*\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[redacted-token]")
      .replace(/\bsb_(?:publishable|secret)_[A-Za-z0-9_-]+\b/gi, "[redacted-key]")
      .replace(
        /\b(access[_ -]?token|refresh[_ -]?token|api[_ -]?key|password|cookie|authorization|secret|credentials?)\s*[:=]\s*["']?[^,\s"']+/gi,
        "$1=[redacted]",
      )
      .replace(/\b[A-Za-z0-9_-]{40,}\b/g, "[redacted-value]")
      .replace(/[\r\n\t]+/g, " ")
      .replace(/\s{2,}/g, " ")
      .trim()
      .slice(0, 240) || "Supabase returned an empty sign-in error message"
  );
}

export async function login(formData: FormData) {
  if (!hasSupabaseConfig()) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = getSafeNextPath(String(formData.get("next") ?? ""));

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const config = getSupabaseConfig();
    const safeCode =
      error.code && /^[A-Za-z0-9_-]{1,80}$/.test(error.code)
        ? error.code
        : "unknown";
    const safeMessage = getSafeSignInErrorMessage(error.message, [
      email,
      password,
      config?.url,
      config?.key,
    ]);
    console.error(
      `Supabase sign-in failed ${JSON.stringify({
        code: safeCode,
        message: safeMessage,
      })}`,
    );
    redirect(`/login?error=${getLoginErrorCode(error.code, error.status)}`);
  }

  if (!data.user) {
    console.error("Supabase sign-in returned no authenticated user");
    redirect("/login?error=invalid_credentials");
  }

  const { data: roleData, error: roleError } = await getUserRole(
    supabase,
    data.user.id,
  );
  if (
    roleError ||
    (roleData?.role !== "admin" && roleData?.role !== "customer")
  ) {
    console.error("Supabase user role lookup failed", {
      code: roleError?.code ?? (roleData ? "invalid_role" : "role_missing"),
    });
    redirect("/login?error=role_lookup_failed");
  }

  revalidatePath("/", "layout");
  const nextPathname = new URL(next, "https://skillory.invalid").pathname;
  const isAdminPath =
    nextPathname === "/admin" || nextPathname.startsWith("/admin/");
  if (roleData.role === "admin" && data.user.email_confirmed_at) {
    redirect(nextPathname === "/dashboard" ? "/admin" : next);
  }
  if (isAdminPath) redirect("/dashboard");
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
