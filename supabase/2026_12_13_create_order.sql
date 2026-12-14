-- SEC-3. Создание заказа на сервере
-- Покупатель передаёт только product_id и количество.
-- Название, цена и сумма берутся из products — подменить их из браузера нельзя.
-- Прямой insert в orders у покупателя забирается.

create or replace function public.create_order(
  p_items          jsonb,
  p_address        text,
  p_payment_method text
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

  insert into public.orders (user_id, items, total, status, address, payment_method)
  values (v_user_id, v_items, v_total, 'pending', trim(p_address), p_payment_method)
  returning id into v_order_id;

  return v_order_id;
end;
$$;

revoke execute on function public.create_order(jsonb, text, text) from public, anon;
grant execute on function public.create_order(jsonb, text, text) to authenticated;

-- Убираем прямое создание заказов из браузера
drop policy if exists "Orders insertable by owner" on public.orders;
revoke insert, update, delete on public.orders from anon, authenticated;
