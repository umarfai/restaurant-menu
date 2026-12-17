import { test, expect } from "@playwright/test";
import { hasTestAdmin, login, testAdmin } from "./helpers";

test("stories: категория выбирается из списка всех категорий", async ({ page }) => {
  test.skip(!hasTestAdmin, "Нет E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD в .env.test");
  await login(page, "/admin/content", testAdmin);
  const select = page.locator("select#story-category");
  await expect(select).toHaveValue("Пиццы");
  const options = await select.locator("option").allInnerTexts();
  expect(options.map((o) => o.trim())).toEqual(
    expect.arrayContaining(["Пиццы", "Комбо", "Напитки"]),
  );
  await select.selectOption("Комбо");
  await expect(select).toHaveValue("Комбо");
  if (test.info().project.name !== "mobile") {
    await page.locator("#story-category").scrollIntoViewIfNeeded();
    await page.screenshot({ path: test.info().outputPath("admin-stories.png") });
  }
});
