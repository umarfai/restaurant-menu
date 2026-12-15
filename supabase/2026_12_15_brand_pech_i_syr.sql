-- DES-1: свой бренд «Печь & Сыр» вместо Dodo
-- Меняет только данные: название сайта, бренд и названия товаров.

begin;

-- Название сайта в настройках
update public.website_settings
set setting_value = setting_value || '{"siteName": "Печь & Сыр"}'::jsonb,
    updated_at = now()
where setting_key = 'site_settings';

-- Бренд товаров
update public.products set brand = 'Печь & Сыр' where brand = 'Dodo';

-- Названия товаров
update public.products set name = 'Микс от шефа' where name in ('Додо Микс', 'Додо Mix');
update public.products set name = 'Старт-комбо' where name = 'Додо-старт';

commit;
