import { test, expect } from "@playwright/test";
import { addFirstProductToCart, hasTestUser, login, orderCard, placeOrder } from "./helpers";

test.describe("покупатель", () => {
  test.skip(!hasTestUser, "Нет E2E_USER_EMAIL / E2E_USER_PASSWORD в .env.test");

  test("вход → оформление → заказ в истории → отмена", async ({ page }) => {
    await login(page);
    const name = await addFirstProductToCart(page);
    const address = await placeOrder(page);

    const card = orderCard(page, address);
    await expect(card).toBeVisible();
    await expect(card).toContainText(name);

    await card.getByRole("button", { name: "Отменить заказ" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("Отменить заказ?");
    await dialog.getByRole("button", { name: "Отменить заказ" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(card.getByRole("button", { name: "Отменить заказ" })).toHaveCount(0);
    await expect(card).toContainText("Отменён");
  });

  test("обычный пользователь не попадает в /admin", async ({ page }) => {
    await login(page);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/$/);
  });
});

test("гость с /admin уходит на вход", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/auth\/login\?redirect=/);
});
