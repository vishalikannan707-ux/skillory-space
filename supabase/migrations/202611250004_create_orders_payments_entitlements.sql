create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete restrict,
  provider text not null default 'razorpay',
  provider_order_id text unique,
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'refunded', 'cancelled')),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  discount_paise integer not null default 0 check (discount_paise >= 0),
  total_paise integer not null check (total_paise >= 0),
  currency text not null default 'INR',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_title text not null,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null default 1 check (quantity > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  provider_payment_id text unique,
  status text not null default 'initiated'
    check (status in ('initiated', 'captured', 'failed', 'refunded')),
  amount_paise integer not null check (amount_paise >= 0),
  currency text not null default 'INR',
  failure_reason text,
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  order_id uuid references public.orders(id) on delete set null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, product_id, order_id)
);

create table if not exists public.download_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  file_id uuid references public.product_files(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists orders_user_created_idx on public.orders(user_id, created_at desc);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists payments_order_idx on public.payments(order_id);
create index if not exists entitlements_user_idx on public.entitlements(user_id, product_id);
create index if not exists download_logs_user_idx on public.download_logs(user_id, created_at desc);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.entitlements enable row level security;
alter table public.download_logs enable row level security;

create policy "Customers can read own orders"
  on public.orders for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Customers can read own order items"
  on public.order_items for select
  using (
    exists (
      select 1 from public.orders
      where public.orders.id = order_items.order_id
        and (public.orders.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "Customers can read own payments"
  on public.payments for select
  using (
    exists (
      select 1 from public.orders
      where public.orders.id = payments.order_id
        and (public.orders.user_id = auth.uid() or public.is_admin())
    )
  );

create policy "Customers can read own entitlements"
  on public.entitlements for select
  using (auth.uid() = user_id or public.is_admin());

create policy "Customers can read own download logs"
  on public.download_logs for select
  using (auth.uid() = user_id or public.is_admin());

DROP POLICY IF EXISTS "Customers can create own orders" ON public.orders;
DROP POLICY IF EXISTS "Customers can create own order items" ON public.order_items;