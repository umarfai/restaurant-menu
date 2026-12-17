import { test, expect, type Page } from "@playwright/test";
import { productCards } from "./helpers";

// UX-6: в каталоге у пиццы «от N» и размеры, у напитков — обычная цена

async function openCategory(page: Page, name: string): Promise<void> {
  await page.goto("/");
  await page.locator(".cat-nav-item", { hasText: new RegExp(`^\\s*${name}\\s*$`) }).click();
  await expect(productCards(page).first()).toBeVisible();
}

const digits = (s: string) => Number(s.replace(/\D/g, ""));

test("пицца: цена «от» совпадает с маленьким размером на странице товара", async ({ page }) => {
  await openCategory(page, "Пиццы");
  const card = productCards(page).first();
  await expect(card.getByTestId("card-sizes")).toHaveText("25 / 30 / 35 см");
  const price = card.getByTestId("card-price");
  await expect(price).toContainText(/^от /);
  const from = digits(await price.innerText());

  await card.locator("a").first().click();
  await page
    .getByRole("radiogroup", { name: "Размер" })
    .getByRole("radio", { name: /Маленькая/ })
    .click();
  await expect.poll(async () => digits(await page.getByTestId("product-price").innerText())).toBe(
    from,
  );
});

test("напиток: обычная цена без «от» и размеров", async ({ page }) => {
  await openCategory(page, "Напитки");
  const card = productCards(page).first();
  await expect(card.getByTestId("card-price")).not.toContainText("от");
  await expect(card.getByTestId("card-sizes")).toHaveCount(0);
});
