-- ============================================================
-- УСТАРЕЛ. НЕ ЗАПУСКАТЬ: удаляет таблицы и не совпадает с живой БД.
-- Актуальная схема: supabase/schema_current.sql
-- ============================================================

-- ============================================================
-- Supabase schema — Dodo Pizza shop
-- Безопасно перезапускать: удаляет старое перед созданием
-- ============================================================

-- ── Удаляем старые таблицы (porядок важен для FK) ──────────
drop table if exists public.order_items cascade;
drop table if exists public.orders      cascade;
drop table if exists public.cart_items  cascade;
drop table if exists public.carts       cascade;
drop table if exists public.wishlist    cascade;
drop table if exists public.products    cascade;
drop table if exists public.categories  cascade;
drop table if exists public.profiles    cascade;
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- ── 1. Профили ─────────────────────────────────────────────
create table public.profiles (
  id         uuid references auth.users on delete cascade primary key,
  full_name  text        not null default '',
  role       text        not null default 'user'
               check (role in ('user', 'admin')),
  avatar_url text,
  phone      text,
  address    text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Profiles: owner can read"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Profiles: owner can update"
  on public.profiles for update
  using (auth.uid() = id);

-- Триггер: создаём профиль при регистрации
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'user'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ── 2. Категории ───────────────────────────────────────────
create table public.categories (
  id         serial      primary key,
  name       text        not null unique,
  slug       text        not null unique,
  sort_order int         not null default 0,
  created_at timestamptz not null default now()
);

alter table public.categories enable row level security;
create policy "Categories: public read" on public.categories
  for select using (true);

insert into public.categories (name, slug, sort_order) values
  ('Пиццы',   'pizza',    1),
  ('Комбо',   'combo',    2),
  ('Закуски', 'snacks',   3),
  ('Напитки', 'drinks',   4),
  ('Десерты', 'desserts', 5),
  ('Соусы',   'sauces',   6);

-- ── 3. Продукты ────────────────────────────────────────────
create table public.products (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  description text        not null default '',
  price       int         not null check (price > 0),   -- в копейках / тиынах
  category    text        not null,
  brand       text        not null default 'Dodo',
  image_url   text        not null default '',
  stock       int         not null default 100 check (stock >= 0),
  rating      numeric(3,2)not null default 4.5 check (rating between 0 and 5),
  badge       text        check (badge in ('хит','новинка','обновили','выгодно')),
  is_active   boolean     not null default true,
  created_at  timestamptz not null default now()
);

alter table public.products enable row level security;

create policy "Products: public read" on public.products
  for select using (is_active = true);

create policy "Products: admin write" on public.products
  for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

-- Демо-данные пиццы
insert into public.products (name, description, price, category, image_url, rating, badge) values
  ('Маргарита', 'Томатный соус, моцарелла, свежий базилик', 89000, 'Пиццы',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/Pizza/ru-RU/b750f576-4a83-4555-b454-8f45e60fd9c0.jpg', 4.7, 'хит'),
  ('Пепперони', 'Острая пепперони, моцарелла, томатный соус', 99000, 'Пиццы',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/Pizza/ru-RU/e1920fe8-c912-4b13-b6c3-6f6a9cfc22c8.jpg', 4.9, 'хит'),
  ('Четыре сыра', 'Моцарелла, пармезан, чеддер, дор-блю', 109000, 'Пиццы',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/Pizza/ru-RU/f035865d-0879-4394-9397-09eb49d8c0e4.jpg', 4.8, NULL),
  ('Гавайская', 'Курица, ананас, моцарелла, томатный соус', 95000, 'Пиццы',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/Pizza/ru-RU/8ae3a380-ce5b-453d-a60b-0b756c0d3f87.jpg', 4.5, NULL),
  ('Додо Mix', 'Три разных вкуса в одной пицце', 119000, 'Комбо',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/ru-RU/1fbbdf1a-5600-4dd2-b0da-3a40ca3e54b8.jpg', 4.6, 'новинка'),
  ('Картофель дольками', 'Хрустящий картофель с розмарином и чесночным соусом', 35000, 'Закуски',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/ru-RU/dc41a265-f0b1-4e05-8fe8-1f8b7e71e4b3.jpg', 4.4, NULL),
  ('Кола 0.5', 'Coca-Cola 500 мл', 18000, 'Напитки',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/ru-RU/cad7c2ee-d328-408e-9f4d-cac17abf23af.jpg', 4.2, NULL),
  ('Чизкейк NY', 'Классический нью-йоркский чизкейк со смородиной', 45000, 'Десерты',
   'https://dodopizza-a.akamaihd.net/static/Img/Products/ru-RU/8a63c57a-f9e1-447d-8be5-c5ed7ab2de85.jpg', 4.8, 'выгодно');

-- ── 4. Stories для главной страницы ───────────────────────
create table public.home_stories (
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

create policy "Home stories: public read" on public.home_stories
  for select using (is_active = true);

create policy "Home stories: admin write" on public.home_stories
  for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

insert into public.home_stories (title, subtitle, image, category, sort_order) values
  ('Пицца дня', 'Томатная база, сыр и хрустящая корочка', 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80', 'Пиццы', 1),
  ('Комбо-марафон', 'Соберите идеальный набор за минуту', 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=80', 'Комбо', 2),
  ('Снеки по вкусу', 'Лёгкие закуски и быстрые привычки', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80', 'Закуски', 3);

-- ── 5. Website settings (promo, delivery zones) ───────────
create table public.website_settings (
  setting_key text primary key,
  setting_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.website_settings enable row level security;

create policy "Website settings: public read" on public.website_settings
  for select using (true);

create policy "Website settings: admin write" on public.website_settings
  for all using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'admin'
    )
  );

insert into public.website_settings (setting_key, setting_value) values
  ('promo', '{"title":"Соберите свой день вкусно","subtitle":"Промо-блок для главной страницы и акционных подборок.","image":"https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80"}'::jsonb),
  ('delivery_zones', '{"zones":"Центр, Сити, Тверская, МКАД, Промзона"}'::jsonb),
  ('site_settings', '{"siteName":"Dodo Pizza","phone":"+7 (800) 700-90-10","region":"Астана","address":"Астана, пр. Республики 12","deliveryLine":"60 минут или пицца бесплатно","siteTagline":"Горячая пицца за 60 минут или следующая бесплатно — обещаем!"}'::jsonb);

-- ── 6. Корзины ─────────────────────────────────────────────
create table public.carts (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users on delete cascade unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id         uuid        primary key default gen_random_uuid(),
  cart_id    uuid        not null references public.carts on delete cascade,
  product_id uuid        not null references public.products on delete cascade,
  quantity   int         not null default 1 check (quantity > 0),
  size       text        check (size in ('маленькая','стандартная','большая')),
  created_at timestamptz not null default now(),
  unique (cart_id, product_id, size)
);

alter table public.carts      enable row level security;
alter table public.cart_items enable row level security;

create policy "Carts: owner access" on public.carts
  for all using (auth.uid() = user_id);

create policy "Cart items: owner access" on public.cart_items
  for all using (
    exists (select 1 from public.carts where id = cart_id and user_id = auth.uid())
  );

-- ── 5. Избранное (wishlist) ────────────────────────────────
create table public.wishlist (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users on delete cascade,
  product_id uuid        not null references public.products on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

alter table public.wishlist enable row level security;

create policy "Wishlist: owner access" on public.wishlist
  for all using (auth.uid() = user_id);

-- ── 6. Заказы ──────────────────────────────────────────────
create table public.orders (
  id            uuid        primary key default gen_random_uuid(),
  user_id       uuid        references auth.users on delete set null,
  status        text        not null default 'new'
                  check (status in ('new','confirmed','cooking','delivery','delivered','cancelled')),
  total         int         not null check (total > 0),
  delivery_addr text        not null default '',
  phone         text        not null default '',
  notes         text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table public.order_items (
  id         uuid        primary key default gen_random_uuid(),
  order_id   uuid        not null references public.orders on delete cascade,
  product_id uuid        references public.products on delete set null,
  name       text        not null,
  price      int         not null,
  quantity   int         not null check (quantity > 0),
  size       text,
  created_at timestamptz not null default now()
);

alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

create policy "Orders: owner read" on public.orders
  for select using (auth.uid() = user_id);

create policy "Orders: owner insert" on public.orders
  for insert with check (auth.uid() = user_id);

create policy "Orders: admin all" on public.orders
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

create policy "Order items: owner read" on public.order_items
  for select using (
    exists (select 1 from public.orders where id = order_id and user_id = auth.uid())
  );

create policy "Order items: owner insert" on public.order_items
  for insert with check (
    exists (select 1 from public.orders where id = order_id and user_id = auth.uid())
  );

create policy "Order items: admin all" on public.order_items
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
