import { test, expect } from "@playwright/test";
import { productCards } from "./helpers";

test("главная: товары загружаются, фильтр по категории работает", async ({ page }) => {
  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();

  const tab = page.locator(".cat-nav-item", { hasText: /^\s*Напитки\s*$/ });
  // Ответ БД по категории: все товары на странице из неё
  const responsePromise = page.waitForResponse(
    (r) => r.url().includes("/rest/v1/products") && r.url().includes("category=eq."),
  );
  await tab.click();
  const response = await responsePromise;

  await expect(tab).toHaveClass(/active/);
  await expect(page).toHaveURL(/category=/);
  const rows = (await response.json()) as Array<{ name: string; category: string }>;
  expect(rows.length).toBeGreaterThan(0);
  expect(rows.every((r) => r.category === "Напитки")).toBe(true);

  await expect(productCards(page).first().locator("h3")).toHaveText(rows[0].name);
});
