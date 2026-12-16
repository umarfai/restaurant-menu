# Печь & Сыр — онлайн-пиццерия

Веб-приложение для заказа пиццы с доставкой: каталог с опциями товара
(размер, тесто, добавки), корзина, оформление заказа, статус заказа в
реальном времени, профиль и избранное. Для администратора — управление
меню, заказами, пользователями, контентом и аналитика.

**Сайт:** https://restaurant-menu-nu-two.vercel.app
**ТЗ и статус задач:** [docs/tz/README.md](docs/tz/README.md)

| Главная (1280 px) | Товар (1280 px) | Мобильная (375 px) |
|---|---|---|
| ![Главная](docs/screenshots/home-desktop.png) | ![Товар](docs/screenshots/product-desktop.png) | ![Мобильная](docs/screenshots/home-mobile.png) |

## Стек

- **Фронтенд:** Vue 3 (`<script setup lang="ts">`), Vite, TypeScript
- **Стили и UI:** Tailwind CSS 3, radix-vue (компоненты в `src/components/ui/`), иконки lucide-vue-next
- **Данные:** Supabase (Postgres, Auth, Storage, Realtime), TanStack Vue Query, Pinia
- **Формы:** vee-validate + zod
- **PWA:** vite-plugin-pwa
- **Тесты и качество:** Playwright (e2e + axe для доступности), ESLint, Prettier
- **Хостинг и CI:** Vercel (сайт + функции в `api/`), GitHub Actions

## Запуск локально

Нужно: **Node.js 24** (как в CI) и npm.

```bash
git clone https://github.com/umarfai/restaurant-menu.git
cd restaurant-menu
npm install
cp .env.example .env
npm run dev
```

Откройте адрес, который покажет Vite (обычно http://localhost:5173).

В `.env.example` уже лежат адрес и публичный (anon) ключ общей базы
Supabase — с ними сайт сразу работает с настоящим каталогом. Этот ключ
не секретный: он и так попадает в браузер, а доступ к данным ограничивают
политики RLS в базе. Свои значения берутся в Supabase → Project Settings → API.

| Переменная | Что это |
|---|---|
| `VITE_SUPABASE_URL` | адрес проекта Supabase |
| `VITE_SUPABASE_ANON_KEY` | публичный anon-ключ |

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` | dev-сервер с горячей перезагрузкой |
| `npm run build` | проверка типов (`vue-tsc`) и сборка в `dist/` |
| `npm run preview` | открыть собранную версию локально |
| `npm run lint` | ESLint с автоисправлением |
| `npm run format` | Prettier |
| `npm run test:e2e` | e2e-тесты Playwright (сам поднимает dev-сервер на порту 5180) |

### e2e-тесты

1. Один раз установить браузер: `npx playwright install chromium`.
2. Зарегистрировать на сайте тестового пользователя (и, по желанию, админа).
3. Скопировать шаблон и вписать их почту и пароль:

   ```bash
   cp .env.test.example .env.test
   ```

   Без `E2E_ADMIN_*` тесты админки пропускаются.
4. `npm run test:e2e`. Тесты идут на двух ширинах: 1280 px и 375 px.

Прогнать тесты на развёрнутом сайте вместо локального:
`E2E_BASE_URL=https://restaurant-menu-nu-two.vercel.app npx playwright test`.

## Как стать администратором

Права админа хранятся в базе (`profiles.role`) и проверяются политиками RLS.
Из браузера роль поменять нельзя — только в Supabase → SQL Editor:

```sql
update public.profiles
set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

После этого перезайдите на сайт — появится раздел `/admin`.

## База данных и миграции

Все SQL-файлы — в папке `supabase/`:

| Файл | Назначение |
|---|---|
| `schema_current.sql` | снимок живой базы: таблицы, функции, политики RLS, Storage. **Только для чтения, не запускать** |
| `YYYY_MM_DD_название.sql` | миграции — каждое изменение базы отдельным файлом |
| `schema.sql` | устарел, **не запускать** — удаляет таблицы |

**Как применить миграцию:**

1. Откройте Supabase → проект → **SQL Editor** → **New query**.
2. Вставьте содержимое файла миграции и нажмите **Run**.
3. Миграции применяются по порядку дат в имени файла; уже применённые
   повторно запускать не нужно.

**Как добавить изменение базы:**

1. Создайте новый файл `supabase/YYYY_MM_DD_название.sql` (старые не редактируйте).
2. Для каждой новой таблицы: `enable row level security` и политики доступа.
3. Примените миграцию (шаги выше).
4. Обновите `supabase/schema_current.sql`, чтобы снимок совпадал с базой.

Своя копия базы: проще всего работать с общей базой из `.env.example`.
Для отдельного проекта Supabase используйте `schema_current.sql` как
справочник по структуре — готового скрипта «создать всё с нуля» нет.

## Структура проекта

```
src/
  views/            страницы (каталог, корзина, оформление, заказы, профиль)
  views/admin/      разделы админки (каталог, заказы, пользователи, аналитика...)
  components/ui/    общие UI-компоненты
  layouts/          обёртки страниц: магазин, вход, админка
  composables/      логика: useAuth, useCart, useProducts...
  stores/           Pinia: корзина, тема
  router/index.ts   маршруты и защита страниц
  lib/              клиент Supabase и утилиты
  types/            типы
api/                функции Vercel: прокси Supabase с кэшем, sitemap, robots, превью для соцсетей
e2e/                тесты Playwright
supabase/           SQL: снимок схемы и миграции
scripts/            разовые скрипты (иконки PWA, миниатюры картинок)
docs/tz/            техническое задание и статус задач
```

## Деплой и CI

- **Vercel** собирает сайт из ветки `main` автоматически. Переменные
  `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY` заданы в настройках проекта
  Vercel. Настройки маршрутов и функций — `vercel.json`.
- **GitHub Actions** (`.github/workflows/ci.yml`) на каждый push запускает
  линтер, сборку и e2e-тесты. Секреты (`VITE_SUPABASE_*`, `E2E_*`) — в
  GitHub → Settings → Secrets and variables → Actions.
- Адрес сайта должен быть указан в Supabase → Authentication → URL
  Configuration, иначе не сработают письма подтверждения.
