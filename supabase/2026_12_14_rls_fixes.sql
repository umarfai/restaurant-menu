-- SEC-6. Исправления RLS по итогам SEC-2
-- 1) админ может менять статус заказа (нужно для ADM-2)
-- 2) скрытые товары (is_active = false) видит только админ
-- 3) нельзя создать свой профиль сразу с role = 'admin'
-- 4) индексы orders(user_id), wishlist(product_id)

-- ── 1. orders: админ меняет статус ─────────────────────────
-- Право update даём только на колонку status: даже админ из браузера
-- не может переписать сумму, состав или владельца заказа.
grant update (status) on public.orders to authenticated;

drop policy if exists "Orders updatable by admin" on public.orders;
create policy "Orders updatable by admin" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

-- ── 2. products: скрытые товары только для админа ──────────
drop policy if exists "Products viewable by everyone" on public.products;
create policy "Products viewable by everyone" on public.products
  for select using (is_active = true or public.is_admin());

-- ── 3. profiles: защита роли и при insert ──────────────────
-- На insert OLD = null, поэтому новый профиль сравниваем с 'user'.
-- SQL Editor / service_role / триггер регистрации (auth.uid() = null) не ограничены.
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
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

drop trigger if exists protect_profile_role on public.profiles;
create trigger protect_profile_role
  before insert or update on public.profiles
  for each row execute function public.prevent_role_change();

-- ── 4. индексы ─────────────────────────────────────────────
create index if not exists orders_user_id_idx on public.orders (user_id);
create index if not exists wishlist_product_id_idx on public.wishlist (product_id);
