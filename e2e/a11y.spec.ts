import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { addFirstProductToCart, productCards } from "./helpers";

// UX-4: автоматическая проверка доступности (axe — тот же движок, что в Lighthouse)
test.use({ contextOptions: { reducedMotion: "reduce" } });

async function expectNoViolations(page: Page): Promise<void> {
  // Посреди анимации появления текст полупрозрачный — axe видит ложный низкий контраст
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== "running"),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const summary = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
  expect(summary).toEqual([]);
}

test("главная без нарушений доступности", async ({ page }) => {
  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();
  await expectNoViolations(page);
});

// По умолчанию тема тёмная — отдельно проверяем светлую
test("главная в светлой теме без нарушений доступности", async ({ page }) => {
  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();
  await page.getByRole("button", { name: "Включить светлую тему" }).click();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expectNoViolations(page);
});

test("товар без нарушений доступности", async ({ page }) => {
  await page.goto("/");
  await productCards(page).first().locator("h3").click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoViolations(page);
});

test("корзина с товаром без нарушений доступности", async ({ page }) => {
  await addFirstProductToCart(page);
  await page.goto("/cart");
  await expect(page.getByRole("button", { name: /Удалить из корзины/ })).toBeVisible();
  await expectNoViolations(page);
});

test("навигация с клавиатуры: пропуск шапки и добавление в корзину", async ({ page }) => {
  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();

  // Первый Tab — ссылка «Перейти к содержимому», Enter переносит фокус в main
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Перейти к содержимому" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();

  // Кнопка «В корзину» доступна с клавиатуры
  const addButton = productCards(page)
    .first()
    .getByRole("button", { name: /В корзину/ });
  await addButton.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Добавлено в корзину")).toBeVisible();
});
