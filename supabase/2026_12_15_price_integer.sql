-- ORD-3. Валюта и единицы цены
-- Валюта сайта — тенге (KZT). Цены и суммы храним целым числом в тенге
-- (тиыны не используются). Раньше колонки были numeric — Supabase отдавал
-- их строками ("950"), теперь отдаёт числа.

alter table public.products
  alter column price type integer using round(price)::integer;

alter table public.orders
  alter column total type integer using round(total)::integer;

comment on column public.products.price is 'Цена в тенге, целое число';
comment on column public.orders.total is 'Сумма заказа в тенге, целое число';
