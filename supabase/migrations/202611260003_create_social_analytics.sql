create table if not exists public.social_metric_snapshots (
  id uuid primary key default gen_random_uuid(),
  social_account_id uuid not null references public.social_accounts(id) on delete cascade,
  provider text not null check (provider in ('instagram', 'youtube')),
  snapshot_date date not null,
  source text not null
    check (source in ('meta_graph_api', 'youtube_analytics_api', 'youtube_data_api')),
  metrics jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (social_account_id, snapshot_date)
);

create table if not exists public.social_sync_runs (
  id uuid primary key default gen_random_uuid(),
  social_account_id uuid references public.social_accounts(id) on delete set null,
  provider text not null check (provider in ('instagram', 'youtube')),
  source text not null
    check (source in ('meta_graph_api', 'youtube_analytics_api', 'youtube_data_api')),
  status text not null default 'running'
    check (status in ('running', 'succeeded', 'failed')),
  records_written integer not null default 0,
  error_code text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists social_metric_provider_date_idx
  on public.social_metric_snapshots(provider, snapshot_date desc);
create index if not exists social_sync_provider_started_idx
  on public.social_sync_runs(provider, started_at desc);

alter table public.social_metric_snapshots enable row level security;
alter table public.social_sync_runs enable row level security;

create policy "Admins can manage social metric snapshots"
  on public.social_metric_snapshots for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can read social sync runs"
  on public.social_sync_runs for select
  using (public.is_admin());
