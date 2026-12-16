import { test, expect } from "@playwright/test";
import { productCards } from "./helpers";

// SEO (PERF-2): title/description по страницам, robots.txt и sitemap.xml
test("title и description: главная, товар, корзина", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Печь & Сыр — пиццерия");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Печь & Сыр/);

  const card = productCards(page).first();
  const name = (await card.locator("h3").textContent())?.trim() ?? "";
  await card.locator("h3").click();
  await expect(page).toHaveURL(/\/product\//);
  await expect(page).toHaveTitle(`${name} — Печь & Сыр`);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", `${name} — Печь & Сыр`);
  await expect(page.locator('meta[name="description"]')).toHaveCount(1);

  await page.goto("/cart");
  await expect(page).toHaveTitle("Корзина — Печь & Сыр");
});

test("robots.txt и sitemap.xml", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.headers()["content-type"]).toContain("text/plain");
  const text = await robots.text();
  expect(text).toContain("Disallow: /admin");
  expect(text).toMatch(/Sitemap: https?:\/\/.+\/sitemap\.xml/);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  expect(await sitemap.text()).toMatch(/<loc>https?:\/\/[^<]+\/product\/[0-9a-f-]{36}<\/loc>/);
});
