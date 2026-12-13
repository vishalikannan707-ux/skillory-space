import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { CustomerDashboardNavigation } from "@/components/dashboard/customer-dashboard-navigation";

export const instant = false;

export default async function DownloadsPage() {
  await connection();
  if (!hasSupabaseConfig()) {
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
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-10 text-[#F4F7FC] sm:px-8 sm:py-14 lg:px-12 lg:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-48 size-[34rem] rounded-full bg-[#397BFF]/12 blur-[120px]" />
        <div className="absolute -right-48 top-1/3 size-[36rem] rounded-full bg-[#397BFF]/[0.08] blur-[130px]" />
      </div>
      <div className="mx-auto max-w-5xl">
      <p className="inline-flex items-center gap-2 rounded-full border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] px-3.5 py-2 font-mono text-[0.65rem] font-semibold uppercase tracking-[0.17em] text-[#B8F36B]">Activity</p>
      <h1 className="editorial-heading mt-4 text-[clamp(2.25rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Download <span className="editorial-script text-[#B8F36B]">history.</span></h1>
      <CustomerDashboardNavigation active="downloads" />
      {(downloads ?? []).length === 0 ? (
        <Card className="mt-8 border-dashed border-white/20 p-8 text-center sm:p-12">
          <p className="text-lg font-bold text-[#F4F7FC]">No downloads recorded yet</p>
          <p className="mt-2 text-sm leading-6 text-[#B8C4D9]">Secure downloads will be listed here.</p>
        </Card>
      ) : (
        <div className="mt-8 grid gap-3">
          {(downloads ?? []).map((download) => (
            <Card key={download.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#B8F36B]/25 bg-[#B8F36B]/[0.08] text-[#B8F36B]">↓</span>
                <p className="text-sm font-semibold text-[#F4F7FC]">Secure file download</p>
              </div>
              <p className="font-mono text-xs leading-5 text-[#B8C4D9] sm:text-right">
                {new Date(download.created_at).toLocaleString()}
              </p>
            </Card>
          ))}
        </div>
      )}
      </div>
    </main>
  );
}
