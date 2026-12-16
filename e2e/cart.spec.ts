import { test, expect } from "@playwright/test";
import { addFirstProductToCart } from "./helpers";

test("товар → в корзину → изменение количества", async ({ page }) => {
  const name = await addFirstProductToCart(page);

  await page.goto("/cart");
  const row = page.locator("div.border", { has: page.getByRole("heading", { name }) }).first();
  await expect(row).toBeVisible();

  const qty = row.getByTestId("cart-qty");
  await expect(qty).toHaveText("1");

  const minus = row.getByRole("button", { name: /Уменьшить количество/ });
  const plus = row.getByRole("button", { name: /Увеличить количество/ });
  await plus.click();
  await plus.click();
  await expect(qty).toHaveText("3");
  await minus.click();
  await expect(qty).toHaveText("2");

  // Удаление
  await row.getByRole("button", { name: /Удалить из корзины/ }).click();
  await expect(page.getByText("Корзина пуста")).toBeVisible();
});
