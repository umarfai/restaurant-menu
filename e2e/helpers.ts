import { expect, type Page } from "@playwright/test";

export const testUser = {
  email: process.env.E2E_USER_EMAIL ?? "",
  password: process.env.E2E_USER_PASSWORD ?? "",
};

export const hasTestUser = Boolean(testUser.email && testUser.password);

export const testAdmin = {
  email: process.env.E2E_ADMIN_EMAIL ?? "",
  password: process.env.E2E_ADMIN_PASSWORD ?? "",
};

export const hasTestAdmin = Boolean(testAdmin.email && testAdmin.password);

/** Карточки товаров на главной */
export function productCards(page: Page) {
  return page.locator(".pizza-card");
}

/** Вход через форму /auth/login */
export async function login(page: Page, redirect = "/", creds = testUser): Promise<void> {
  await page.goto(`/auth/login?redirect=${encodeURIComponent(redirect)}`);
  await page.getByPlaceholder("you@example.com").fill(creds.email);
  await page.getByPlaceholder("••••••").fill(creds.password);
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

/** Оформить заказ из текущей корзины, вернуть уникальный адрес заказа */
export async function placeOrder(page: Page): Promise<string> {
  await page.goto("/checkout");
  // Ждём, пока догрузятся сессия и корзина, иначе форма перерисуется и сбросит поля
  await page.waitForLoadState("networkidle");
  const address = `e2e ул. Тестовая, д. ${Date.now()}`;
  const fields: Array<[string, string]> = [
    ["ул. Примерная, д. 1, кв. 10", address],
    ["Москва", "Москва"],
    ["101000", "101000"],
  ];
  for (const [placeholder, value] of fields) {
    const input = page.getByPlaceholder(placeholder);
    await input.fill(value);
    await expect(input).toHaveValue(value);
  }
  await page.getByRole("button", { name: "Подтвердить заказ" }).click();
  await expect(page).toHaveURL(/\/orders$/);
  return address;
}

/** Карточка заказа в истории покупателя */
export function orderCard(page: Page, address: string) {
  return page.locator("div.rounded-lg.border.bg-card", { hasText: address });
}
