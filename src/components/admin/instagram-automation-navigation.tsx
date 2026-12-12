import Link from "next/link";

const links = [
  { id: "overview", label: "Overview", href: "/admin/social/instagram" },
  { id: "reels", label: "My Reels", href: "/admin/social/instagram/reels" },
  { id: "comments", label: "Comments & Replies", href: "/admin/social/instagram/comments" },
  { id: "activity", label: "Activity Logs", href: "/admin/social/instagram/activity" },
  { id: "settings", label: "Settings", href: "/admin/social/instagram/settings" },
] as const;

export type InstagramAutomationSection = (typeof links)[number]["id"];

export function InstagramAutomationNavigation({
  active,
}: {
  active: InstagramAutomationSection;
}) {
  return (
    <nav
      aria-label="Instagram automation"
      className="mb-8 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.035] p-2 backdrop-blur-xl [scrollbar-width:thin] [scrollbar-color:rgba(184,243,107,0.45)_transparent]"
    >
      <ul className="flex min-w-max gap-1.5">
        {links.map((link) => {
          const current = active === link.id;
          return (
            <li key={link.id}>
              <Link
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B8F36B] ${
                  current
                    ? "border-[#B8F36B]/45 bg-[#B8F36B] text-[#101B35] shadow-[0_8px_22px_rgba(184,243,107,0.13)]"
                    : "border-transparent text-white/70 hover:border-white/15 hover:bg-white/[0.07] hover:text-[#F4F7FC]"
                }`}
              >
                {link.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
