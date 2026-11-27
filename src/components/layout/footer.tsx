import { Logo } from "@/components/brand/logo";
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-burgundy/10 bg-ivory">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto] lg:px-12">
        <div>
          <Logo />
          <p className="mt-5 max-w-md text-sm leading-7 text-muted">
            Structured learning paths and practical digital resources for
            technology learners.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm">
          <Link href="/explore" className="hover:text-burgundy">Explore</Link>
          <Link href="/faq" className="hover:text-burgundy">FAQ</Link>
          <Link href="/store" className="hover:text-burgundy">Store</Link>
          <Link href="/contact" className="hover:text-burgundy">Contact</Link>
          <Link href="/privacy" className="hover:text-burgundy">Privacy</Link>
          <Link href="/terms" className="hover:text-burgundy">Terms</Link>
        </div>
      </div>
      <div className="border-t border-burgundy/10">
        <p className="mx-auto max-w-7xl px-5 py-5 text-xs text-muted sm:px-8 lg:px-12">
          © 2026 Skillory Space
        </p>
      </div>
    </footer>
  );
}
