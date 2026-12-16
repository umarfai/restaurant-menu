import { test, expect } from "@playwright/test";
import {
  addFirstProductToCart,
  hasTestAdmin,
  hasTestUser,
  login,
  orderCard,
  placeOrder,
  testAdmin,
} from "./helpers";

test("покупатель видит смену статуса без перезагрузки и уведомление", async ({ browser }) => {
  test.skip(!hasTestUser || !hasTestAdmin, "Нет E2E_USER_* / E2E_ADMIN_* в .env.test");
  test.setTimeout(60_000);

  // Покупатель оформляет заказ и остаётся на странице истории
  const userCtx = await browser.newContext();
  const userPage = await userCtx.newPage();
  await login(userPage);
  await addFirstProductToCart(userPage);
  const address = await placeOrder(userPage);
  const card = orderCard(userPage, address);
  await expect(card).toContainText("Ожидает");

  // Админ переводит заказ в «Готовится»
  const adminCtx = await browser.newContext();
  const adminPage = await adminCtx.newPage();
  await login(adminPage, "/admin/orders", testAdmin);
  const row = adminPage.getByTestId("admin-order").filter({ hasText: address });
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Готовится" }).click();
  await expect(row.locator("select")).toHaveValue("processing");

  // Покупатель видит новый статус и уведомление без reload
  await expect(card).toContainText("Готовится", { timeout: 15_000 });
  await expect(userPage.getByText("Новый статус: Готовится")).toBeVisible();
  await expect(card.getByRole("button", { name: "Отменить заказ" })).toHaveCount(0);

  // Уборка: закрываем тестовый заказ
  await row.locator("select").selectOption("cancelled");
  await expect(row.locator("select")).toHaveValue("cancelled");

  await userCtx.close();
  await adminCtx.close();
});
