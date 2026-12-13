# Online Shop (пиццерия)

Интернет-магазин пиццы: каталог, корзина, заказы, профиль, админ-панель.
Полное ТЗ: `TZ_Pizza_Platform.md`, макеты: `WIREFRAMES.md`.

## Стек
- Vue 3 (`<script setup lang="ts">`) + Vite + TypeScript
- Tailwind CSS 3 + radix-vue (UI-компоненты в `src/components/ui/`)
- Supabase (Postgres + Auth) — клиент в `src/lib/supabaseClient.ts`
- Данные: TanStack Vue Query (запросы), Pinia (корзина, тема)
- Формы: vee-validate + zod. Иконки: lucide-vue-next

## Команды
- `npm run dev` — запуск
- `npm run build` — проверка типов + сборка (запускать после изменений)

## Структура
- `src/views/` — страницы, `src/views/admin/` — разделы админки
- `src/composables/` — логика (useAuth, useCart, useProducts...)
- `src/types/` — типы. `src/router/index.ts` — маршруты и защита
- `supabase/` — SQL. Новые изменения БД = новый файл `YYYY_MM_DD_название.sql`

## Правила
- Общаться с пользователем по-русски, коротко и по шагам
- Не трогать `schema.sql` (он удаляет таблицы) — только новые миграции
- Каждая новая таблица: `enable row level security` + политики
- Права админа проверяются в БД (RLS), проверка в роутере — только для UI
- Переиспользовать компоненты из `src/components/ui/`, не плодить новые
- Цвета — через Tailwind-токены (`primary`, `muted`...), не хардкодить hex
- Файл страницы > 300 строк — разбивать на компоненты
- `.env` не коммитить
- После каждой завершённой задачи: `npm run build` → коммит → `git push` в `main`.
  Одна задача = один коммит, сообщение на английском в стиле "Add order history page"

## Статус
Готово: каталог, карточка товара, корзина, checkout, вход/регистрация, профиль.
Заглушки: `OrdersView`, `views/admin/*` (админка пока вся в `AdminView.vue`).
