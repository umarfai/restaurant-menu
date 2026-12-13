-- Отмена заказа покупателем
-- Покупатель может отменить только СВОЙ заказ и только в статусе 'pending'.
-- Функция security definer: прямого права update на orders у покупателя нет,
-- поэтому он не может изменить сумму, адрес или поставить другой статус.

create or replace function public.cancel_order(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.orders
     set status = 'cancelled'
   where id = p_order_id
     and user_id = auth.uid()
     and status = 'pending';

  if not found then
    raise exception 'Заказ нельзя отменить';
  end if;
end;
$$;

revoke execute on function public.cancel_order(uuid) from public, anon;
grant execute on function public.cancel_order(uuid) to authenticated;
