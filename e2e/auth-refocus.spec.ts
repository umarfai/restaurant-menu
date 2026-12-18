import { test, expect } from "@playwright/test";
import { hasTestAdmin, login, testAdmin } from "./helpers";

// Возврат на вкладку: Supabase шлёт SIGNED_IN. Раньше наш обработчик внутри
// события ждал другие вызовы Supabase — авторизация зависала, админка не открывалась
test("админка открывается после возврата на вкладку", async ({ page }) => {
  test.skip(!hasTestAdmin, "Нет E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD в .env.test");
  test.skip(test.info().project.name === "mobile", "Сценарий не зависит от ширины экрана");
  await login(page, "/", testAdmin);

  // Имитируем уход и возврат на вкладку несколько раз
  for (let i = 0; i < 3; i++) {
    await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
    await page.waitForTimeout(300);
  }

  await page.getByRole("link", { name: "Админ-панель" }).first().click();
  await expect(page).toHaveURL(/\/admin/, { timeout: 5000 });
  await expect(page.getByRole("heading", { name: "Админ-панель" })).toBeVisible();

  // Разделы тоже открываются после ещё одного возврата
  await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
  await page.getByRole("link", { name: "Заказы" }).first().click();
  await expect(page).toHaveURL(/\/admin\/orders/, { timeout: 5000 });
});
