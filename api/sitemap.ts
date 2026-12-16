/**
 * sitemap.xml (PERF-2): главная и все активные товары.
 * Rewrite в vercel.json: /sitemap.xml → /api/sitemap. Адрес сайта берётся из
 * запроса, поэтому работает на любом домене (vercel.app или свой).
 */
type Row = { id: string; created_at: string };

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function loadProducts(): Promise<Row[]> {
  const base = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!base || !key) return [];
  try {
    // RLS отдаёт гостю только активные товары
    const res = await fetch(`${base}/rest/v1/products?select=id,created_at&order=created_at.desc`, {
      headers: { apikey: key },
    });
    return res.ok ? ((await res.json()) as Row[]) : [];
  } catch {
    return [];
  }
}

export async function GET(request: Request): Promise<Response> {
  const origin = new URL(request.url).origin;
  const products = await loadProducts();

  const urls = [
    `  <url><loc>${escapeXml(`${origin}/`)}</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
    ...products.map(
      (p) =>
        `  <url><loc>${escapeXml(`${origin}/product/${p.id}`)}</loc><lastmod>${p.created_at.slice(0, 10)}</lastmod><priority>0.8</priority></url>`,
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
