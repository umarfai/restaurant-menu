# 09. Деплой и CI

---

## OPS-1. Деплой на Vercel

**Статус:** готово. Сайт: https://restaurant-menu-nu-two.vercel.app
Переменные Vercel — тип Config (не Secret: префикс `VITE_` попадает в браузер).
Картинки Storage и запрос первого экрана идут через свой домен
(`/sb-img/`, `/sb-rest/` → `api/supabase-proxy.ts`, кэш CDN): Lighthouse
страницы товара 94–95. Тесты на живом сайте: `E2E_BASE_URL=<адрес> npx playwright test`.

**Действия пользователя:** зарегистрироваться на vercel.com через GitHub,
импортировать репозиторий `restaurant-menu`.

**Сделать:** `vercel.json` уже есть (PERF-2): SPA-переадресация, robots,
sitemap, превью товара для ботов — проверить, что работает;
переменные `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` в настройках Vercel;
адрес сайта добавить в Supabase → Authentication → URL Configuration.
Из PERF-1: проверить Lighthouse на сайте; если страница товара < 90 —
отдавать запросы каталога и картинки Storage через свой домен с кэшем
(rewrites Vercel), чтобы убрать задержку Supabase из первого экрана.

**Критерии приёмки:** сайт открывается по публичной ссылке; прямой переход на
`/orders` не даёт 404; вход и регистрация работают; `/robots.txt` и
`/sitemap.xml` открываются; ссылка на товар в Telegram показывает фото и название.

---

## OPS-2. GitHub Actions

**Статус:** готово. Workflow: `.github/workflows/ci.yml`. Секреты (`VITE_SUPABASE_*`, `E2E_*`) — GitHub → Settings → Secrets and variables → Actions. Линтер в CI без `--fix`.

**Сделать:** workflow на каждый push: `npm ci`, `npm run lint`, `npm run build`,
e2e-тесты.

**Критерии приёмки:** зелёная галочка у коммитов на GitHub; сломанная сборка
даёт красный крестик.

---

## OPS-3. README

**Статус:** готово. `README.md` в корне, скриншоты — `docs/screenshots/`.

**Сделать:** описание проекта, скриншоты, стек, как запустить локально,
как применить миграции, ссылка на сайт и на `docs/tz/README.md`.

**Критерии приёмки:** новый разработчик запускает проект по README без вопросов.
