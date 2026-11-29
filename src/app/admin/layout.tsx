import Link from "next/link";
import { requireAdmin } from "@/lib/admin/require-admin";

export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  await requireAdmin();

  return (
    <main className="mx-auto min-h-[70vh] max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
      <nav
        aria-label="Admin navigation"
        className="mb-10 flex flex-wrap gap-2 rounded-2xl border border-burgundy/10 bg-ivory p-3"
      >
        {[
          ["Overview", "/admin"],
          ["Products", "/admin/products"],
          ["Categories", "/admin/categories"],
          ["Orders", "/admin/orders"],
          ["Users", "/admin/users"],
          ["Leads", "/admin/leads"],
          ["Social", "/admin/social"],
          ["AI", "/admin/ai"],
          ["Analytics", "/admin/analytics"],
        ].map(([label, href]) => (
          <Link
            key={href}
            href={href}
            className="rounded-full px-4 py-2 text-sm font-bold text-burgundy hover:bg-cream"
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </main>
  );
}
