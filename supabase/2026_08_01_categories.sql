-- ============================================================
-- Supabase migration: categories
-- Dynamic catalog sections managed from admin.
-- ============================================================

create table if not exists public.categories (
  id         serial      primary key,
  name       text        not null unique,
  slug       text        not null unique,
  sort_order int         not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;

drop policy if exists "Categories: public read" on public.categories;
drop policy if exists "Categories: admin write" on public.categories;

create policy "Categories: public read"
  on public.categories for select
  using (true);

create policy "Categories: admin write"
  on public.categories for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

insert into public.categories (name, slug, sort_order)
values
  ('Пиццы', 'pizzas', 1),
  ('Комбо', 'combo', 2),
  ('Закуски', 'snacks', 3),
  ('Напитки', 'drinks', 4),
  ('Десерты', 'desserts', 5)
on conflict (name) do nothing;
