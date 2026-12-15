-- ============================================================
-- Актуальная схема живой БД (снимок, только документация)
-- Снято через Supabase MCP: 2026-12-13, обновлено 2026-12-15 (SEC-4, SEC-6, DES-2)
--
-- НЕ ЗАПУСКАТЬ. Файл описывает, что есть в базе сейчас.
-- Изменения БД — только новыми файлами supabase/YYYY_MM_DD_название.sql,
-- после миграции обновить этот файл.
--
-- Политики без "to ..." действуют для всех ролей (public).
-- Storage: bucket products (DES-2). Представлений нет.
-- ============================================================


-- ── profiles ───────────────────────────────────────────────
create table public.profiles (
  id         uuid        primary key references auth.users(id) on delete cascade,
  full_name  text        not null default '',
  role       text        not null default 'user' check (role in ('user', 'admin')),
  avatar_url text,
  created_at timestamptz not null default now(),
  phone      text        not null default ''
               constraint profiles_phone_format check (phone = '' or phone ~ '^\+7[0-9]{10}$'),
  address    text        not null default ''
               constraint profiles_address_length check (length(address) <= 500)
);
alter table public.profiles enable row level security;

create policy "Profiles viewable by owner" on public.profiles
  for select using (auth.uid() = id);
create policy "Profiles insertable by auth" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Profiles updatable by owner" on public.profiles
  for update using (auth.uid() = id);
create policy "Profiles viewable by admin" on public.profiles
  for select using (public.is_admin());


-- ── categories ─────────────────────────────────────────────
create table public.categories (
  id         serial      primary key,
  name       text        not null unique,
  slug       text        not null unique,
  sort_order integer     not null default 0,
  created_at timestamptz not null default now()
);
alter table public.categories enable row level security;

create policy "Categories: public read" on public.categories
  for select using (true);
create policy "Categories: admin write" on public.categories
  for all
  using (public.is_admin())
  with check (public.is_admin());


-- ── products ───────────────────────────────────────────────
create table public.products (
  id          uuid        primary key default gen_random_uuid(),
  name        text        not null,
  description text        not null default '',
  price       integer     not null check (price >= 0),   -- тенге (ORD-3)
  category    text        not null default '',   -- имя категории (не FK)
  brand       text        not null default '',
  image_url   text        not null default '',
  stock       integer     not null default 0 check (stock >= 0),
  rating      numeric     not null default 0 check (rating >= 0 and rating <= 5),
  created_at  timestamptz not null default now(),
  badge       text        check (badge in ('хит', 'новинка', 'обновили', 'выгодно')),
  is_active   boolean     not null default true
);
create unique index products_name_category_unique on public.products (name, category);
alter table public.products enable row level security;

create policy "Products viewable by everyone" on public.products
  for select using (is_active = true or public.is_admin());
create policy "Products manageable by admin" on public.products
  for all
  using (public.is_admin())
  with check (public.is_admin());


-- ── home_stories ───────────────────────────────────────────
create table public.home_stories (
  id         uuid        primary key default gen_random_uuid(),
  title      text        not null,
  subtitle   text        not null default '',
  image      text        not null default '',
  category   text        not null default 'Пиццы',
  is_active  boolean     not null default true,
  sort_order integer     not null default 0,
  created_at timestamptz not null default now()
);
alter table public.home_stories enable row level security;

create policy "Home stories: public read" on public.home_stories
  for select using (is_active = true);
create policy "Home stories: admin write" on public.home_stories
  for all
  using (public.is_admin())
  with check (public.is_admin());


-- ── website_settings ───────────────────────────────────────
create table public.website_settings (
  setting_key   text        primary key,
  setting_value jsonb       not null default '{}'::jsonb,
  updated_at    timestamptz not null default now()
);
alter table public.website_settings enable row level security;

create policy "Website settings: public read" on public.website_settings
  for select using (true);
create policy "Website settings: admin write" on public.website_settings
  for all
  using (public.is_admin())
  with check (public.is_admin());


