-- SEC-8: ограничения длины полей профиля и корзины.
-- Текущие данные проверены: full_name <= 4, avatar_url пусто, carts.items <= 2 КБ.

alter table public.profiles
  add constraint profiles_full_name_length check (length(full_name) <= 100),
  add constraint profiles_avatar_url_length check (avatar_url is null or length(avatar_url) <= 500);

alter table public.carts
  add constraint carts_items_size check (pg_column_size(items) <= 65536);

-- Имя из метаданных регистрации обрезаем до 100 символов,
-- чтобы длинное имя не ломало регистрацию через новый CHECK.
-- create or replace сохраняет права на функцию (SEC-7).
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
