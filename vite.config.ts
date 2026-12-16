import { defineConfig, loadEnv, type Connect, type Plugin } from "vite";
import vue from "@vitejs/plugin-vue";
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

export default defineConfig(({ mode }) => {
  // Функциям api/ нужны ключи Supabase из .env (на Vercel — из настроек проекта)
  Object.assign(process.env, { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env });
  return {
    plugins: [vue(), seoFiles()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
  };
});
