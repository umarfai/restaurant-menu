import { test, expect, type Page } from "@playwright/test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { hasTestAdmin, hasTestUser, login, testAdmin } from "./helpers";

type Expected = Record<"day" | "week" | "month", Record<"revenue" | "orders" | "avg" | "cancelled", string>>;

/** Ожидаемые цифры, посчитанные в браузере прямо из таблицы orders (админ видит все заказы) */
async function expectedFromOrders(page: Page): Promise<Expected> {
  return page.evaluate(async () => {
    const clientPath = "/src/lib/supabaseClient.ts";
    const utilsPath = "/src/lib/utils.ts";
    const { supabase } = (await import(clientPath)) as { supabase: SupabaseClient };
    const { formatPrice } = (await import(utilsPath)) as {
      formatPrice: (v: number) => string;
    };
    const { data, error } = await supabase.from("orders").select("total, status, created_at");
    if (error) throw error;

    // Дата по времени Алматы в виде YYYY-MM-DD
    const dayOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Almaty" });
    const today = dayOf(new Date());
    const minus = (n: number) => {
      const d = new Date(`${today}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() - n);
      return d.toISOString().slice(0, 10);
    };
    const since = { day: today, week: minus(6), month: minus(29) };

    const result = {} as Record<string, Record<string, string>>;
    for (const [key, from] of Object.entries(since)) {
      const inPeriod = data.filter((o) => dayOf(new Date(o.created_at)) >= from);
      const active = inPeriod.filter((o) => o.status !== "cancelled");
      const revenue = active.reduce((s, o) => s + o.total, 0);
      result[key] = {
        revenue: formatPrice(revenue),
        orders: String(active.length),
        avg: formatPrice(active.length ? Math.round(revenue / active.length) : 0),
        cancelled: String(inPeriod.length - active.length),
      };
    }
    return result as Expected;
  });
}

test("аналитика совпадает с данными таблицы orders", async ({ page }) => {
  test.skip(!hasTestAdmin, "Нет E2E_ADMIN_* в .env.test");
  await login(page, "/admin/analytics", testAdmin);

  await expect(page.getByTestId("stat-revenue")).toBeVisible();
  const expected = await expectedFromOrders(page);

  const labels = { day: "Сегодня", week: "7 дней", month: "30 дней" } as const;
  for (const [period, label] of Object.entries(labels) as [keyof Expected, string][]) {
    const button = page.getByRole("button", { name: label });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    for (const [key, value] of Object.entries(expected[period])) {
      await expect(page.getByTestId(`stat-${key}`).getByTestId("stat-value")).toHaveText(value);
    }
  }

  await expect(page.getByRole("figure")).toContainText("Заказы по дням");
  expect(await page.getByTestId("top-product").count()).toBeLessThanOrEqual(5);
});

test("обычный пользователь не может вызвать admin_analytics", async ({ page }) => {
  test.skip(!hasTestUser, "Нет E2E_USER_* в .env.test");
  await login(page);
  const message = await page.evaluate(async () => {
    const modulePath = "/src/lib/supabaseClient.ts";
    const { supabase } = (await import(modulePath)) as { supabase: SupabaseClient };
    const { error } = await supabase.rpc("admin_analytics");
    return error?.message ?? null;
  });
  expect(message).toContain("Недостаточно прав");
});
