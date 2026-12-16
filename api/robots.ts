/**
 * robots.txt (PERF-2): закрывает личные страницы и админку, указывает sitemap.
 * Rewrite в vercel.json: /robots.txt → /api/robots. Функция, а не файл в public/,
 * потому что адрес sitemap должен быть полным, а домен берётся из запроса.
 */
export function GET(request: Request): Response {
  const origin = new URL(request.url).origin;
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /cart
Disallow: /checkout
Disallow: /profile
Disallow: /orders
Disallow: /wishlist
Disallow: /auth

Sitemap: ${origin}/sitemap.xml
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
