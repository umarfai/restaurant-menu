import { test, expect, type Page } from "@playwright/test";
import { addFirstProductToCart, hasTestUser, login } from "./helpers";

// Только для мобильного проекта (375 px)
test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "проверка мобильной версии");
});

function tabBar(page: Page) {
  return page.getByRole("navigation", { name: "Основная навигация" });
}

async function expectNoHorizontalScroll(page: Page): Promise<void> {
  // Строкой: в e2e нет DOM-типов, код выполняется в браузере
  const overflow = await page.evaluate<number>(
    "document.documentElement.scrollWidth - document.documentElement.clientWidth",
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("нижняя панель и плавающая кнопка корзины", async ({ page }, testInfo) => {
  await addFirstProductToCart(page);

  const bar = tabBar(page);
  await expect(bar).toBeVisible();
  for (const name of ["Меню", "Поиск", "Корзина", "Профиль"]) {
    const box = await bar.getByRole("link", { name }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
  }

  const floating = page.getByTestId("floating-cart");
  await expect(floating).toBeVisible();
  await expect(floating).toContainText("₽");

  // Категории прилипают под шапкой
  await page.mouse.wheel(0, 800);
  await expect
    .poll(async () => (await page.getByTestId("category-bar").boundingBox())?.y)
    .toBe(64);

  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath("home-375.png") });

  // Поиск: фокус в поле
  await bar.getByRole("link", { name: "Поиск" }).click();
  await expect(page.locator("#search")).toBeFocused();

  // Корзина доступна с любого экрана
  await floating.click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(floating).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath("cart-375.png") });
});

test("оформление заказа без горизонтальной прокрутки", async ({ page }, testInfo) => {
  test.skip(!hasTestUser, "нет тестового пользователя в .env.test");
  await login(page);
  await addFirstProductToCart(page);
  await tabBar(page).getByRole("link", { name: "Корзина" }).click();
  await expect(page).toHaveURL(/\/cart$/);

  await page.goto("/checkout");
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "Подтвердить заказ" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await page.screenshot({ path: testInfo.outputPath("checkout-375.png"), fullPage: true });
});
