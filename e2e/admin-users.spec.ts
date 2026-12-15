import { test, expect, type Page } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addFirstProductToCart,
  hasTestAdmin,
  hasTestUser,
  login,
  testAdmin,
  testUser,
} from "./helpers";

/** Вызов Supabase из браузера от имени вошедшего пользователя (тот же клиент, что у приложения) */
async function tryAsUser(page: Page, action: "self-unblock" | "self-admin" | "rpc-unblock") {
  return page.evaluate(async (action) => {
    // Модуль из dev-сервера Vite (путь строкой — чтобы TypeScript не искал его на диске)
    const modulePath = "/src/lib/supabaseClient.ts";
    const { supabase } = (await import(modulePath)) as { supabase: SupabaseClient };
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const id = user!.id;
    if (action === "rpc-unblock") {
      const { error } = await supabase.rpc("admin_update_user", {
        p_user_id: id,
        p_is_blocked: false,
      });
      return error?.message ?? null;
    }
    const change = action === "self-unblock" ? { is_blocked: false } : { role: "admin" };
    const { error } = await supabase.from("profiles").update(change).eq("id", id);
    return error?.message ?? null;
  }, action);
}

test("админ меняет роль и блокирует пользователя, заблокированный не может заказать", async ({
  browser,
}) => {
  test.skip(!hasTestUser || !hasTestAdmin, "Нет E2E_USER_* / E2E_ADMIN_* в .env.test");
  test.setTimeout(60_000);

  const adminCtx = await browser.newContext();
  const adminPage = await adminCtx.newPage();
  await login(adminPage, "/admin/users", testAdmin);

  // Поиск по email
  await adminPage.getByLabel("Поиск пользователей").fill(testUser.email);
  const row = adminPage.getByTestId("admin-user").filter({ hasText: testUser.email });
  await expect(row).toHaveCount(1);
  await expect(adminPage.getByTestId("admin-user")).toHaveCount(1);

  // Свою роль и блокировку админ менять не может
  await adminPage.getByLabel("Поиск пользователей").fill(testAdmin.email);
  const selfRow = adminPage.getByTestId("admin-user").filter({ hasText: testAdmin.email });
  await expect(selfRow.getByRole("button", { name: "Заблокировать" })).toBeDisabled();
  await adminPage.getByLabel("Поиск пользователей").fill(testUser.email);

  const role = row.getByLabel("Роль пользователя");
  const userCtx = await browser.newContext();
  try {
    // Смена роли туда и обратно
    await role.selectOption("admin");
    await expect(adminPage.getByText("Роль: Администратор")).toBeVisible();
    await expect(role).toHaveValue("admin");
    await role.selectOption("user");
    await expect(role).toHaveValue("user");

    // Блокировка с подтверждением
    await row.getByRole("button", { name: "Заблокировать" }).click();
    await adminPage.getByRole("alertdialog").getByRole("button", { name: "Заблокировать" }).click();
    await expect(row).toContainText("Заблокирован");
    await expect(row.getByRole("button", { name: "Разблокировать" })).toBeVisible();

    // Покупатель: предупреждение на оформлении, заказ отклоняет БД
    const userPage = await userCtx.newPage();
    await login(userPage);
    await addFirstProductToCart(userPage);
    await userPage.goto("/checkout");
    await userPage.waitForLoadState("networkidle");
    await expect(userPage.getByRole("alert").filter({ hasText: "заблокирован" })).toBeVisible();
    await userPage.getByLabel("Телефон", { exact: true }).fill("87011234567");
    await userPage.getByLabel("Адрес", { exact: true }).fill(`e2e blocked ${Date.now()}`);
    await userPage.getByRole("button", { name: "Подтвердить заказ" }).click();
    await expect(userPage.getByText("Аккаунт заблокирован, оформить заказ нельзя")).toBeVisible();
    await expect(userPage).toHaveURL(/\/checkout$/);

    // Покупатель не может снять блокировку или стать админом в обход интерфейса
    expect(await tryAsUser(userPage, "self-unblock")).toContain("Нельзя менять");
    expect(await tryAsUser(userPage, "self-admin")).toContain("Нельзя менять");
    expect(await tryAsUser(userPage, "rpc-unblock")).toContain("Недостаточно прав");
  } finally {
    // Уборка: вернуть роль и снять блокировку
    await adminPage.reload();
    await adminPage.getByLabel("Поиск пользователей").fill(testUser.email);
    await expect(row).toHaveCount(1);
    if ((await role.inputValue()) !== "user") {
      await role.selectOption("user");
      await expect(role).toHaveValue("user");
    }
    const unblock = row.getByRole("button", { name: "Разблокировать" });
    if (await unblock.isVisible()) await unblock.click();
    await expect(row.getByRole("button", { name: "Заблокировать" })).toBeVisible();
    await userCtx.close();
    await adminCtx.close();
  }
});
