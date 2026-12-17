-- Халяльное меню: добавку «Бекон» заменяем на «Говядина халяль»,
-- из описания пиццы «Мясная» убираем бекон.
-- Заказы хранят подписи опций текстом, поэтому старые заказы не меняются.

insert into public.product_options (id, kind, name, note, price, multiplier, category, is_default, sort_order)
values ('addon-beef', 'addon', 'Говядина халяль', '', 400, 1, 'Пиццы', false, 3)
on conflict (id) do nothing;

delete from public.product_options where id = 'addon-bacon';

update public.products
set description = 'Говядина халяль, пепперони, курица, сыр, томатный соус'
where name = 'Мясная' and description ilike '%бекон%';
