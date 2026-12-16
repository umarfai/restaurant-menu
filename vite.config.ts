import { defineConfig, loadEnv, type Connect, type Plugin } from "vite";
import vue from "@vitejs/plugin-vue";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";
import { GET as robots } from "./api/robots";
import { GET as sitemap } from "./api/sitemap";

// Полный адрес сайта для og:image в index.html (%VITE_SITE_URL%).
// На Vercel берётся домен продакшена, локально — пусто (относительная ссылка).
process.env.VITE_SITE_URL ??= process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "";

/**
 * /robots.txt и /sitemap.xml в dev и preview — те же функции из api/,
 * что на Vercel (там их подключает vercel.json). Иначе SPA отдаёт index.html.
 */
function seoFiles(): Plugin {
  const handlers: Record<string, (request: Request) => Response | Promise<Response>> = {
    "/robots.txt": robots,
    "/sitemap.xml": sitemap,
  };
  const middleware: Connect.NextHandleFunction = async (req, res, next) => {
    const handler = handlers[(req.url ?? "").split("?")[0]];
    if (!handler) return next();
    const response = await handler(new Request(`http://${req.headers.host}${req.url}`));
    res.statusCode = response.status;
    response.headers.forEach((value, key) => res.setHeader(key, value));
    res.end(await response.text());
  };
  return {
    name: "seo-files",
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}

/**
 * PWA (PERF-3): manifest, иконки (public/pwa/, scripts/make-pwa-icons.mjs)
 * и service worker. SW хранит только оболочку приложения (JS, CSS, шрифты,
 * иконки) и фото товаров. Страницы (index.html) всегда берутся из сети —
 * в нём свежие ключи и заготовка запроса; без сети показывается offline.html.
 * Данные Supabase не кэшируются: цены и статусы заказов должны быть свежими.
 */
function pwa() {
  return VitePWA({
    registerType: "autoUpdate",
    // иконки уже попадают в кэш через globPatterns
    includeManifestIcons: false,
    manifest: {
      id: "/",
      name: "Печь & Сыр — пиццерия",
      short_name: "Печь & Сыр",
      description: "Пицца из печи, закуски, десерты и напитки с доставкой.",
      lang: "ru",
      start_url: "/",
      scope: "/",
      display: "standalone",
      orientation: "portrait",
      // фон тёмной темы (--background в src/assets/main.css)
      theme_color: "#110f0e",
      background_color: "#110f0e",
      categories: ["food", "shopping"],
      icons: [
        { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png" },
        { src: "/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ],
    },
    workbox: {
      globPatterns: ["**/*.{js,css,woff2,svg,png}", "offline.html"],
      // og-image нужен только ботам мессенджеров; шрифты — только латиница
      // и кириллица (остальные наборы браузер скачает сам, если понадобятся)
      globIgnores: ["og-image.png", "**/*-{latin-ext,cyrillic-ext,greek,vietnamese}-*.woff2"],
      navigateFallback: null,
      runtimeCaching: [
        {
          urlPattern: ({ request }) => request.mode === "navigate",
          handler: "NetworkOnly",
          options: { precacheFallback: { fallbackURL: "/offline.html" } },
        },
        {
          // фото товаров и stories (адреса копий не меняются, см. PERF-1)
          urlPattern: /\/storage\/v1\/object\/public\//,
          handler: "CacheFirst",
          options: {
            cacheName: "images",
            expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
            cacheableResponse: { statuses: [0, 200] },
          },
        },
      ],
    },
  });
}

export default defineConfig(({ mode }) => {
  // Функциям api/ нужны ключи Supabase из .env (на Vercel — из настроек проекта)
  Object.assign(process.env, { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env });
  return {
    plugins: [vue(), seoFiles(), pwa()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  };
});
