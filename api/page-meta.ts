/**
 * Превью ссылки на товар для ботов (PERF-2): мессенджеры и поисковики не
 * запускают JS, поэтому title, description и Open Graph (фото, название)
 * подставляются в index.html на сервере.
 *
 * Сюда ведёт rewrite из vercel.json: /product/:id → /api/page-meta?product=:id,
 * только для User-Agent ботов. Люди получают обычный статический index.html.
 * Без своих импортов: каждая функция в api/ — отдельный файл для Vercel.
 */
const SITE_NAME = "Печь & Сыр";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DESCRIPTION_MAX = 160;

type Product = { name: string; description: string; price: number; image_url: string };
type PageMeta = { title: string; description: string; image: string; url: string; type: string };

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function toDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > DESCRIPTION_MAX ? `${clean.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…` : clean;
}

const formatPrice = (price: number) =>
  `${new Intl.NumberFormat("ru-RU").format(Math.round(price))} ₸`;

async function loadProduct(id: string): Promise<Product | null> {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) return null;
  try {
    const res = await fetch(
      `${base}/rest/v1/products?select=name,description,price,image_url&id=eq.${id}`,
      { headers: { apikey: key } },
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Product[];
    return rows[0] ?? null;
  } catch {
    return null;
  }
}

/** Фото для превью: копия 640 px из Storage (лёгкая), иначе оригинал, иначе картинка бренда */
function productImage(src: string, origin: string): string {
  const storage = `${process.env.VITE_SUPABASE_URL}/storage/v1/object/public/products/`;
  if (src.startsWith(storage)) return `${storage}md/${src.slice(storage.length)}`;
  if (/^https?:\/\//.test(src)) return src;
  return `${origin}/og-image.png`;
}

/** Собранный index.html сайта; не получилось — минимальная страница (ботам хватит) */
async function loadTemplate(origin: string): Promise<string> {
  try {
    const res = await fetch(`${origin}/index.html`);
    if (res.ok) return await res.text();
  } catch {
    // ниже — запасной вариант
  }
  return '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8" /></head><body></body></html>';
}

function renderMeta(meta: PageMeta): string {
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const image = escapeHtml(meta.image);
  const url = escapeHtml(meta.url);
  return [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_NAME)}" />`,
    `<meta property="og:locale" content="ru_RU" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n    ");
}

/** Убирает из шаблона старые title/description/OG и вставляет новые */
function injectMeta(html: string, meta: PageMeta): string {
  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>\s*/i, "")
    .replace(/<link\s+rel="canonical"[^>]*>\s*/gi, "")
    .replace(/<meta\s+(?:name="description"|property="og:[^"]*"|name="twitter:[^"]*")[^>]*>\s*/gi, "");
  return cleaned.replace("</head>", `  ${renderMeta(meta)}\n  </head>`);
}

export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const origin = url.origin;
  const id = url.searchParams.get("product") ?? "";

  const [template, product] = await Promise.all([
    loadTemplate(origin),
    UUID.test(id) ? loadProduct(id) : Promise.resolve(null),
  ]);

  const meta: PageMeta = product
    ? {
        title: `${product.name} — ${SITE_NAME}`,
        description: toDescription(
          [product.description.trim().replace(/[.!?…]+$/, ""), `Цена ${formatPrice(product.price)}`]
            .filter(Boolean)
            .join(". ") + `. Доставка от «${SITE_NAME}».`,
        ),
        image: productImage(product.image_url, origin),
        url: `${origin}/product/${id.toLowerCase()}`,
        type: "product",
      }
    : {
        title: `Товар не найден — ${SITE_NAME}`,
        description: "Такого товара нет в меню. Посмотрите другие пиццы и закуски.",
        image: `${origin}/og-image.png`,
        url: `${origin}/`,
        type: "website",
      };

  return new Response(injectMeta(template, meta), {
    status: product ? 200 : 404,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // Кэш на CDN Vercel: 10 минут, потом ещё сутки отдаётся старое, пока обновляется
      "Cache-Control": "public, max-age=0, s-maxage=600, stale-while-revalidate=86400",
    },
  });
}
