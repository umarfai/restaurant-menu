-- ============================================================
-- Актуальная схема живой БД (снимок, только документация)
-- Снято через Supabase MCP: 2026-12-13, обновлено 2026-12-17 (SEC-4, SEC-6, DES-2, UX-3, ADM-3), 2026-12-20 (SEC-8)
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
  full_name  text        not null default ''
               constraint profiles_full_name_length check (length(full_name) <= 100),
  role       text        not null default 'user' check (role in ('user', 'admin')),
  avatar_url text
               constraint profiles_avatar_url_length check (avatar_url is null or length(avatar_url) <= 500),
  created_at timestamptz not null default now(),
  phone      text        not null default ''
               constraint profiles_phone_format check (phone = '' or phone ~ '^\+7[0-9]{10}$'),
  address    text        not null default ''
               constraint profiles_address_length check (length(address) <= 500),
  is_blocked boolean     not null default false   -- блокировка (ADM-3): нельзя создавать заказы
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


-- ── product_options ────────────────────────────────────────
-- Опции товара (UX-3): размер (множитель цены), тесто, добавки (доплата).
create table public.product_options (
  id          text        primary key,                 -- код опции: size-large, dough-thin, addon-beef
  kind        text        not null check (kind in ('size', 'dough', 'addon')),
  name        text        not null,
  note        text        not null default '',          -- подсказка: "30 см"
  price       integer     not null default 0 check (price >= 0),           -- доплата, тенге
  multiplier  numeric(4,2) not null default 1 check (multiplier > 0),     -- только для размера
  category    text        not null default 'Пиццы',     -- к товарам какой категории относится
  is_default  boolean     not null default false,       -- выбрана по умолчанию (размер, тесто)
  is_active   boolean     not null default true,
  sort_order  integer     not null default 0,
  created_at  timestamptz not null default now()
);
alter table public.product_options enable row level security;

create policy "Product options: public read" on public.product_options
  for select using (is_active = true or public.is_admin());
create policy "Product options: admin write" on public.product_options
  for all
  using (public.is_admin())
  with check (public.is_admin());


-- ── carts ──────────────────────────────────────────────────
-- Корзина хранится одним jsonb-массивом, таблицы cart_items нет.
create table public.carts (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null unique references auth.users(id) on delete cascade,
  items      jsonb       not null default '[]'::jsonb
               constraint carts_items_size check (pg_column_size(items) <= 65536),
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
-- Состав заказа — jsonb-массив [{product_id, name, price, quantity, options?: text[]}],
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
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 100))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Запрещает менять role и is_blocked всем, кроме админов (SEC-1, ADM-3);
-- на insert — только role = 'user' и is_blocked = false (SEC-6).
-- EXECUTE: только postgres, service_role (SEC-7).
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' and (new.role is distinct from 'user' or new.is_blocked) then
      raise exception 'Нельзя менять роль или блокировку пользователя';
    elsif tg_op = 'UPDATE' and (new.role is distinct from old.role
                                or new.is_blocked is distinct from old.is_blocked) then
      raise exception 'Нельзя менять роль или блокировку пользователя';
    end if;
  end if;
  return new;
end;
$$;

-- Заблокированный не может создать заказ (ADM-3). Триггер на orders.
-- EXECUTE: только postgres, service_role.
create or replace function public.prevent_blocked_order()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if exists (select 1 from public.profiles where id = new.user_id and is_blocked) then
    raise exception 'Аккаунт заблокирован, оформить заказ нельзя';
  end if;
  return new;
end;
$$;

-- Список пользователей для админки, email из auth.users (ADM-3). Не админ — ошибка.
-- EXECUTE: authenticated (PUBLIC и anon отозваны).
create or replace function public.admin_list_users()
returns table (
  id uuid, email text, full_name text, phone text, role text,
  is_blocked boolean, created_at timestamptz, orders_count bigint
)
language plpgsql
stable
security definer
set search_path to 'public'
as $$
begin
  if not public.is_admin() then
    raise exception 'Недостаточно прав';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.phone, p.role, p.is_blocked, p.created_at,
           (select count(*) from public.orders o where o.user_id = p.id)
      from public.profiles p
      left join auth.users u on u.id = p.id
     order by p.created_at desc;
end;
$$;

