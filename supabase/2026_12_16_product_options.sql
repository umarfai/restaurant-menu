-- UX-3. Опции товара: размер, тесто, добавки
-- 1) Таблица product_options: справочник опций с ценами (для категории "Пиццы").
-- 2) create_order принимает опции у каждой позиции и сам считает цену:
--    цена = round(цена товара × множитель размера) + доплата размера + доплата теста + сумма добавок.
--    Одинаковый товар с одинаковым набором опций складывается в одну строку.

-- ── product_options ────────────────────────────────────────
create table if not exists public.product_options (
  id          text        primary key,                 -- код опции: size-large, dough-thin, addon-bacon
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

insert into public.product_options (id, kind, name, note, price, multiplier, is_default, sort_order) values
  ('size-small',        'size',  'Маленькая',     '25 см', 0,   0.80, false, 1),
  ('size-medium',       'size',  'Стандартная',   '30 см', 0,   1.00, true,  2),
  ('size-large',        'size',  'Большая',       '35 см', 0,   1.35, false, 3),
  ('dough-traditional', 'dough', 'Традиционное',  '',      0,   1,    true,  1),
  ('dough-thin',        'dough', 'Тонкое',        '',      0,   1,    false, 2),
  ('addon-mozzarella',  'addon', 'Моцарелла',     '',      350, 1,    false, 1),
  ('addon-cheese-crust','addon', 'Сырный бортик', '',      500, 1,    false, 2),
  ('addon-bacon',       'addon', 'Бекон',         '',      400, 1,    false, 3),
  ('addon-mushrooms',   'addon', 'Шампиньоны',    '',      250, 1,    false, 4),
  ('addon-jalapeno',    'addon', 'Халапеньо',     '',      200, 1,    false, 5)
on conflict (id) do nothing;


-- ── create_order ───────────────────────────────────────────
-- Сигнатура прежняя, меняется только разбор p_items:
-- [{ product_id, quantity, options?: { size?, dough?, addons?: [] } }]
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

    -- Подписи опций для истории заказов: ["Большая 35 см", "Тонкое тесто", "+ Бекон"]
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

-- create or replace сохраняет права, но повторим явно (SEC-7)
revoke execute on function public.create_order(jsonb, text, text, text, timestamptz, text) from public, anon;
grant execute on function public.create_order(jsonb, text, text, text, timestamptz, text) to authenticated;
