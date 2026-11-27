"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";

export async function setAssistantEnabled(formData: FormData) {
  const supabase = await requireAdmin();
  const enabled = formData.get("enabled") === "true";
  const { error } = await supabase
    .from("ai_settings")
    .update({
      assistant_enabled: enabled,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);

  if (error) redirect("/admin/ai?error=settings_update_failed");
  revalidatePath("/admin/ai");
  redirect(`/admin/ai?message=${enabled ? "enabled" : "disabled"}`);
}
