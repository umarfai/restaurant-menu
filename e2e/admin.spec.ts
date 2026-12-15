import { test, expect } from "@playwright/test";
import { hasTestUser, login } from "./helpers";

const sections = ["catalog", "orders", "users", "analytics", "content", "settings"];

test.describe("разделы админки по прямой ссылке", () => {
  for (const section of sections) {
    test(`гость с /admin/${section} уходит на вход с возвратом`, async ({ page }) => {
      await page.goto(`/admin/${section}`);
      await expect(page).toHaveURL(/\/auth\/login/);
      expect(new URL(page.url()).searchParams.get("redirect")).toBe(`/admin/${section}`);
    });
  }

  test("обычный пользователь не попадает в /admin/orders", async ({ page }) => {
    test.skip(!hasTestUser, "Нет E2E_USER_EMAIL / E2E_USER_PASSWORD в .env.test");
    await login(page);
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/$/);
  });
});
