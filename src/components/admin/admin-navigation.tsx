"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  ["Overview", "/admin"],
  ["Products", "/admin/products"],
  ["Categories", "/admin/categories"],
  ["Orders", "/admin/orders"],
  ["Users", "/admin/users"],
  ["Leads", "/admin/leads"],
  ["Social", "/admin/social"],
  ["Instagram", "/admin/social/instagram"],
  ["AI tools", "/admin/ai"],
  ["Analytics", "/admin/analytics"],
] as const;

export function AdminNavigation() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Admin navigation"
      className="mb-9 overflow-x-auto rounded-2xl border border-white/12 bg-white/[0.045] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_18px_45px_rgba(3,10,28,0.16)] backdrop-blur-2xl [scrollbar-width:thin] [scrollbar-color:rgba(184,243,107,0.45)_transparent]"
    >
      <ul className="flex min-w-max gap-1.5">
        {links.map(([label, href]) => {
          const current =
            href === "/admin/social"
              ? pathname === href
              : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F36B] ${
                  current
                    ? "border-[#B8F36B]/70 border-b-2 bg-[#397BFF] text-[#F4F7FC] shadow-[0_8px_22px_rgba(57,123,255,0.24)]"
                    : "border-transparent text-white/70 hover:border-white/15 hover:bg-white/[0.07] hover:text-[#F4F7FC]"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
