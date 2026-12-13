-- Защита поля profiles.role
-- Проблема: политика "Profiles: owner can update" позволяла пользователю
-- поставить себе role = 'admin' прямо из браузера.
-- Решение: триггер запрещает менять role всем, кроме админов.
-- SQL Editor / service_role (auth.uid() = null) по-прежнему могут менять роль.

create or replace function public.prevent_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and auth.uid() is not null
     and not exists (
       select 1 from public.profiles
       where id = auth.uid() and role = 'admin'
     )
  then
    raise exception 'Нельзя менять роль пользователя';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role on public.profiles;

create trigger protect_profile_role
  before update on public.profiles
  for each row execute procedure public.prevent_role_change();