-- Смена роли и/или блокировки (ADM-3). null = не менять. Только админ, себя — нельзя.
-- EXECUTE: authenticated (PUBLIC и anon отозваны).
create or replace function public.admin_update_user(
  p_user_id uuid, p_role text default null, p_is_blocked boolean default null
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if not public.is_admin() then
    raise exception 'Недостаточно прав';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Нельзя менять свою роль или блокировать себя';
  end if;
  if p_role is not null and p_role not in ('user', 'admin') then
    raise exception 'Неверная роль';
  end if;
  update public.profiles
     set role = coalesce(p_role, role), is_blocked = coalesce(p_is_blocked, is_blocked)
   where id = p_user_id;
  if not found then
    raise exception 'Пользователь не найден';
  end if;
end;
$$;

-- Аналитика для админки (ADM-4): выручка, заказы, средний чек, отмены и топ-5 за
-- сегодня / 7 / 30 дней, заказы по дням за 30 дней. Дни — по Asia/Almaty, отменённые
-- не входят в выручку. Не админ — ошибка. EXECUTE: authenticated (PUBLIC и anon отозваны).
create or replace function public.admin_analytics()
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_tz     constant text := 'Asia/Almaty';
  v_today  date := (now() at time zone v_tz)::date;
  v_from   timestamptz := (v_today - 29)::timestamp at time zone v_tz;
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Недостаточно прав';
  end if;

  with o as (
    select (created_at at time zone v_tz)::date as day, status, total, items
      from public.orders
     where created_at >= v_from
  ),
  periods (key, since) as (
    values ('day', v_today), ('week', v_today - 6), ('month', v_today - 29)
  ),
  lines as (
    select p.key,
           i->>'product_id'                                              as product_id,
           i->>'name'                                                    as name,
           coalesce((i->>'quantity')::int, 0)                            as quantity,
           coalesce((i->>'price')::int, 0) * coalesce((i->>'quantity')::int, 0) as revenue
      from periods p
      join o on o.day >= p.since and o.status <> 'cancelled'
      cross join lateral jsonb_array_elements(o.items) i
  ),
  top as (
    select key, product_id, min(name) as name, sum(quantity) as quantity, sum(revenue) as revenue,
           row_number() over (partition by key order by sum(quantity) desc, sum(revenue) desc) as rn
      from lines
     group by key, product_id
  ),
  stats as (
    select p.key,
           count(o.day) filter (where o.status <> 'cancelled')                 as orders,
           coalesce(sum(o.total) filter (where o.status <> 'cancelled'), 0) as revenue,
           count(o.day) filter (where o.status = 'cancelled')                 as cancelled
      from periods p
      left join o on o.day >= p.since
     group by p.key
  )
  select jsonb_build_object(
    'today', v_today,
    'periods', (
      select jsonb_object_agg(s.key, jsonb_build_object(
        'orders',    s.orders,
        'revenue',   s.revenue,
        'avg_check', case when s.orders > 0 then round(s.revenue::numeric / s.orders) else 0 end,
        'cancelled', s.cancelled,
        'top', coalesce((
          select jsonb_agg(jsonb_build_object(
                   'product_id', t.product_id, 'name', t.name,
                   'quantity', t.quantity, 'revenue', t.revenue) order by t.rn)
            from top t
           where t.key = s.key and t.rn <= 5
        ), '[]'::jsonb)
      ))
      from stats s
    ),
    'daily', (
      select jsonb_agg(jsonb_build_object(
               'day', d.day,
               'orders', coalesce(c.orders, 0),
               'revenue', coalesce(c.revenue, 0)) order by d.day)
        from generate_series(v_today - 29, v_today, interval '1 day') as g(ts)
        cross join lateral (select g.ts::date as day) d
        left join (
          select day, count(*) as orders, sum(total) as revenue
            from o
           where status <> 'cancelled'
           group by day
        ) c on c.day = d.day
    )
  ) into v_result;

  return v_result;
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

-- Создание заказа: цены и сумма из products (SEC-3); телефон, время, комментарий (ORD-2);
-- опции товара из product_options, цена = round(цена × множитель) + доплаты (UX-3).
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
  v_user_id     uuid := auth.uid();
  v_el          jsonb;
  v_opts        jsonb;
  v_product     record;
  v_size_id     text;
  v_size_label  text;
  v_size_price  integer;
  v_size_mult   numeric;
  v_dough_id    text;
  v_dough_label text;
  v_dough_price integer;
  v_addon_codes text[];
  v_addon_sum   integer;
  v_addon_names text[];
  v_has_kind    boolean;
  v_code        text;
  v_unit        integer;
  v_key         text;
  v_labels      jsonb;
  v_lines       jsonb := '{}'::jsonb;   -- ключ строки -> позиция
  v_items       jsonb;
  v_total       integer;
  v_order_id    uuid;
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

  -- Проверка каждой позиции: целое количество от 1 до 99, корректный id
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

  for v_el in select * from jsonb_array_elements(p_items) loop
    select id, name, price, category into v_product
      from public.products
     where id = (v_el->>'product_id')::uuid and is_active;
    if not found then
      raise exception 'Некоторые товары недоступны для заказа';
    end if;

    v_opts := coalesce(v_el->'options', '{}'::jsonb);
    if jsonb_typeof(v_opts) <> 'object' then
      raise exception 'Неверные опции товара';
    end if;

    -- Размер: обязателен, если у категории есть размеры (не передан — по умолчанию)
    v_size_id := null; v_size_label := null; v_size_price := 0; v_size_mult := 1;
    v_code := v_opts->>'size';
    select exists (select 1 from public.product_options
                    where kind = 'size' and category = v_product.category and is_active)
      into v_has_kind;
    if v_has_kind then
      select id, trim(name || ' ' || note), price, multiplier
        into v_size_id, v_size_label, v_size_price, v_size_mult
        from public.product_options
       where kind = 'size' and category = v_product.category and is_active
         and (id = v_code or (v_code is null and is_default))
       limit 1;
      if not found then
        raise exception 'Неверные опции товара';
      end if;
    elsif v_code is not null then
      raise exception 'Неверные опции товара';
    end if;

    -- Тесто: так же, как размер
    v_dough_id := null; v_dough_label := null; v_dough_price := 0;
    v_code := v_opts->>'dough';
    select exists (select 1 from public.product_options
                    where kind = 'dough' and category = v_product.category and is_active)
      into v_has_kind;
    if v_has_kind then
      select id, name || ' тесто', price
        into v_dough_id, v_dough_label, v_dough_price
        from public.product_options
       where kind = 'dough' and category = v_product.category and is_active
         and (id = v_code or (v_code is null and is_default))
       limit 1;
      if not found then
        raise exception 'Неверные опции товара';
      end if;
    elsif v_code is not null then
      raise exception 'Неверные опции товара';
    end if;

    -- Добавки: массив разных кодов, не больше 10
    if v_opts ? 'addons' and jsonb_typeof(v_opts->'addons') <> 'array' then
      raise exception 'Неверные опции товара';
    end if;
    select coalesce(array_agg(distinct a order by a), '{}')
      into v_addon_codes
      from jsonb_array_elements_text(coalesce(v_opts->'addons', '[]'::jsonb)) a;
    if cardinality(v_addon_codes) > 10 then
      raise exception 'Неверные опции товара';
    end if;

    select coalesce(sum(o.price), 0), coalesce(array_agg(o.name order by o.sort_order), '{}')
      into v_addon_sum, v_addon_names
      from public.product_options o
     where o.id = any (v_addon_codes)
       and o.kind = 'addon' and o.category = v_product.category and o.is_active;
    if cardinality(v_addon_names) <> cardinality(v_addon_codes) then
      raise exception 'Неверные опции товара';
    end if;

    v_unit := round(v_product.price * v_size_mult)::integer
              + v_size_price + v_dough_price + v_addon_sum;

    -- Подписи опций для истории заказов: ["Большая 35 см", "Тонкое тесто", "+ Говядина халяль"]
    v_labels := '[]'::jsonb;
    if v_size_id is not null then
      v_labels := v_labels || to_jsonb(v_size_label);
    end if;
    if v_dough_id is not null then
      v_labels := v_labels || to_jsonb(v_dough_label);
    end if;
    v_labels := v_labels || coalesce(
      (select jsonb_agg('+ ' || n) from unnest(v_addon_names) n), '[]'::jsonb);

    v_key := v_product.id::text || '|' || coalesce(v_size_id, '') || '|'
             || coalesce(v_dough_id, '') || '|' || array_to_string(v_addon_codes, ',');

    if v_lines ? v_key then
      v_lines := jsonb_set(v_lines, array[v_key, 'quantity'],
        to_jsonb((v_lines->v_key->>'quantity')::int + (v_el->>'quantity')::int));
    else
      v_lines := v_lines || jsonb_build_object(v_key, jsonb_build_object(
        'product_id', v_product.id,
        'name',       v_product.name,
        'price',      v_unit,
        'quantity',   (v_el->>'quantity')::int,
        'options',    v_labels
      ));
    end if;
  end loop;

  select jsonb_agg(value order by value->>'name', key),
         coalesce(sum((value->>'price')::int * (value->>'quantity')::int), 0)
    into v_items, v_total
    from jsonb_each(v_lines);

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

create trigger block_orders_of_blocked_users
  before insert on public.orders
  for each row execute function public.prevent_blocked_order();

create event trigger ensure_rls
  on ddl_command_end
  execute function public.rls_auto_enable();


-- ============================================================
-- Realtime (ORD-4)
-- ============================================================

alter publication supabase_realtime add table public.orders;
