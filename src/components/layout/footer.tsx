import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const links = [
  ["Explore", "/explore"],
  ["Resources", "/resources"],
  ["Products", "/store"],
  ["FAQ", "/faq"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
] as const;

export function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-[#101B35] text-[#F4F7FC]">
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-48 h-96 w-96 rounded-full bg-[#397BFF]/15 blur-[100px]" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:px-8 sm:py-16 md:grid-cols-[1.1fr_0.9fr] lg:px-12">
        <div>
          <Logo />
          <p className="mt-5 max-w-md text-sm leading-7 text-[#B8C4D9]">
            Structured learning paths and practical digital resources for
            technology learners.
          </p>
          <Link
            href="/resources"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#B8F36B] transition-colors hover:text-[#D5FFA2]"
          >
            Find your next step <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm sm:grid-cols-3">
          {links.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="w-fit text-white/70 transition-colors hover:text-[#B8F36B] focus-visible:text-[#B8F36B]"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="relative border-t border-white/10">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-white/45 sm:px-8 lg:px-12">
          © 2026 Skillory Space
        </p>
      </div>
    </footer>
  );
}
