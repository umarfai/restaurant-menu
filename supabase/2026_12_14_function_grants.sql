-- SEC-7. Права на функции (Supabase advisors)
-- 1) handle_new_user: зафиксировать search_path
-- 2) триггерные функции нельзя вызывать через API (/rest/v1/rpc/...)
--    Триггеры работают и без EXECUTE: право проверяется только при create trigger.
--
-- Не трогаем намеренно:
--   is_admin()     — вызывается внутри RLS-политик от имени anon/authenticated,
--                    без EXECUTE все запросы к таблицам упадут;
--   create_order, cancel_order — RPC для покупателя (только authenticated).

alter function public.handle_new_user() set search_path = public;

revoke execute on function public.handle_new_user()     from public, anon, authenticated;
revoke execute on function public.prevent_role_change() from public, anon, authenticated;
revoke execute on function public.rls_auto_enable()     from public, anon, authenticated;
