import { test, expect, type Page } from "@playwright/test";
import { existsSync } from "node:fs";
import { hasTestAdmin, login, productCards, testAdmin } from "./helpers";

// Свой Storage — из .env (тот же, что у приложения)
if (existsSync(".env")) process.loadEnvFile(".env");
const supabaseHost = new URL(process.env.VITE_SUPABASE_URL ?? "http://invalid").host;

/** Собирает все запросы картинок на чужие домены */
function watchForeignImages(page: Page): string[] {
  const foreign: string[] = [];
  page.on("request", (req) => {
    if (req.resourceType() !== "image") return;
    const url = new URL(req.url());
    if (url.protocol === "data:" || url.protocol === "blob:") return;
    if (url.hostname === "localhost" || url.host === supabaseHost) return;
    foreign.push(req.url());
  });
  return foreign;
}

test("картинки грузятся только со своего домена и Supabase Storage", async ({ page }) => {
  const foreign = watchForeignImages(page);

  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();
  // Прокрутка, чтобы сработали lazy-картинки
  await page.mouse.wheel(0, 20_000);
  await page.waitForLoadState("networkidle");

  await productCards(page).first().locator("a").first().click();
  await expect(page).toHaveURL(/\/product\//);
  await page.waitForLoadState("networkidle");

  expect(foreign).toEqual([]);
});

// Картинка 2×2 PNG — браузер сожмёт её в WebP перед загрузкой
const PNG_2x2 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEElEQVR4nGP4c0gaiBggFAA3TgdlFu7IvQAAAABJRU5ErkJggg==",
  "base64",
);

test("админ загружает фото товара в Storage (WebP)", async ({ page }) => {
  test.skip(!hasTestAdmin, "Нет E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD в .env.test");
  await login(page, "/admin/catalog", testAdmin);

  await page.getByRole("button", { name: /Добавить товар/ }).click();
  await page.locator("#product-image").setInputFiles({
    name: "pizza.png",
    mimeType: "image/png",
    buffer: PNG_2x2,
  });

  const preview = page.getByAltText("Превью");
  await expect(preview).toHaveAttribute(
    "src",
    new RegExp(`^https://${supabaseHost}/storage/v1/object/public/products/products/.+\\.webp$`),
  );
  const src = (await preview.getAttribute("src")) ?? "";
  const res = await page.request.get(src);
  expect(res.ok()).toBe(true);
  expect(res.headers()["content-type"]).toBe("image/webp");

  // Рядом с оригиналом — уменьшенные копии (PERF-1)
  const [base, path] = src.split("/object/public/products/");
  const variants = ["small", "thumbs", "md"].map((dir) => `${dir}/${path}`);
  for (const variant of variants) {
    const copy = await page.request.get(`${base}/object/public/products/${variant}`);
    expect(copy.ok(), variant).toBe(true);
  }

  // Убираем тестовые файлы из Storage (удалять может только админ) и закрываем форму
  const status = await page.evaluate(
    `(async () => {
      const key = Object.keys(localStorage).find((k) => k.endsWith("-auth-token"));
      const token = JSON.parse(localStorage.getItem(key)).access_token;
      const res = await fetch("${process.env.VITE_SUPABASE_URL}/storage/v1/object/products", {
        method: "DELETE",
        headers: {
          Authorization: "Bearer " + token,
          apikey: "${process.env.VITE_SUPABASE_ANON_KEY}",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prefixes: ${JSON.stringify([path, ...variants])} }),
      });
      return res.status + " " + (await res.text());
    })()`,
  );
  expect(status).toMatch(/^200/);
  await page.getByRole("button", { name: "Отмена" }).click();
});
