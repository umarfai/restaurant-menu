// Иконки PWA из логотипа public/favicon.svg (PERF-3).
// Запуск: node scripts/make-pwa-icons.mjs — результат в public/pwa/
import sharp from "sharp";
import { readFile } from "node:fs/promises";

const logo = await readFile("public/favicon.svg");
// Фон maskable — жёлтый цвет логотипа: края иконки обрезает маска телефона
const BRAND = "#FCC21B";

/** Логотип на прозрачном фоне во весь размер */
async function plain(size, file) {
  await sharp(logo, { density: 1200 }).resize(size, size).png().toFile(`public/pwa/${file}`);
}

/** Логотип в центре на сплошном фоне (безопасная зона maskable — 80 %) */
async function padded(size, file, scale) {
  const inner = Math.round(size * scale);
  const icon = await sharp(logo, { density: 1200 }).resize(inner, inner).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BRAND } })
    .composite([{ input: icon, gravity: "center" }])
    .png()
    .toFile(`public/pwa/${file}`);
}

await plain(192, "icon-192.png");
await plain(512, "icon-512.png");
await padded(512, "maskable-512.png", 0.8);
await padded(180, "apple-touch-icon.png", 0.9);
console.log("Готово: public/pwa/");
