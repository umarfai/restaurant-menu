-- ORD-4. Статус заказа в реальном времени
-- Добавляет таблицу orders в публикацию supabase_realtime, чтобы покупатель
-- получал изменения своих заказов без перезагрузки. Доступ к событиям
-- ограничивает RLS: покупатель видит только свои заказы, админ — все.
-- Запускать один раз в Supabase SQL Editor (повторный запуск безопасен).

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'orders'
  ) then
    alter publication supabase_realtime add table public.orders;
  end if;
end $$;
