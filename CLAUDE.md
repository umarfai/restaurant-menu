# Online Shop (пиццерия)

Интернет-магазин пиццы: каталог, корзина, заказы, профиль, админ-панель.
ТЗ, задачи и их статус: `docs/tz/README.md` (детали задач — `docs/tz/0X-*.md`).

## Порядок работы
- Одна задача из ТЗ = один чат. Главный чат — для коротких вопросов.
- В начале: прочитать `docs/tz/README.md` и файл задачи.
- В конце: `npm run build` → статус `готово` в файле задачи и таблице README →
  коммит → `git push` → промпт для следующего чата в формате из README.
  Задач нет — вывести заголовок `# ЗАДАЧ НЕТ`.
- Фронтенд-задачи проверять через Playwright MCP (375 px и 1280 px).
- БД смотреть через Supabase MCP (read-only); миграции пользователь запускает сам.
- MCP и скиллы проекта: `docs/tz/01-tools.md`.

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
- Общаться с пользователем по-русски, коротко и по шагам, без эмодзи
- Не трогать `schema.sql` (он удаляет таблицы) — только новые миграции.
  ВНИМАНИЕ: `schema.sql` устарел и НЕ совпадает с живой БД. Реальная `orders`:
  `id, user_id, items (jsonb), total, status, address, payment_method, created_at`
  (как в `src/types/order.ts`), таблицы `order_items` нет. Верить коду, не schema.sql
- Каждая новая таблица: `enable row level security` + политики
- Права админа проверяются в БД (RLS), проверка в роутере — только для UI
- Переиспользовать компоненты из `src/components/ui/`, не плодить новые
- Цвета — через Tailwind-токены (`primary`, `muted`...), не хардкодить hex
- Файл страницы > 300 строк — разбивать на компоненты
- `.env` не коммитить
- После каждой завершённой задачи: `npm run build` → коммит → `git push` в `main`.
  Одна задача = один коммит, сообщение на английском в стиле "Add order history page"

## Статус
Актуальный статус задач — таблица в `docs/tz/README.md`.
