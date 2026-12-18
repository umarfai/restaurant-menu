import { test, expect } from "@playwright/test";
import { productCards } from "./helpers";

test("stories: открываются на весь экран, листаются и ведут в категорию", async ({ page }) => {
  await page.goto("/");
  const first = page.getByRole("button", { name: /^Открыть историю/ }).first();
  await expect(first).toBeVisible();
  const total = await page.getByRole("button", { name: /^Открыть историю/ }).count();

  await first.click();
  const viewer = page.getByTestId("story-viewer");
  await expect(viewer).toBeVisible();
  const title = viewer.getByRole("heading");
  const firstTitle = await title.innerText();
  // Чёткая картинка загрузилась
  await expect
    .poll(() =>
      viewer
        .locator("img")
        .last()
        .evaluate((el: HTMLImageElement) => el.naturalWidth),
    )
    .toBeGreaterThan(0);

  if (total > 1) {
    // Стрелка вправо — следующая история
    await page.keyboard.press("ArrowRight");
    await expect(title).not.toHaveText(firstTitle);
    await page.keyboard.press("ArrowLeft");
    await expect(title).toHaveText(firstTitle);
  }

  // Кнопка «Смотреть: …» — закрывает просмотр и открывает категорию
  const goButton = viewer.getByRole("button", { name: /^Смотреть:/ });
  const category = (await goButton.innerText()).replace("Смотреть:", "").trim();
  await goButton.click();
  await expect(viewer).toBeHidden();
  await expect(page.locator(".cat-nav-item.active")).toHaveText(category);
  await expect(productCards(page).first()).toBeVisible();

  // Esc закрывает
  await first.click();
  await expect(viewer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
});
