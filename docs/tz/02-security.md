# 02. Безопасность и база данных

## Принципы

- Весь код фронтенда выполняется у пользователя и может быть подменён.
  Любая проверка прав, цен и статусов делается в базе (RLS, триггеры, RPC).
- Проверки в роутере и скрытие кнопок — только удобство интерфейса.
- Каждая таблица: `enable row level security` + явные политики.
- Изменения БД — только новыми файлами `supabase/YYYY_MM_DD_название.sql`.
- Секреты (`.env`, токены) не коммитятся.

---

## SEC-1. Защита роли admin

**Статус:** готово (миграция `2026_12_13_protect_profile_role.sql` применена, проверено в SEC-2).

**Проблема:** политика `Profiles: owner can update` позволяла пользователю
поставить себе `role = 'admin'`.

**Решение:** триггер `protect_profile_role` запрещает менять `role` всем, кроме админов.

**Критерии приёмки:** обычный пользователь при попытке
`update profiles set role='admin'` получает ошибку «Нельзя менять роль пользователя».

---

## SEC-2. Актуальная схема БД

**Статус:** готово. **Зависит от:** TOOL-1.

**Проблема:** `supabase/schema.sql` не совпадает с живой базой
(например, `orders` в живой БД имеет `items jsonb`, `address`, `payment_method`,
таблицы `order_items` нет). Решения принимаются по неверной схеме.

**Сделать:**
- через Supabase MCP получить реальные таблицы, колонки, ограничения, политики, функции, триггеры;
- сохранить их в `supabase/schema_current.sql` (только чтение, как документация);
- в начало `schema.sql` добавить комментарий, что файл устарел;
- составить список расхождений и проблем RLS (таблица без политик, слишком широкие политики).

**Критерии приёмки:**
- `schema_current.sql` совпадает с живой БД;
- список проблем добавлен в конец этого файла как новые задачи, если они найдены;
- раздел «Правила» в `CLAUDE.md` ссылается на `schema_current.sql`.

---

## SEC-3. Создание заказа на сервере

**Статус:** готово (миграция `2026_12_13_create_order.sql` применена, проверено через Playwright).

**Проблема:** `CheckoutView` отправляет в базу цены и сумму заказа из браузера.
Пользователь может подменить их и заказать пиццу за 1 рубль.

**Сделать:**
- RPC `create_order(items jsonb, address text, payment_method text, ...)`:
  принимает только `product_id` и количество, цены и сумму берёт из `products`,
  проверяет `is_active`, количество > 0;
- убрать у покупателя прямое право `insert` в `orders`;
- `CheckoutView` вызывает RPC вместо `insert`.

**Критерии приёмки:**
- заказ через интерфейс создаётся с правильной суммой;
- прямой `insert` в `orders` из консоли браузера отклоняется;
- подмена цены в запросе не влияет на сумму заказа.

---

## SEC-4. Права администратора в RLS

**Статус:** готово (миграция `2026_12_14_is_admin.sql` применена, политики проверены в БД, админ видит всех пользователей). **Зависит от:** SEC-2.

**Проблема:** админка читает всех пользователей (`profiles`), а политика
разрешает читать только свой профиль. Проверка «админ ли я» скопирована в
каждую политику.

**Сделать:**
- функция `public.is_admin()` (security definer, stable);
- все политики «admin» переписать через `is_admin()`;
- политика: админ читает все профили.

**Критерии приёмки:**
- админ видит список всех пользователей;
- обычный пользователь видит только свой профиль;
- все админ-политики используют `is_admin()`.

---

## SEC-5. Аудит безопасности

**Статус:** готово (итоги — в разделе «Итоги SEC-5» ниже). **Зависит от:** SEC-3, SEC-4, ADM-3.

**Сделать:** запустить `/security-review`, проверить: RLS всех таблиц, функции
security definer (search_path, grant), валидацию форм (zod), XSS (`v-html`),
загрузку файлов в Storage.

**Критерии приёмки:** все найденные проблемы исправлены или вынесены в новые задачи.

---

## Итоги SEC-2: расхождения и проблемы

Снимок живой БД: `supabase/schema_current.sql` (2026-12-13).

### Расхождения `schema.sql` с живой БД

| Что | `schema.sql` | Живая БД |
|---|---|---|
| `orders` | `delivery_addr`, `phone`, `notes`, `updated_at`, `total int`, статусы `new/confirmed/cooking/delivery` | `items jsonb`, `address`, `payment_method`, `total numeric`, статусы `pending/processing/shipped/delivered/cancelled` |
| `order_items` | есть | нет (состав в `orders.items`) |
| `cart_items` | есть | нет (`carts.items jsonb`) |
| `products.price` | `int` в копейках, `> 0` | `numeric`, `>= 0` |
| `products` чтение | только `is_active = true` | всем все товары (`true`) |
| `orders` для админа | `for all` | только `select` |
| Функции | `handle_new_user` | + `prevent_role_change`, `cancel_order`, `rls_auto_enable` |
| Триггеры | `on_auth_user_created` | + `protect_profile_role`, event trigger `ensure_rls` |

### Проблемы RLS и безопасности

Уже покрыты задачами:
- цены и сумма заказа приходят из браузера (`Orders insertable by owner`) — SEC-3, исправлено;
- админ не может читать все профили, проверка админа скопирована в 5 политик — SEC-4.

