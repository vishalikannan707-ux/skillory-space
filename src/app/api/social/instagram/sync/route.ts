import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/auth/app-url";
import { requireAdmin } from "@/lib/admin/require-admin";
import { InstagramReelsError, syncInstagramReels } from "@/lib/instagram/reels";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const expectedOrigin = new URL(getAppUrl()).origin;
  if (request.headers.get("origin") !== expectedOrigin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  await requireAdmin();

  let socialAccountId: string | null = null;
  try {
    const body = await request.json();
    if (body && typeof body === "object" && typeof body.social_account_id === "string") {
      socialAccountId = body.social_account_id;
    }
  } catch {
    // No body or invalid JSON; fall back to auto-detecting the connected account.
  }

  try {
    const result = await syncInstagramReels(socialAccountId || undefined);
    return NextResponse.json({
      success: true,
      reels_found: result.reelsFound,
      records_written: result.recordsWritten,
    });
  } catch (error) {
    if (error instanceof InstagramReelsError) {
      return NextResponse.json({ success: false, error: error.code }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: "sync_failed" }, { status: 500 });
  }
}
