import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

// Данные тестового пользователя (E2E_USER_EMAIL, E2E_USER_PASSWORD) — в .env.test, не в git
if (existsSync(".env.test")) process.loadEnvFile(".env.test");

const PORT = 5180;
// E2E_BASE_URL=https://... — прогнать тесты на развёрнутом сайте (без локального dev-сервера)
const BASE_URL = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: BASE_URL ?? `http://localhost:${PORT}`,
    locale: "ru-RU",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 } },
    },
    {
      name: "mobile",
      use: { ...devices["Desktop Chrome"], viewport: { width: 375, height: 740 } },
    },
  ],
  webServer: BASE_URL
    ? undefined
    : {
        command: `npm run dev -- --port ${PORT} --strictPort`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
