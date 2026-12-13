import Link from "next/link";
import { Card } from "@/components/ui/card";
import { createAdminClient, hasSupabaseAdminConfig } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/admin/require-admin";

type AdminUsersPageProps = {
  searchParams: Promise<{ page?: string }>;
};

const PAGE_SIZE = 25;

export const instant = false;

export default async function AdminUsersPage({
  searchParams,
}: AdminUsersPageProps) {
  await requireAdmin();

  if (!hasSupabaseAdminConfig()) {
    return (
      <section>
        <h1 className="editorial-heading text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Users</h1>
        <p role="alert" className="mt-6 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
          User directory is unavailable because server-side admin access is not configured.
        </p>
      </section>
    );
  }

  const query = await searchParams;
  const parsedPage = Number.parseInt(query.page ?? "1", 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.listUsers({
    page,
    perPage: PAGE_SIZE,
  });

  let roles: { user_id: string; role: string }[] = [];
  let rolesError: string | null = null;
  if (!error && data.users.length) {
    const result = await admin
      .from("user_roles")
      .select("user_id,role")
      .in("user_id", data.users.map((user) => user.id));
    if (result.error) {
      rolesError = result.error.code ?? "unknown";
    } else {
      roles = result.data ?? [];
    }
  }

  if (error || rolesError) {
    console.error("Could not load admin user directory", {
      code: error?.name ?? rolesError ?? "unknown",
    });
  }

  const roleByUserId = new Map(roles.map((role) => [role.user_id, role.role]));
  const users = error ? [] : data.users;

  return (
    <section>
      <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#B8F36B]">
        Administration
      </p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">Users</h1>
      <p className="mt-4 text-sm leading-7 text-[#B8C4D9]">
        Read-only account directory. Role changes remain a separate, verified administrative operation.
      </p>
      {error || rolesError ? (
        <p role="alert" className="mt-8 rounded-xl border border-[#397BFF]/35 bg-[#397BFF]/[0.08] p-4 text-sm leading-6 text-[#F4F7FC]">
          Users could not be loaded. Check server-side Supabase admin configuration and try again.
        </p>
      ) : users.length === 0 ? (
        <Card className="mt-8 border-dashed p-8 text-center">
          <p className="font-bold text-[#F4F7FC]">No accounts found on this page</p>
        </Card>
      ) : (
        <div className="mt-8 space-y-4">
          {users.map((user) => {
            const role = roleByUserId.get(user.id) ?? "no role";
            const confirmed = Boolean(user.email_confirmed_at);

            return (
              <Card key={user.id} className="p-5">
                <p className="break-all font-bold text-[#F4F7FC]">{user.email ?? "No email address"}</p>
                <p className="mt-2 font-mono text-xs text-[#B8C4D9]">{user.id}</p>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[#B8C4D9]">
                  <span>{confirmed ? "Email confirmed" : "Email unconfirmed"}</span>
                  <span>
                    Role: {role === "admin" && !confirmed ? "admin flag (access blocked)" : role}
                  </span>
                  <span>Created {new Date(user.created_at).toLocaleDateString()}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <nav aria-label="User directory pages" className="mt-8 flex justify-between">
        {page > 1 ? (
          <Link href={`/admin/users?page=${page - 1}`} className="font-bold text-[#B8F36B]">
            Previous
          </Link>
        ) : <span />}
        {users.length === PAGE_SIZE && (
          <Link href={`/admin/users?page=${page + 1}`} className="font-bold text-[#B8F36B]">
            Next
          </Link>
        )}
      </nav>
    </section>
  );
}
