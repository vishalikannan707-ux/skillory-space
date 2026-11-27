import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";

export const instant = false;

export default async function DownloadsPage() {
  await connection();
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/login?error=supabase_not_configured");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: downloads } = await supabase
    .from("download_logs")
    .select("id,created_at,product_id,file_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="mx-auto min-h-[70vh] max-w-5xl px-5 py-16 sm:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-burgundy">Activity</p>
      <h1 className="editorial-heading mt-3 text-5xl text-oxblood">Download history</h1>
      {(downloads ?? []).length === 0 ? (
        <Card className="mt-10 border-dashed p-10 text-center">
          <p className="text-lg font-bold text-ink">No downloads recorded yet</p>
          <p className="mt-2 text-sm text-muted">Secure downloads will be listed here.</p>
        </Card>
      ) : (
        <div className="mt-10 grid gap-4">
          {(downloads ?? []).map((download) => (
            <Card key={download.id} className="p-6">
              <p className="font-mono text-xs text-muted">
                {new Date(download.created_at).toLocaleString()}
              </p>
              <p className="mt-2 text-sm text-ink">Secure file download</p>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}
