import { test, expect } from "@playwright/test";
import { addFirstProductToCart, hasTestUser, login } from "./helpers";

test.describe("покупатель", () => {
  test.skip(!hasTestUser, "Нет E2E_USER_EMAIL / E2E_USER_PASSWORD в .env.test");

  test("вход → оформление → заказ в истории → отмена", async ({ page }) => {
    await login(page);
    const name = await addFirstProductToCart(page);

    await page.goto("/checkout");
    // Ждём, пока догрузятся сессия и корзина, иначе форма перерисуется и сбросит поля
    await page.waitForLoadState("networkidle");
    const address = `e2e ул. Тестовая, д. ${Date.now()}`;
    const fields: Array<[string, string]> = [
      ["ул. Примерная, д. 1, кв. 10", address],
      ["Москва", "Москва"],
      ["101000", "101000"],
    ];
    for (const [placeholder, value] of fields) {
      const input = page.getByPlaceholder(placeholder);
      await input.fill(value);
      await expect(input).toHaveValue(value);
    }
    await page.getByRole("button", { name: "Подтвердить заказ" }).click();

    await expect(page).toHaveURL(/\/orders$/);
    const card = page.locator("div.rounded-lg.border.bg-card", { hasText: address });
    await expect(card).toBeVisible();
    await expect(card).toContainText(name);

    page.once("dialog", (d) => d.accept());
    await card.getByRole("button", { name: "Отменить заказ" }).click();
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
