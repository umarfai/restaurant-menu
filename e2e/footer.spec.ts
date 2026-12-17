import { test, expect, type Page } from "@playwright/test";
import { hasTestAdmin, login, productCards, testAdmin } from "./helpers";

// UX-5: мессенджеры в подвале. Ответ website_settings подменяем — живые настройки не трогаем
async function mockSiteSettings(page: Page, social: Record<string, string>): Promise<void> {
  await page.route(/\/rest\/v1\/website_settings/, async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as unknown;
    const rows = Array.isArray(body) ? body : body ? [body] : [];
    const row = (rows[0] as { setting_value?: Record<string, unknown> } | undefined) ?? {};
    const patched = {
      setting_key: "site_settings",
      setting_value: { ...row.setting_value, ...social },
    };
    await route.fulfill({ response, json: Array.isArray(body) ? [patched] : patched });
  });
}

// Подменённый запрос может ещё идти, когда тест закончился — снимаем подмену без ошибки
test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

function footer(page: Page) {
  return page.locator("footer");
}

test("подвал: заполненные WhatsApp, Telegram, Instagram — рабочие ссылки", async ({ page }) => {
  await mockSiteSettings(page, {
    whatsapp: "+77011234567",
    telegram: "@pech_i_syr",
    instagram: "pech.i.syr",
  });
  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();

  const wa = footer(page).getByRole("link", { name: "Написать в WhatsApp" });
  const tg = footer(page).getByRole("link", { name: "Написать в Telegram" });
  const ig = footer(page).getByRole("link", { name: "Мы в Instagram" });
  await expect(wa).toHaveAttribute("href", "https://wa.me/77011234567");
  await expect(tg).toHaveAttribute("href", "https://t.me/pech_i_syr");
  await expect(ig).toHaveAttribute("href", "https://instagram.com/pech.i.syr");
  for (const link of [wa, tg, ig]) {
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener");
  }
  await expect(footer(page).locator('a[href="#"]')).toHaveCount(0);
});

test("подвал: пустые и неверные поля — иконок нет", async ({ page }) => {
  await mockSiteSettings(page, { whatsapp: "", telegram: "", instagram: "javascript:alert(1)" });
  await page.goto("/");
  await expect(productCards(page).first()).toBeVisible();

  await expect(footer(page).getByTestId("footer-social")).toHaveCount(0);
  await expect(footer(page).locator('a[href="#"]')).toHaveCount(0);
});

test("админ: неверный номер WhatsApp не сохраняется", async ({ page }) => {
  test.skip(!hasTestAdmin, "Нет E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD в .env.test");
  await login(page, "/admin/settings", testAdmin);

  const saves: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && r.url().includes("website_settings")) saves.push(r.url());
  });

  const whatsapp = page.getByLabel("WhatsApp", { exact: true });
  await whatsapp.fill("8701123");
  await page.getByRole("button", { name: "Сохранить настройки сайта" }).click();
  await expect(page.getByText("Номер в формате +7XXXXXXXXXX")).toBeVisible();
  await expect(whatsapp).toHaveAttribute("aria-invalid", "true");
  expect(saves).toEqual([]);
});
