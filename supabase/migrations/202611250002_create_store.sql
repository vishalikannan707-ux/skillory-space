create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  short_description text,
  description text,
  category_id uuid references public.categories(id) on delete set null,
  difficulty_level text not null default 'beginner'
    check (difficulty_level in ('beginner', 'intermediate', 'advanced')),
  learning_outcomes text[] not null default '{}',
  contents_included text[] not null default '{}',
  cover_image_url text,
  preview_image_urls text[] not null default '{}',
  price_inr integer not null default 0 check (price_inr >= 0),
  discount_percent integer not null default 0
    check (discount_percent >= 0 and discount_percent <= 100),
  is_free boolean not null default false,
  is_featured boolean not null default false,
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_files (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  name text not null,
  storage_path text not null,
  file_type text,
  file_size bigint,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists products_category_id_idx on public.products(category_id);
create index if not exists products_status_published_idx
  on public.products(status, published_at desc);
create index if not exists products_featured_idx
  on public.products(is_featured, published_at desc);
create index if not exists product_files_product_id_idx
  on public.product_files(product_id);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_files enable row level security;

create policy "Anyone can read active categories"
  on public.categories for select
  using (is_active = true);

create policy "Anyone can read published products"
  on public.products for select
  using (status = 'published');

create policy "Admins can manage categories"
  on public.categories for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can manage products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can manage product files"
  on public.product_files for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.categories (name, slug, description, sort_order)
values
  ('Python', 'python', 'Structured Python learning and practice.', 10),
  ('NumPy', 'numpy', 'Numerical computing fundamentals.', 20),
  ('Pandas', 'pandas', 'Data analysis and tabular data workflows.', 30),
  ('SQL', 'sql', 'Database querying and data skills.', 40),
  ('Mathematics for ML', 'mathematics-for-ml', 'Essential mathematics for machine learning.', 50),
  ('Machine Learning', 'machine-learning', 'Practical machine learning concepts.', 60),
  ('Data Science', 'data-science', 'Data science learning resources.', 70),
  ('DSA', 'dsa', 'Data structures and algorithms.', 80),
  ('Career and Internship', 'career-and-internship', 'Career and interview preparation.', 90),
  ('Templates and Workbooks', 'templates-and-workbooks', 'Reusable templates and guided workbooks.', 100)
on conflict (slug) do update
set
  name = excluded.name,
  description = excluded.description,
  sort_order = excluded.sort_order,
  updated_at = now();
