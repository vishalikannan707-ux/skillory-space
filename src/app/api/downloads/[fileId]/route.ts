import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  createAdminClient,
  hasSupabaseAdminConfig,
} from "@/lib/supabase/admin";
import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function POST(
  _request: Request,
  context: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await context.params;
  if (!hasSupabaseConfig() || !hasSupabaseAdminConfig()) {
    return NextResponse.json({ error: "Download service unavailable" }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: file, error: fileError } = await admin
    .from("product_files")
    .select("id,product_id,name,storage_path")
    .eq("id", fileId)
    .maybeSingle();

  if (fileError) {
    console.error("Could not load download file", {
      code: fileError.code ?? "unknown",
    });
    return NextResponse.json({ error: "Download service unavailable" }, { status: 500 });
  }
  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const { data: entitlement, error: entitlementError } = await supabase
    .from("entitlements")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", file.product_id)
    .is("revoked_at", null)
    .maybeSingle();

  if (entitlementError) {
    console.error("Could not verify download entitlement", {
      code: entitlementError.code ?? "unknown",
    });
    return NextResponse.json({ error: "Could not verify product access" }, { status: 500 });
  }
  if (!entitlement) {
    return NextResponse.json({ error: "Purchase entitlement required" }, { status: 403 });
  }

  const { data, error } = await admin.storage
    .from("skillory-product-files")
    .createSignedUrl(file.storage_path, 300, { download: file.name });

  if (error || !data?.signedUrl) {
    console.error("Could not create signed download URL", {
      code: error?.name ?? "unknown",
    });
    return NextResponse.json({ error: "Could not create download" }, { status: 500 });
  }

  const { error: logError } = await admin.from("download_logs").insert({
    user_id: user.id,
    product_id: file.product_id,
    file_id: file.id,
  });
  if (logError) {
    console.error("Could not record customer download", {
      code: logError.code ?? "unknown",
    });
    return NextResponse.json({ error: "Could not record download" }, { status: 500 });
  }

  return NextResponse.json({
    name: file.name,
    signedUrl: data.signedUrl,
    expiresInSeconds: 300,
  });
}
