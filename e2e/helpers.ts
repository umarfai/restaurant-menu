import { expect, type Page } from "@playwright/test";

export const testUser = {
  email: process.env.E2E_USER_EMAIL ?? "",
  password: process.env.E2E_USER_PASSWORD ?? "",
};

export const hasTestUser = Boolean(testUser.email && testUser.password);

/** Карточки товаров на главной */
export function productCards(page: Page) {
  return page.locator(".pizza-card");
}

/** Вход через форму /auth/login */
export async function login(page: Page, redirect = "/"): Promise<void> {
  await page.goto(`/auth/login?redirect=${encodeURIComponent(redirect)}`);
  await page.getByPlaceholder("you@example.com").fill(testUser.email);
  await page.getByPlaceholder("••••••").fill(testUser.password);
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page).toHaveURL(new RegExp(`${redirect.replace(/\//g, "\\/")}$`));
}

/** Добавить первый товар с главной в корзину, вернуть его название */
export async function addFirstProductToCart(page: Page): Promise<string> {
  await page.goto("/");
  const card = productCards(page).first();
  await expect(card).toBeVisible();
  const name = (await card.locator("h3").innerText()).trim();
  await card.getByRole("button", { name: "В корзину" }).click();
  return name;
}
