-- SEC-4. Права администратора в RLS через public.is_admin()
-- 1) функция is_admin() — одна проверка «текущий пользователь админ?»
-- 2) все админ-политики переписаны через is_admin()
-- 3) новая политика: админ читает все профили
-- security definer нужен, чтобы функция читала profiles в обход RLS
-- (иначе политика на profiles вызывала бы саму себя — рекурсия).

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

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ── categories ─────────────────────────────────────────────
drop policy if exists "Categories: admin write" on public.categories;
create policy "Categories: admin write" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- ── products ───────────────────────────────────────────────
drop policy if exists "Products manageable by admin" on public.products;
create policy "Products manageable by admin" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- ── home_stories ───────────────────────────────────────────
drop policy if exists "Home stories: admin write" on public.home_stories;
create policy "Home stories: admin write" on public.home_stories
  for all using (public.is_admin()) with check (public.is_admin());

-- ── website_settings ───────────────────────────────────────
drop policy if exists "Website settings: admin write" on public.website_settings;
create policy "Website settings: admin write" on public.website_settings
  for all using (public.is_admin()) with check (public.is_admin());

-- ── orders ─────────────────────────────────────────────────
drop policy if exists "Orders viewable by admin" on public.orders;
create policy "Orders viewable by admin" on public.orders
  for select using (public.is_admin());

-- ── profiles: админ читает все профили ─────────────────────
drop policy if exists "Profiles viewable by admin" on public.profiles;
create policy "Profiles viewable by admin" on public.profiles
  for select using (public.is_admin());

-- ── триггер защиты роли тоже через is_admin() ──────────────
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not public.is_admin()
  then
    raise exception 'Нельзя менять роль пользователя';
  end if;
  return new;
end;
$$;
