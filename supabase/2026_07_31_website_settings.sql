-- ============================================================
-- Supabase migration: website_settings
-- Stores global promo and delivery configuration managed from admin.
-- ============================================================

create table if not exists public.website_settings (
  setting_key  text        primary key,
  setting_value jsonb      not null default '{}'::jsonb,
  updated_at   timestamptz not null default now()
);

alter table public.website_settings enable row level security;

create policy "Website settings: public read"
  on public.website_settings for select
  using (true);

create policy "Website settings: admin write"
  on public.website_settings for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

insert into public.website_settings (setting_key, setting_value)
values
  (
    'promo',
    '{"title":"Соберите свой день вкусно","subtitle":"Промо-блок для главной страницы и акционных подборок.","image":"https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80"}'::jsonb
  ),
  (
    'delivery_zones',
    '{"zones":"Центр, Сити, Тверская, МКАД, Промзона"}'::jsonb
  ),
  (
    'site_settings',
    '{"siteName":"Dodo Pizza","phone":"+7 (800) 700-90-10","region":"Астана","address":"Астана, пр. Республики 12","deliveryLine":"60 минут или пицца бесплатно","siteTagline":"Горячая пицца за 60 минут или следующая бесплатно — обещаем!"}'::jsonb
  )
on conflict (setting_key) do nothing;
