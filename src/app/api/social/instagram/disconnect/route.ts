import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/auth/app-url";
import { requireAdmin } from "@/lib/admin/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const expectedOrigin = new URL(getAppUrl()).origin;
  if (request.headers.get("origin") !== expectedOrigin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const sessionClient = await requireAdmin();
  const { data: { user } } = await sessionClient.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", expectedOrigin), 303);

  const { data: account, error: accountLookupError } = await sessionClient
    .from("social_accounts")
    .select("id")
    .eq("provider", "instagram")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (accountLookupError) {
    return NextResponse.redirect(new URL("/admin/social/instagram/settings?connection=disconnect_failed", expectedOrigin), 303);
  }
  if (account) {
    const admin = createAdminClient();
    const { data: disconnected, error: disconnectError } = await admin.rpc(
      "disconnect_instagram_account",
      { p_social_account_id: account.id },
    );
    if (disconnectError || disconnected !== true) {
      return NextResponse.redirect(new URL("/admin/social/instagram/settings?connection=disconnect_failed", expectedOrigin), 303);
    }
  }

  return NextResponse.redirect(new URL("/admin/social/instagram/settings?connection=disconnected", expectedOrigin), 303);
}
