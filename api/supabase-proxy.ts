/**
 * Supabase через наш домен с кэшем CDN Vercel (OPS-1): убирает из первого
 * экрана отдельное соединение к Supabase.
 *
 * Rewrites в vercel.json:
 *   /sb-img/<путь>      → ?kind=img&path=<путь>  — публичные файлы Storage
 *   /sb-rest/products?… → ?kind=rest&…           — запрос товаров гостя (index.html)
 *
 * Прямой rewrite на Supabase не кэшируется: Supabase ставит cookie Cloudflare
 * (set-cookie), а ответы с cookie CDN не хранит. Здесь cookie отбрасывается.
 * Локально те же пути проксирует Vite (vite.config.ts).
 */
const IMAGE_PATH = /^[\w-]+\/[\w./-]+\.(webp|png|jpe?g|svg)$/i;

const errorResponse = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });

async function proxy(upstream: string, cache: string, cdnCache: string): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(upstream);
  } catch {
    return errorResponse(502);
  }
  if (!res.ok) return errorResponse(res.status);
  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      "Cache-Control": cache,
      "CDN-Cache-Control": cdnCache,
    },
  });
}

export function GET(request: Request): Promise<Response> | Response {
  const base = process.env.VITE_SUPABASE_URL;
  if (!base) return errorResponse(500);
  const params = new URL(request.url).searchParams;
  const kind = params.get("kind");

  if (kind === "img") {
    const path = params.get("path") ?? "";
    if (!IMAGE_PATH.test(path) || path.includes("..")) return errorResponse(404);
    // Адреса файлов не меняются (новое фото — новое имя), поэтому кэш долгий
    return proxy(
      `${base}/storage/v1/object/public/${path}`,
      "public, max-age=86400",
      "max-age=2592000",
    );
  }

  if (kind === "rest") {
    params.delete("kind");
    // Гостю RLS отдаёт только активные товары; цены заказа считает сервер (SEC-3).
    // Правки админа видны гостям не позже чем через 30 с (OPS-4): CDN отдаёт
    // копию 10 с, ещё 20 с — старую копию, пока в фоне берёт новую.
    // Supabase получает не больше одного запроса в 10 с на адрес.
    return proxy(
      `${base}/rest/v1/products?${params}`,
      "no-cache",
      "max-age=10, stale-while-revalidate=20",
    );
  }

  return errorResponse(404);
}
