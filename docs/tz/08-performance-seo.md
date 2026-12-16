# 08. Скорость, SEO, PWA

---

## PERF-1. Скорость

**Статус:** готово. **Зависит от:** DES-2.

**Сделано:**
- Копии картинок в Storage (ресайза на бесплатном плане нет): `small/` 200 px
  (stories, корзина, админка), `thumbs/` 480 px (карточки), `md/` 640 px (товар).
  Создаются при загрузке в админке (`IMAGE_VARIANTS` в `src/lib/imageUpload.ts`),
  для старых — `node scripts/make-thumbnails.mjs` (`--force` — пересоздать).
  Нет копии — показывается оригинал. Менять размеры — только новой папкой (CDN кэш на год).
- Первые 2 карточки — `fetchpriority="high"`, остальные грузятся у экрана
  (IntersectionObserver); у картинок `width/height`, у фото товара `srcset/sizes`.
- `index.html`: каркас шапки до запуска JS; скрипт заранее запрашивает данные
  первого экрана (главная / товар) и предзагружает главную картинку — приложение
  подхватывает ответ (`takePrefetched` в `src/lib/supabaseClient.ts`).
- Анонимные GET к REST идут без CORS-preflight (ключ в адресе); убран `count=exact`;
  публичные маршруты не ждут сессию; главная, товар и layout — в основном чанке.
- Шрифты Manrope/Unbounded — свои (`@fontsource-variable`), грузятся после
  главной картинки (`src/lib/fonts.ts`).
- `staleTime` 5 мин для каталога, товара, категорий, stories, настроек сайта.
- Бандл: тяжелее всего supabase-js (48 КБ gzip, не делится); vee-validate и zod —
  только в чанках страниц с формами.

**Итог Lighthouse (мобильный, `vite preview`, 5 прогонов):** главная 89–93,
товар 86–90 (было 77). Ограничение — задержка Supabase (~0,5 с на запрос),
для товара данные и фото идут подряд. Дожать в OPS-1: отдавать каталог и
картинки через свой домен с кэшем на Vercel.

**Сделать:** Lighthouse главной и товара; `loading="lazy"` и размеры у картинок;
разбор бандла (supabase-js и vee-validate — самые тяжёлые части);
кэширование запросов (`staleTime` в Vue Query для каталога).

**Критерии приёмки:** Lighthouse Performance не ниже 90 на мобильном профиле.

---

## PERF-2. SEO

**Статус:** готово.

**Сделано:**
- `title`/`description` каждой страницы — `meta` маршрута в `src/router/index.ts`,
  ставит `setPageMeta` (`src/lib/seo.ts`); товар — по названию и описанию товара.
- `index.html`: `lang="ru"`, description, Open Graph по умолчанию, картинка
  бренда `public/og-image.png` (1200×630). Полный адрес картинки — из
  `VITE_SITE_URL` (на Vercel сам берётся домен продакшена, `vite.config.ts`).
- Превью товара в мессенджерах: боты не запускают JS, поэтому `vercel.json`
  отправляет ботов (по User-Agent) с `/product/:id` в функцию `api/page-meta.ts`:
  она берёт `index.html` и подставляет название, описание с ценой и фото
  (копия 640 px). Люди получают обычный статический `index.html`.
- `robots.txt` и `sitemap.xml` — функции `api/robots.ts`, `api/sitemap.ts`
  (домен из запроса). В `npm run dev`/`preview` их отдаёт плагин в `vite.config.ts`.
- Тест: `e2e/seo.spec.ts`.

**Итог Lighthouse (мобильный, `vite preview`):** SEO 100 на главной и товаре.
Превью в Telegram/WhatsApp проверить после деплоя (OPS-1).

**Сделать:** `<title>` и `description` для каждого маршрута, Open Graph для
товара, `robots.txt`, `sitemap.xml`, `lang="ru"`.

**Критерии приёмки:** Lighthouse SEO не ниже 95; при отправке ссылки на товар
в мессенджер показывается фото и название.

---

## PERF-3. PWA

**Статус:** готово. **Зависит от:** DES-1 (нужны иконки бренда).

**Сделано:**
- `vite-plugin-pwa` (настройки — `pwa()` в `vite.config.ts`): manifest
  (название, `standalone`, тёмный `theme_color` #110f0e), автообновление SW.
- Иконки в `public/pwa/` (192, 512, maskable 512 на жёлтом фоне, apple-touch-icon
  180) — из логотипа `public/favicon.svg` скриптом `node scripts/make-pwa-icons.mjs`.
  В `index.html` — `apple-touch-icon`, `theme-color`, мета для iOS.
- Service worker хранит оболочку приложения (JS, CSS, шрифты латиница+кириллица,
  иконки) и фото товаров из Storage (CacheFirst, 30 дней, до 150 шт.).
  Страницы всегда из сети (в `index.html` свежие ключи и заготовка запроса),
  данные Supabase не кэшируются (цены, статусы заказов).
- Без сети любая страница показывает `public/offline.html` (тема как в
  приложении, кнопка «Повторить», сама перезагружается при появлении сети).
- В `npm run dev` SW выключен — проверять в `npm run build && npm run preview`.

**Проверено (`vite preview`, Chrome):** manifest без ошибок, ошибок
установки нет (`Page.getInstallabilityErrors` пуст), SW активен, офлайн —
офлайн-страница на 375 и 1280 px. Установку на реальный телефон проверить
после деплоя (OPS-1): PWA работает только по HTTPS.

**Сделать:** `vite-plugin-pwa`, manifest, иконки, офлайн-страница.

**Критерии приёмки:** сайт устанавливается на телефон как приложение.
