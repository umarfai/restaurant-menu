import { test, expect, type Page } from "@playwright/test";
import { hasTestUser, login, orderCard, placeOrder, productCards } from "./helpers";

/** Открыть страницу первой пиццы, вернуть её название */
async function openFirstPizza(page: Page): Promise<string> {
  await page.goto("/");
  await page.locator(".cat-nav-item", { hasText: /^\s*Пиццы\s*$/ }).click();
  const card = productCards(page).first();
  await expect(card).toBeVisible();
  const name = (await card.locator("h3").innerText()).trim();
  await card.locator("a").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
  await expect(page.getByRole("radiogroup", { name: "Размер" })).toBeVisible();
  return name;
}

/** Цена на странице товара в тенге */
async function shownPrice(page: Page): Promise<number> {
  const text = await page.getByTestId("product-price").innerText();
  return Number(text.replace(/\D/g, ""));
}

/** Одна пицца в двух вариантах: маленькая и большая на тонком тесте с говядиной */
async function addTwoVariants(page: Page): Promise<string> {
  const name = await openFirstPizza(page);
  const sizes = page.getByRole("radiogroup", { name: "Размер" });

  await sizes.getByRole("radio", { name: /Маленькая/ }).click();
  const small = await shownPrice(page);
  await page.getByRole("button", { name: "В корзину" }).click();
  // Окно товара закрывается после добавления (как у Dodo) — открываем снова
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await productCards(page)
    .filter({ has: page.locator("h3", { hasText: new RegExp(`^\\s*${escaped}\\s*$`) }) })
    .first()
    .locator("a")
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);

  await sizes.getByRole("radio", { name: /Большая/ }).click();
  const large = await shownPrice(page);
  expect(large).toBeGreaterThan(small);

  await page.getByRole("radiogroup", { name: "Тесто" }).getByRole("radio", { name: "Тонкое" }).click();
  await page.getByRole("button", { name: /Говядина/ }).click();
  // Цена пересчитывается сразу
  await expect.poll(() => shownPrice(page)).toBeGreaterThan(large);
  await page.getByRole("button", { name: "В корзину" }).click();
  return name;
}

test("одна пицца в двух размерах — две строки в корзине", async ({ page }) => {
  const name = await addTwoVariants(page);
  await page.goto("/cart");
  const rows = page.locator("div.border", { has: page.getByRole("heading", { name }) });
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText("Маленькая");
  await expect(rows.nth(1)).toContainText("Большая");
  await expect(rows.nth(1)).toContainText("+ Говядина халяль");
});

test.describe("покупатель", () => {
  test.skip(!hasTestUser, "Нет E2E_USER_EMAIL / E2E_USER_PASSWORD в .env.test");

  test("сумма заказа на сервере совпадает с суммой в корзине", async ({ page }) => {
    test.setTimeout(60_000);
    await login(page);
    await addTwoVariants(page);

    await page.goto("/cart");
    const cartTotal = (await page.getByText("Итого:").locator("..").innerText()).replace(
      /\D/g,
      "",
    );

    const address = await placeOrder(page);
    const card = orderCard(page, address);
    await expect(card).toContainText("Большая");
    await expect(card).toContainText("+ Говядина халяль");
    const orderTotal = (await card.getByText("Итого").locator("..").innerText()).replace(
      /\D/g,
      "",
    );
    expect(orderTotal).toBe(cartTotal);

    // Убираем тестовый заказ
    await card.getByRole("button", { name: "Отменить заказ" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Отменить заказ" }).click();
    await expect(card).toContainText("Отменён");
  });
});
