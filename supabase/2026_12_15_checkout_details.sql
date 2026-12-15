-- ORD-2. Оформление: телефон, сохранённый адрес, время, комментарий
-- 1) В профиле храним телефон и адрес доставки (подставляются при оформлении).
-- 2) В заказе — телефон, время доставки (null = как можно скорее), комментарий.
-- 3) create_order принимает новые поля и проверяет их на сервере.

-- ── profiles ───────────────────────────────────────────────
alter table public.profiles
  add column if not exists phone   text not null default '',
  add column if not exists address text not null default '';

alter table public.profiles
  add constraint profiles_phone_format check (phone = '' or phone ~ '^\+7[0-9]{10}$'),
  add constraint profiles_address_length check (length(address) <= 500);

-- ── orders ─────────────────────────────────────────────────
alter table public.orders
  add column if not exists phone         text        not null default '',
  add column if not exists delivery_time timestamptz,
  add column if not exists comment       text        not null default '';

alter table public.orders
  add constraint orders_comment_length check (length(comment) <= 500);

-- ── create_order ───────────────────────────────────────────
-- Старая версия с 3 параметрами больше не нужна: удаляем, чтобы не было перегрузок.
drop function if exists public.create_order(jsonb, text, text);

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

revoke execute on function public.create_order(jsonb, text, text, text, timestamptz, text) from public, anon;
grant execute on function public.create_order(jsonb, text, text, text, timestamptz, text) to authenticated;
