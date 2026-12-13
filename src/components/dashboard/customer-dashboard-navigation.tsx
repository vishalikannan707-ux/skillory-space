import Link from "next/link";

const sections = [
  { id: "overview", label: "Overview", href: "/dashboard" },
  { id: "library", label: "My library", href: "/dashboard/library" },
  { id: "downloads", label: "Downloads", href: "/dashboard/downloads" },
  { id: "orders", label: "Orders", href: "/dashboard/orders" },
  { id: "profile", label: "Profile", href: "/dashboard/profile" },
] as const;

type CustomerDashboardNavigationProps = {
  active: (typeof sections)[number]["id"];
};

export function CustomerDashboardNavigation({ active }: CustomerDashboardNavigationProps) {
  return (
    <nav aria-label="Customer dashboard" className="mt-8 overflow-x-auto border-b border-white/10 pb-3 [scrollbar-width:thin] [scrollbar-color:rgba(184,243,107,0.45)_transparent]">
      <ul className="flex min-w-max gap-2">
        {sections.map((section) => {
          const selected = active === section.id;
          return (
            <li key={section.id}>
              <Link
                href={section.href}
                aria-current={selected ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B8F36B] ${
                  selected
                    ? "border-[#B8F36B]/70 border-b-2 bg-[#397BFF] text-[#F4F7FC] shadow-[0_8px_24px_rgba(57,123,255,0.24)]"
                    : "border-white/10 bg-white/[0.035] text-white/70 hover:border-white/25 hover:bg-white/[0.08] hover:text-[#F4F7FC]"
                }`}
              >
                {section.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
