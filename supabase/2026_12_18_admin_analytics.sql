-- ADM-4. Аналитика
-- RPC admin_analytics(): все цифры считаются в БД, браузер только показывает.
-- Периоды по времени Алматы: day — сегодня, week — последние 7 дней, month — 30 дней
-- (включая сегодня). Отменённые заказы в выручку, число заказов, средний чек и топ
-- не входят, их количество — отдельно (cancelled).
-- Запускать один раз в Supabase SQL Editor.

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

revoke execute on function public.admin_analytics() from public, anon;
grant  execute on function public.admin_analytics() to authenticated;
