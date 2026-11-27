import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(
  _request: Request,
  context: { params: Promise<{ fileId: string }> },
) {
  const { fileId } = await context.params;
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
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
  const { data: file } = await admin
    .from("product_files")
    .select("id,product_id,name,storage_path")
    .eq("id", fileId)
    .maybeSingle();

  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const { data: entitlement } = await supabase
    .from("entitlements")
    .select("id")
    .eq("user_id", user.id)
    .eq("product_id", file.product_id)
    .is("revoked_at", null)
    .maybeSingle();

  if (!entitlement) {
    return NextResponse.json({ error: "Purchase entitlement required" }, { status: 403 });
  }

  try {
    const { data, error } = await admin.storage
      .from("skillory-product-files")
      .createSignedUrl(file.storage_path, 300);

    if (error || !data?.signedUrl) {
      return NextResponse.json({ error: "Could not create download" }, { status: 500 });
    }

    await admin.from("download_logs").insert({
      user_id: user.id,
      product_id: file.product_id,
      file_id: file.id,
    });

    return NextResponse.json({
      name: file.name,
      signedUrl: data.signedUrl,
      expiresInSeconds: 300,
    });
  } catch {
    return NextResponse.json({ error: "Download service unavailable" }, { status: 503 });
  }
}
