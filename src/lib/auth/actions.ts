"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function login(formData: FormData) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/login?error=invalid_credentials");

  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function register(formData: FormData) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/register?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("fullName") ?? "");
  const appUrl =process.env.NEXT_PUBLIC_APP_URL ||"https://skillory-space-web.vercel.app";


  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${appUrl}/auth/confirm`,
    },
  });
  if (error) redirect("/register?error=registration_failed");

  revalidatePath("/", "layout");
  redirect("/login?message=verify_email");
}

export async function sendPasswordReset(formData: FormData) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/forgot-password?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const appUrl =process.env.NEXT_PUBLIC_APP_URL ||"https://skillory-space-web.vercel.app";

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
   redirectTo: `${appUrl}/auth/confirm?next=/reset-password`,
  });
  if (error) redirect("/forgot-password?error=reset_failed");

  redirect("/forgot-password?message=reset_sent");
}

export async function updatePassword(formData: FormData) {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/reset-password?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const password = String(formData.get("password") ?? "");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/reset-password?error=reset_failed");

  redirect("/dashboard");
}
