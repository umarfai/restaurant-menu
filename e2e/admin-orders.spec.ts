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

test("админ меняет статус заказа, покупатель видит его в истории", async ({ browser }) => {
  test.skip(!hasTestUser || !hasTestAdmin, "Нет E2E_USER_* / E2E_ADMIN_* в .env.test");
  // Два входа и заказ — в полном прогоне 30 с не всегда хватает
  test.setTimeout(60_000);

  // Покупатель оформляет заказ
  const userCtx = await browser.newContext();
  const userPage = await userCtx.newPage();
  await login(userPage);
  await addFirstProductToCart(userPage);
  const address = await placeOrder(userPage);
  await expect(orderCard(userPage, address)).toContainText("Ожидает");

  // Админ находит его и переводит в «Готовится» одной кнопкой
  const adminCtx = await browser.newContext();
  const adminPage = await adminCtx.newPage();
  await login(adminPage, "/admin/orders", testAdmin);
  const row = adminPage.getByTestId("admin-order").filter({ hasText: address });
  await expect(row).toHaveCount(1);
  await row.getByRole("button", { name: "Готовится" }).click();
  await expect(row.locator("select")).toHaveValue("processing");

  // Фильтр по статусу: заказ есть в «Готовится» и пропал из «Ожидает»
  const statusFilter = adminPage.getByLabel("Фильтр по статусу");
  await statusFilter.selectOption("processing");
  await expect(row).toHaveCount(1);
  await statusFilter.selectOption("pending");
  await expect(row).toHaveCount(0);
  await statusFilter.selectOption("all");

  // Покупатель видит новый статус
  await userPage.reload();
  const card = orderCard(userPage, address);
  await expect(card).toContainText("Готовится");
  await expect(card.getByRole("button", { name: "Отменить заказ" })).toHaveCount(0);

  // Уборка: закрываем тестовый заказ
  await row.locator("select").selectOption("cancelled");
  await expect(row.locator("select")).toHaveValue("cancelled");

  await userCtx.close();
  await adminCtx.close();
});
