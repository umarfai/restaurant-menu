-- ADM-3. Управление пользователями
-- 1) profiles.is_blocked — блокировка пользователя
-- 2) role и is_blocked меняет только админ (триггер prevent_role_change)
-- 3) заблокированный не может создать заказ (триггер на orders, работает для любого пути вставки)
-- 4) RPC для админки: admin_list_users (с email из auth.users) и admin_update_user
-- Запускать один раз в Supabase SQL Editor.

-- 1. Поле блокировки
alter table public.profiles
  add column if not exists is_blocked boolean not null default false;

-- 2. Защита role и is_blocked: не-админ не может их менять (и не может создать профиль с ними)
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

-- 3. Заблокированный не может создавать заказы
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

drop trigger if exists block_orders_of_blocked_users on public.orders;
create trigger block_orders_of_blocked_users
  before insert on public.orders
  for each row execute function public.prevent_blocked_order();

revoke execute on function public.prevent_blocked_order() from public, anon, authenticated;

-- 4a. Список пользователей для админки (email берём из auth.users)
create or replace function public.admin_list_users()
returns table (
  id           uuid,
  email        text,
  full_name    text,
  phone        text,
  role         text,
  is_blocked   boolean,
  created_at   timestamptz,
  orders_count bigint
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

-- 4b. Смена роли и/или блокировки. null = не менять. Себя менять нельзя (чтобы не потерять доступ).
create or replace function public.admin_update_user(
  p_user_id    uuid,
  p_role       text    default null,
  p_is_blocked boolean default null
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
     set role       = coalesce(p_role, role),
         is_blocked = coalesce(p_is_blocked, is_blocked)
   where id = p_user_id;

  if not found then
    raise exception 'Пользователь не найден';
  end if;
end;
$$;

revoke execute on function public.admin_list_users()                    from public, anon;
revoke execute on function public.admin_update_user(uuid, text, boolean) from public, anon;
grant  execute on function public.admin_list_users()                    to authenticated;
grant  execute on function public.admin_update_user(uuid, text, boolean) to authenticated;
