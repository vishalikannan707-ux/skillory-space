import { Logo } from "@/components/brand/logo";
import { getUserRole } from "@/lib/auth/user-role";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import {
  HeaderNavigation,
  type HeaderNavigationUser,
} from "@/components/layout/header-navigation";

export async function Header() {
  if (!hasSupabaseConfig()) return <HeaderNavigation />;

  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) {
    if (userError.name === "AuthSessionMissingError") {
      return <HeaderNavigation />;
    }
    console.error("Could not load authenticated user for navigation", {
      code: userError.code ?? "unknown",
    });
    return <HeaderNavigation accountUnavailable />;
  }
  if (!user) return <HeaderNavigation />;

  const [roleResult, profileResult] = await Promise.all([
    getUserRole(supabase, user.id),
    supabase
      .from("profiles")
      .select("full_name,avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (
    roleResult.error ||
    (roleResult.data?.role !== "admin" &&
      roleResult.data?.role !== "customer")
  ) {
    console.error("Could not verify navigation account role", {
      code:
        roleResult.error?.code ??
        (roleResult.data ? "invalid_role" : "role_missing"),
    });
  }
  if (profileResult.error) {
    console.error("Could not load navigation profile", {
      code: profileResult.error.code ?? "unknown",
    });
  }

  const metadataName = user.user_metadata?.full_name;
  const name =
    profileResult.data?.full_name?.trim() ||
    (typeof metadataName === "string" ? metadataName.trim() : "") ||
    user.email ||
    "Account";
  const role =
    !roleResult.error && roleResult.data?.role === "customer"
      ? "customer"
      : !roleResult.error &&
          roleResult.data?.role === "admin" &&
          user.email_confirmed_at
        ? "admin"
        : null;

  const navigationUser: HeaderNavigationUser = {
    name,
    avatarUrl: profileResult.data?.avatar_url ?? null,
    role,
  };

  return <HeaderNavigation user={navigationUser} />;
}

export function HeaderFallback() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#101B35]/95 text-[#F4F7FC] backdrop-blur-2xl">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12"
      >
        <Logo />
        <span role="status" className="text-sm text-white/60">
          Checking account…
        </span>
      </nav>
    </header>
  );
}