-- ── carts ──────────────────────────────────────────────────
-- Корзина хранится одним jsonb-массивом, таблицы cart_items нет.
create table public.carts (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null unique references auth.users(id) on delete cascade,
  items      jsonb       not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.carts enable row level security;

create policy "Cart viewable by owner" on public.carts
  for select using (auth.uid() = user_id);
create policy "Cart modifiable by owner" on public.carts
  for all using (auth.uid() = user_id);


-- ── wishlist ───────────────────────────────────────────────
create table public.wishlist (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  product_id uuid        not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);
alter table public.wishlist enable row level security;

create policy "Wishlist viewable by owner" on public.wishlist
  for select using (auth.uid() = user_id);
create policy "Wishlist modifiable by owner" on public.wishlist
  for all using (auth.uid() = user_id);

create index wishlist_product_id_idx on public.wishlist (product_id);


-- ── orders ─────────────────────────────────────────────────
-- Состав заказа — jsonb-массив [{product_id, name, price, quantity}],
-- таблицы order_items нет.
create table public.orders (
  id             uuid        primary key default gen_random_uuid(),
  user_id        uuid        not null references auth.users(id) on delete cascade,
  items          jsonb       not null default '[]'::jsonb,
  total          integer     not null check (total >= 0),   -- тенге (ORD-3)
  status         text        not null default 'pending'
                   check (status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
  address        text        not null default '',
  payment_method text        not null default 'card',
  created_at     timestamptz not null default now(),
  phone          text        not null default '',
  delivery_time  timestamptz,                       -- null = как можно скорее (ORD-2)
  comment        text        not null default ''
                   constraint orders_comment_length check (length(comment) <= 500)
);
alter table public.orders enable row level security;

create policy "Orders viewable by owner" on public.orders
  for select using (auth.uid() = user_id);
create policy "Orders viewable by admin" on public.orders
  for select
  using (public.is_admin());
create policy "Orders updatable by admin" on public.orders
  for update
  using (public.is_admin())
  with check (public.is_admin());

create index orders_user_id_idx on public.orders (user_id);

-- Права: у anon и authenticated нет insert/delete; authenticated — update только колонки status
-- (grant update (status) on public.orders to authenticated), фактически — только админ (SEC-6).
-- Создание — только через RPC create_order (SEC-3), отмена — через RPC cancel_order.


-- ============================================================
-- Функции
-- ============================================================

-- Создаёт профиль при регистрации (триггер на auth.users).
-- EXECUTE: только postgres, service_role (SEC-7).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Запрещает менять role всем, кроме админов (SEC-1); на insert — только role = 'user' (SEC-6).
-- EXECUTE: только postgres, service_role (SEC-7).
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' and new.role is distinct from 'user' then
      raise exception 'Нельзя менять роль пользователя';
    elsif tg_op = 'UPDATE' and new.role is distinct from old.role then
      raise exception 'Нельзя менять роль пользователя';
    end if;
  end if;
  return new;
end;
$$;

-- Текущий пользователь — админ? Используется во всех админ-политиках (SEC-4).
-- EXECUTE: anon, authenticated (PUBLIC отозван).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- Отмена своего заказа в статусе pending (ORD-1).
-- EXECUTE: authenticated (PUBLIC отозван).
create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  update public.orders
     set status = 'cancelled'
   where id = p_order_id
     and user_id = auth.uid()
     and status = 'pending';

  if not found then
    raise exception 'Заказ нельзя отменить';
  end if;
end;
$$;

-- Создание заказа: цены и сумма из products (SEC-3); телефон, время, комментарий (ORD-2).
-- EXECUTE: authenticated (PUBLIC и anon отозваны).
create or replace function public.create_order(
  p_items          jsonb,
  p_address        text,
  p_payment_method text,
  p_phone          text,
  p_delivery_time  timestamptz default null,
  p_comment        text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id  uuid := auth.uid();
  v_items    jsonb;
  v_total    numeric;
  v_count    int;
  v_order_id uuid;
begin
  if v_user_id is null then
    raise exception 'Нужно войти в аккаунт';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Корзина пуста';
  end if;

  if jsonb_array_length(p_items) > 50 then
    raise exception 'Слишком много позиций в заказе';
  end if;

  if p_payment_method is null or p_payment_method not in ('card', 'cash') then
    raise exception 'Неверный способ оплаты';
  end if;

  if p_address is null or length(trim(p_address)) < 5 or length(p_address) > 500 then
    raise exception 'Укажите адрес доставки';
  end if;

  if p_phone is null or p_phone !~ '^\+7[0-9]{10}$' then
    raise exception 'Укажите телефон в формате +7XXXXXXXXXX';
  end if;

  -- Ко времени: не раньше чем через 30 минут и не позже чем через 2 суток
  if p_delivery_time is not null
     and (p_delivery_time < now() + interval '30 minutes'
          or p_delivery_time > now() + interval '2 days') then
    raise exception 'Выберите другое время доставки';
  end if;

  if p_comment is not null and length(p_comment) > 500 then
    raise exception 'Комментарий слишком длинный';
  end if;

  -- Проверка каждой позиции: целое количество от 1 до 99
  if exists (
    select 1
      from jsonb_array_elements(p_items) e
     where jsonb_typeof(e->'quantity') <> 'number'
        or (e->>'quantity')::numeric <> trunc((e->>'quantity')::numeric)
        or (e->>'quantity')::numeric < 1
        or (e->>'quantity')::numeric > 99
        or coalesce(e->>'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  ) then
    raise exception 'Неверное количество или товар';
  end if;

  -- Одинаковые товары складываем, цены и названия берём из products
  with req as (
    select (e->>'product_id')::uuid    as product_id,
           sum((e->>'quantity')::int)  as quantity
      from jsonb_array_elements(p_items) e
     group by 1
  ),
  priced as (
    select p.id, p.name, p.price, r.quantity
      from req r
      join public.products p on p.id = r.product_id and p.is_active
  )
  select jsonb_agg(jsonb_build_object(
           'product_id', id,
           'name',       name,
           'price',      price,
           'quantity',   quantity
         ) order by name),
         coalesce(sum(price * quantity), 0),
         count(*)
    into v_items, v_total, v_count
    from priced;

  if v_count <> (select count(distinct (e->>'product_id')::uuid) from jsonb_array_elements(p_items) e) then
    raise exception 'Некоторые товары недоступны для заказа';
  end if;

  insert into public.orders
    (user_id, items, total, status, address, payment_method, phone, delivery_time, comment)
  values
    (v_user_id, v_items, v_total, 'pending', trim(p_address), p_payment_method,
     p_phone, p_delivery_time, trim(coalesce(p_comment, '')))
  returning id into v_order_id;

  return v_order_id;
end;
$$;

-- Служебная функция Supabase: включает RLS на новых таблицах public.
-- Используется event trigger "ensure_rls" (ddl_command_end).
-- EXECUTE: только postgres, service_role (SEC-7).
create or replace function public.rls_auto_enable()
returns event_trigger
language plpgsql
security definer
set search_path to 'pg_catalog'
as $$
declare
  cmd record;
begin
  for cmd in
    select *
    from pg_event_trigger_ddl_commands()
    where command_tag in ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      and object_type in ('table', 'partitioned table')
  loop
    if cmd.schema_name is not null and cmd.schema_name in ('public')
       and cmd.schema_name not in ('pg_catalog', 'information_schema')
       and cmd.schema_name not like 'pg_toast%'
       and cmd.schema_name not like 'pg_temp%' then
      begin
        execute format('alter table if exists %s enable row level security', cmd.object_identity);
        raise log 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      exception
        when others then
          raise log 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      end;
    else
      raise log 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
    end if;
  end loop;
end;
$$;


-- ============================================================
-- Storage
-- ============================================================

-- Фото товаров, stories и промо (папки products/, stories/, promo/).
-- Публичное чтение по ссылке, запись — только админ.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('products', 'products', true, 2097152, array['image/webp', 'image/jpeg', 'image/png']);

create policy "Product images: admin select" on storage.objects
  for select to authenticated
  using (bucket_id = 'products' and public.is_admin());
create policy "Product images: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());
create policy "Product images: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'products' and public.is_admin())
  with check (bucket_id = 'products' and public.is_admin());
create policy "Product images: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());


-- ============================================================
-- Триггеры
-- ============================================================

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create trigger protect_profile_role
  before insert or update on public.profiles
  for each row execute function public.prevent_role_change();

create event trigger ensure_rls
  on ddl_command_end
  execute function public.rls_auto_enable();
