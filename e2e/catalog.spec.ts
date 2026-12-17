import { test, expect } from "@playwright/test";
import { productCards } from "./helpers";

test("главная: товары загружаются, фильтр по категории работает", async ({ page }) => {
  // Ответ БД по категории: все товары на странице из неё. Слушаем с самого
  // начала — главная заранее подгружает категории в фоне
  const responsePromise = page.waitForResponse(
    (r) =>
      r.url().includes("/rest/v1/products") &&
      r.url().includes(`category=eq.${encodeURIComponent("Напитки")}`),
  );
  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();

  const tab = page.locator(".cat-nav-item", { hasText: /^\s*Напитки\s*$/ });
  await tab.click();
  const response = await responsePromise;

  await expect(tab).toHaveClass(/active/);
  await expect(page).toHaveURL(/category=/);
  const rows = (await response.json()) as Array<{ name: string; category: string }>;
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every((r) => r.category === "Напитки")).toBe(true);

  await expect(productCards(page).first().locator("h3")).toHaveText(rows[0].name);
});

test("главная: ошибка загрузки меню и повтор", async ({ page }) => {
  // Первые запросы товаров падают (с учётом повторов vue-query), потом сеть «возвращается»
  let fail = true;
  // /sb-rest/products — заготовка первого экрана через наш домен (index.html, OPS-1)
  await page.route(/\/(rest\/v1|sb-rest)\/products/, (route) =>
    fail ? route.fulfill({ status: 500, body: "{}" }) : route.continue(),
  );
  await page.goto("/");

  const error = page.getByTestId("state-error");
  await expect(error).toContainText("Не удалось загрузить меню", { timeout: 15_000 });

  fail = false;
  await error.getByRole("button", { name: "Повторить" }).click();
  await expect(productCards(page).first()).toBeVisible();
  await expect(error).toHaveCount(0);
});

test("товар: несуществующий id — состояние «не найдено»", async ({ page }) => {
  await page.goto("/product/00000000-0000-0000-0000-000000000000");
  await expect(page.getByTestId("state-empty")).toContainText("Товар не найден");
});
