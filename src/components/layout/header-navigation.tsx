"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { logout } from "@/lib/auth/logout";

const links = [
  { label: "Home", href: "/" },
  { label: "Explore", href: "/explore" },
  { label: "Products", href: "/store" },
  { label: "Resources", href: "/resources" },
  { label: "About", href: "/about" },
];

export type HeaderNavigationUser = {
  name: string;
  avatarUrl: string | null;
  role: "admin" | "customer" | null;
};

type HeaderNavigationProps = {
  user?: HeaderNavigationUser;
  accountUnavailable?: boolean;
};

function ProfileAvatar({
  name,
  avatarUrl,
}: Pick<HeaderNavigationUser, "name" | "avatarUrl">) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "U";
  const safeAvatarUrl =
    avatarUrl?.startsWith("https://") || avatarUrl?.startsWith("http://")
      ? avatarUrl
      : null;

  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-full border border-[#B8F36B]/35 bg-[#B8F36B] text-xs font-bold text-[#101B35]"
    >
      {safeAvatarUrl ? (
        // The user profile stores remote avatar URLs; Next Image would require host config.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={safeAvatarUrl} alt="" className="size-full object-cover" />
      ) : (
        initials
      )}
    </span>
  );
}

function AccountLinks({
  user,
  onNavigate,
}: {
  user: HeaderNavigationUser;
  onNavigate?: () => void;
}) {
  const linkClass =
    "rounded-lg px-3 py-2 text-sm font-semibold text-white/80 transition-colors hover:bg-white/[0.08] hover:text-[#B8F36B]";

  return (
    <div className="flex flex-col gap-1">
      {user.role === "admin" && (
        <Link href="/admin" onClick={onNavigate} className={linkClass}>
          Admin Dashboard
        </Link>
      )}
      {user.role === "customer" && (
        <Link href="/dashboard" onClick={onNavigate} className={linkClass}>
          Customer Dashboard
        </Link>
      )}
      <Link
        href="/dashboard/profile"
        onClick={onNavigate}
        className={linkClass}
      >
        My Customer Profile
      </Link>
      <Link href="/" onClick={onNavigate} className={linkClass}>
        Main Website
      </Link>
      <form action={logout} onSubmit={onNavigate}>
        <SubmitButton
          pendingLabel="Signing out..."
          className={`${linkClass} w-full text-left`}
        >
          Logout
        </SubmitButton>
      </form>
    </div>
  );
}

export function HeaderNavigation({
  user,
  accountUnavailable = false,
}: HeaderNavigationProps) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#101B35]/95 text-[#F4F7FC] shadow-[0_10px_30px_rgba(4,11,29,0.12)] backdrop-blur-2xl">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-[4.5rem] max-w-7xl items-center justify-between gap-5 px-5 sm:h-20 sm:px-8 lg:px-12"
      >
        <Logo />
        <div className="hidden items-center gap-5 xl:gap-7 lg:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="whitespace-nowrap text-[0.8rem] font-semibold text-white/70 transition-colors hover:text-[#B8F36B] xl:text-sm"
            >
              {link.label}
            </Link>
          ))}
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <details className="relative">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] p-1 pr-3 text-sm font-semibold text-white/90 transition hover:border-white/20 hover:bg-white/[0.08]">
                <ProfileAvatar name={user.name} avatarUrl={user.avatarUrl} />
                <span className="max-w-40 truncate">{user.name}</span>
              </summary>
              <div className="absolute right-0 z-10 mt-3 w-60 rounded-2xl border border-white/15 bg-[#172746]/95 p-2 text-[#F4F7FC] shadow-[0_20px_50px_rgba(3,10,28,0.4)] backdrop-blur-2xl">
                <AccountLinks user={user} />
              </div>
            </details>
          ) : accountUnavailable ? (
              <span role="status" className="text-sm text-white/60">
              Account status unavailable
            </span>
          ) : (
            <>
              <Link href="/login" className="text-sm font-semibold text-white/75 transition-colors hover:text-[#B8F36B]">
                Login
              </Link>
              <Button asChild>
                <Link href="/register">Get Started</Link>
              </Button>
            </>
          )}
        </div>
        <div className="flex items-center gap-3 lg:hidden">
          {user && (
            <ProfileAvatar name={user.name} avatarUrl={user.avatarUrl} />
          )}
          <button
            type="button"
            aria-label={open ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="grid size-11 place-items-center rounded-full border border-white/20 bg-white/[0.04] text-[#F4F7FC] transition hover:border-[#B8F36B]/65 hover:text-[#B8F36B]"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
      {open && (
        <div className="border-t border-white/10 bg-[#14213D]/98 px-5 py-5 shadow-[0_24px_40px_rgba(3,10,28,0.26)] backdrop-blur-2xl lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm font-semibold text-white/80 transition-colors hover:bg-white/[0.07] hover:text-[#B8F36B]"
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <div className="mt-3 flex items-center gap-3 border-t border-white/10 px-3 pt-4">
                  <ProfileAvatar name={user.name} avatarUrl={user.avatarUrl} />
                  <span className="truncate text-sm font-semibold text-white">
                    {user.name}
                  </span>
                </div>
                <div className="mt-2">
                  <AccountLinks
                    user={user}
                    onNavigate={() => setOpen(false)}
                  />
                </div>
              </>
            ) : accountUnavailable ? (
              <p role="status" className="mt-3 px-3 text-sm text-white/60">
                Account status unavailable
              </p>
            ) : (
              <div className="mt-3 flex gap-3">
                <Button variant="secondary" asChild>
                  <Link href="/login" onClick={() => setOpen(false)}>
                    Login
                  </Link>
                </Button>
                <Button asChild>
                  <Link href="/register" onClick={() => setOpen(false)}>
                    Get Started
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
