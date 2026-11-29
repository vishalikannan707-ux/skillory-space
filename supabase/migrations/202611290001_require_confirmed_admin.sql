create or replace function public.require_confirmed_admin_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role = 'admin' and not exists (
    select 1
    from auth.users
    where id = new.user_id
      and email_confirmed_at is not null
  ) then
    raise exception 'Administrator role requires a confirmed email address';
  end if;

  return new;
end;
$$;

drop trigger if exists require_confirmed_admin_email on public.user_roles;
create trigger require_confirmed_admin_email
  before insert or update of role, user_id on public.user_roles
  for each row execute function public.require_confirmed_admin_email();

revoke all on function public.require_confirmed_admin_email() from public, anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles
    join auth.users on auth.users.id = public.user_roles.user_id
    where public.user_roles.user_id = auth.uid()
      and public.user_roles.role = 'admin'
      and auth.users.email_confirmed_at is not null
  );
$$;

revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "Customers can read products with active entitlements"
  on public.products;
create policy "Customers can read products with active entitlements"
  on public.products for select
  using (
    exists (
      select 1
      from public.entitlements
      where public.entitlements.product_id = public.products.id
        and public.entitlements.user_id = auth.uid()
        and public.entitlements.revoked_at is null
    )
  );

drop policy if exists "Customers can read files for active entitlements"
  on public.product_files;
create policy "Customers can read files for active entitlements"
  on public.product_files for select
  using (
    exists (
      select 1
      from public.entitlements
      where public.entitlements.product_id = public.product_files.product_id
        and public.entitlements.user_id = auth.uid()
        and public.entitlements.revoked_at is null
    )
  );

create or replace function public.claim_free_product(p_product_slug text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  claiming_user_id uuid := auth.uid();
  claimed_product_id uuid;
  claimed_entitlement_id uuid;
begin
  if claiming_user_id is null or not exists (
    select 1
    from auth.users
    where id = claiming_user_id
      and email_confirmed_at is not null
  ) then
    raise exception 'A confirmed account is required to claim free products'
      using errcode = '42501';
  end if;

  select id
    into claimed_product_id
  from public.products
  where slug = p_product_slug
    and status = 'published'
    and is_free = true
  for share;

  if claimed_product_id is null then
    raise exception 'Published free product not found'
      using errcode = 'P0002';
  end if;

  perform pg_advisory_xact_lock(
    hashtextextended(claiming_user_id::text || ':' || claimed_product_id::text, 0)
  );

  select id
    into claimed_entitlement_id
  from public.entitlements
  where user_id = claiming_user_id
    and product_id = claimed_product_id
    and order_id is null
    and revoked_at is null
  order by granted_at desc
  limit 1;

  if claimed_entitlement_id is not null then
    return claimed_entitlement_id;
  end if;

  select id
    into claimed_entitlement_id
  from public.entitlements
  where user_id = claiming_user_id
    and product_id = claimed_product_id
    and order_id is null
  order by granted_at desc
  limit 1
  for update;

  if claimed_entitlement_id is not null then
    update public.entitlements
    set revoked_at = null, granted_at = now()
    where id = claimed_entitlement_id;
    return claimed_entitlement_id;
  end if;

  insert into public.entitlements (user_id, product_id)
  values (claiming_user_id, claimed_product_id)
  returning id into claimed_entitlement_id;

  return claimed_entitlement_id;
end;
$$;

revoke all on function public.claim_free_product(text) from public, anon, authenticated;
grant execute on function public.claim_free_product(text) to authenticated;
