import { requireAdmin } from "@/lib/admin/require-admin";
import { AdminNavigation } from "@/components/admin/admin-navigation";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();

  return (
    <main className="relative isolate min-h-[75vh] overflow-hidden bg-[#101B35] px-5 py-8 text-[#F4F7FC] sm:px-8 sm:py-12 lg:px-12 lg:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -left-48 -top-56 size-[38rem] rounded-full bg-[#397BFF]/12 blur-[130px]" />
        <div className="absolute -right-56 top-[28rem] size-[42rem] rounded-full bg-[#397BFF]/[0.08] blur-[140px]" />
        <div className="absolute inset-0 opacity-[0.035] [background-image:linear-gradient(rgba(255,255,255,0.15)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:84px_84px]" />
      </div>
      <div className="relative mx-auto w-full max-w-7xl">
        <AdminNavigation />
        {children}
      </div>
    </main>
  );
}