Новые — SEC-6 и SEC-7 ниже.

---

## SEC-6. Исправить политики RLS по итогам SEC-2

**Статус:** готово (миграция `2026_12_14_rls_fixes.sql` применена, политики, права и триггер проверены в БД, гостю обновление заказов запрещено). **Зависит от:** SEC-4 (использовать `is_admin()`).

**Проблемы:**
- у `orders` нет политики `update` для админа — админ не может менять статус (нужно для ADM-2);
- `Products viewable by everyone` (`using (true)`) показывает всем скрытые товары
  (`is_active = false`);
- `Profiles insertable by auth` позволяет вставить свой профиль с `role = 'admin'`,
  если профиля ещё нет (триггер `protect_profile_role` срабатывает только на `update`);
- нет индексов на `orders.user_id` и `wishlist.product_id`.

**Сделать** (миграция `supabase/YYYY_MM_DD_rls_fixes.sql`):
- политика: админ может `update` в `orders`;
- чтение товаров: `is_active = true or is_admin()`;
- `prevent_role_change` вешать и на `insert` (новый профиль только с `role = 'user'`, кроме админа);
- индексы `orders(user_id)`, `wishlist(product_id)`;
- обновить `schema_current.sql`.

**Критерии приёмки:**
- админ меняет статус заказа, обычный пользователь — нет;
- гость не видит товары с `is_active = false`, админ видит;
- `insert into profiles (id, role) values (auth.uid(), 'admin')` от обычного пользователя отклоняется.

---

## SEC-7. Права на функции и настройки Auth

**Статус:** готово (миграция `2026_12_14_function_grants.sql` применена, предупреждения
по `handle_new_user`, `prevent_role_change`, `rls_auto_enable` ушли).
Leaked Password Protection доступна только на тарифе Pro — на FREE не включить,
включить при переходе на Pro. Оставшиеся предупреждения advisors — намеренные:
`is_admin()` (нужна RLS-политикам для anon/authenticated), `create_order`,
`cancel_order` (RPC покупателя).

**Проблемы** (Supabase advisors):
- `handle_new_user` без `set search_path`;
- `handle_new_user`, `prevent_role_change`, `rls_auto_enable` — `security definer`
  с `EXECUTE` для `PUBLIC` (`anon`, `authenticated`);
- в Auth выключена защита от утёкших паролей (Leaked Password Protection).

**Сделать:**
- миграция: `alter function public.handle_new_user() set search_path = public`;
  `revoke execute ... from public, anon, authenticated` для трёх функций;
- пользователь включает Leaked Password Protection в Dashboard → Authentication.

**Критерии приёмки:** `get_advisors (security)` не показывает эти предупреждения.

---

## Итоги SEC-5: аудит безопасности (2026-12-16)

`/security-review` проверяет только незакоммиченные изменения ветки — их не было,
поэтому аудит проведён вручную по всему коду и живой БД (Supabase MCP, `get_advisors`).

**В порядке:**
- RLS включён на всех 9 таблицах `public`, у каждой есть политики; админ-политики через `is_admin()`.
- Все `security definer` функции с `set search_path = public`; триггерные функции без `EXECUTE`
  для `anon`/`authenticated`; RPC админки (`admin_*`) сами проверяют `is_admin()`.
- Роль и блокировку нельзя поменять себе ни через `insert`, ни через `update` (триггер `protect_profile_role`).
- Цена и сумма заказа считаются в `create_order`, вход проверяется (количество, телефон, адрес, время, опции).
- XSS: `v-html`, `innerHTML`, `eval` в `src/` не используются; `:href` только `tel:` из настроек (пишет админ).
- Storage: bucket `products` — запись/удаление только админу, лимит 2 МБ, только `image/webp|jpeg|png`.
- Формы входа, регистрации и оформления — zod; профиль — ручная проверка + CHECK в БД.
- Секреты: `.env`, `.env.test` в `.gitignore`; в истории git только публичный anon-ключ.

**Исправлено в SEC-5:**
- `LoginView`: параметр `?redirect=` принимается только как внутренний путь (`/...`, не `//...`).

**Вынесено в задачу SEC-8** (низкий риск):
- нет ограничения длины `profiles.full_name`, `profiles.avatar_url`, `carts.items`.

**Намеренно оставлено:** предупреждения advisors про `is_admin()`, `create_order`, `cancel_order`,
`admin_*` (это RPC, которые вызывает клиент); Leaked Password Protection — только на Pro (см. SEC-7).

---

## SEC-8. Ограничения длины полей профиля и корзины

**Статус:** ожидает. **Найдено в:** SEC-5.

**Проблема:** пользователь может записать в `profiles.full_name`, `profiles.avatar_url`
и `carts.items` строку/JSON любого размера (захламление БД).

**Сделать** (миграция `supabase/YYYY_MM_DD_profile_limits.sql`):
- CHECK: `length(full_name) <= 100`, `length(avatar_url) <= 500`,
  `pg_column_size(items) <= 65536` у `carts` (перед этим проверить, что текущие данные проходят);
- в `ProfileView` поле имени: `maxlength="100"`;
- обновить `schema_current.sql`.

**Критерии приёмки:** `update profiles set full_name = repeat('a', 101)` от пользователя отклоняется.
