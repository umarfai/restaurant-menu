-- DES-1: свой бренд «Томато» вместо Dodo
-- Меняет только данные: название сайта, бренд и названия товаров.

begin;

-- Название сайта в настройках
update public.website_settings
set setting_value = setting_value || '{"siteName": "Томато"}'::jsonb,
    updated_at = now()
where setting_key = 'site_settings';

-- Бренд товаров
update public.products set brand = 'Томато' where brand = 'Dodo';

-- Названия товаров
update public.products set name = 'Томато Микс' where name = 'Додо Микс';
update public.products set name = 'Томато-старт' where name = 'Додо-старт';
update public.products set name = 'Томато Микс' where name = 'Додо Mix';

commit;
