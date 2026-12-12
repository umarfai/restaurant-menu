-- ============================================================
-- Supabase migration: home_stories
-- Stores curated homepage stories for the storefront.
-- ============================================================

create table if not exists public.home_stories (
  id          uuid        primary key default gen_random_uuid(),
  title       text        not null,
  subtitle    text        not null default '',
  image       text        not null default '',
  category    text        not null default 'Пиццы',
  is_active   boolean     not null default true,
  sort_order  int         not null default 0,
  created_at  timestamptz not null default now()
);

alter table public.home_stories enable row level security;

create policy "Home stories: public read"
  on public.home_stories for select
  using (is_active = true);

create policy "Home stories: admin write"
  on public.home_stories for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

insert into public.home_stories (title, subtitle, image, category, sort_order)
values
  ('Пицца дня', 'Томатная база, сыр и хрустящая корочка', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 'Пиццы', 1),
  ('Комбо-марафон', 'Соберите идеальный набор за минуту', 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=80', 'Комбо', 2),
  ('Снеки по вкусу', 'Лёгкие закуски и быстрые привычки', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80', 'Закуски', 3)
on conflict do nothing;
