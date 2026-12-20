// Убирает фон у фото товаров (как у Dodo: на фото только сам товар, фон прозрачный).
// Нейросеть BiRefNet lite (лицензия MIT) работает на этом компьютере; первый запуск
// скачивает модель (~225 МБ), потом каждое фото — 10–30 секунд.
//
// Запуск:  npm run images:nobg              (нужны .env и .env.test с E2E_ADMIN_*)
// Откат:   npm run images:nobg -- --rollback (вернуть старые фото из файла отката)
//
// Новое фото — <uuid>-nobg.webp (+ копии small/thumbs/md, как в src/lib/imageUpload.ts).
// Фото с «-nobg» в имени пропускаются, старые файлы в Storage не удаляются.
import { createClient } from "@supabase/supabase-js";
import { pipeline } from "@huggingface/transformers";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

process.loadEnvFile(".env");
process.loadEnvFile(".env.test");

const BUCKET = "products";
const MODEL = "onnx-community/BiRefNet_lite-ONNX";
const ROLLBACK_FILE = "remove-backgrounds-rollback.json";
/** Поля вокруг товара, доля стороны */
const MARGIN = 0.04;
/** Пиксель считается товаром, если непрозрачность выше порога */
const ALPHA_THRESHOLD = 24;
const MAX_SIDE = 1200;
// Должны совпадать с IMAGE_VARIANTS в src/lib/imageUpload.ts
const VARIANTS = [
  { dir: "small", width: 200, quality: 70 },
  { dir: "thumbs", width: 480, quality: 70 },
  { dir: "md", width: 640, quality: 65 },
];

const url = process.env.VITE_SUPABASE_URL;
const supabase = createClient(url, process.env.VITE_SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});
const { error: authError } = await supabase.auth.signInWithPassword({
  email: process.env.E2E_ADMIN_EMAIL,
  password: process.env.E2E_ADMIN_PASSWORD,
});
if (authError) throw authError;

/** Заменить ссылку на фото у всех товаров с этим фото */
async function replaceImage(from, to) {
  const { error } = await supabase.from("products").update({ image_url: to }).eq("image_url", from);
  if (error) throw error;
}

const rollback = existsSync(ROLLBACK_FILE) ? JSON.parse(readFileSync(ROLLBACK_FILE, "utf8")) : {};

if (process.argv.includes("--rollback")) {
  for (const [newUrl, oldUrl] of Object.entries(rollback)) await replaceImage(newUrl, oldUrl);
  console.log(`Возвращено старых фото: ${Object.keys(rollback).length}`);
  process.exit(0);
}

async function upload(path, buffer) {
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType: "image/webp",
    cacheControl: "31536000",
  });
  if (error) throw error;
}

/** Товар по центру прозрачного квадрата: обрезка пустых краёв + поля */
async function toSquareCutout({ data, width, height }) {
  let top = height, left = width, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > ALPHA_THRESHOLD) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) throw new Error("на фото не найден товар");
  const w = right - left + 1;
  const h = bottom - top + 1;
  const side = Math.round(Math.max(w, h) * (1 + MARGIN * 2));
  const padX = side - w;
  const padY = side - h;
  return sharp(Buffer.from(data.buffer, data.byteOffset, data.byteLength), {
    raw: { width, height, channels: 4 },
  })
    .extract({ left, top, width: w, height: h })
    .extend({
      left: Math.floor(padX / 2),
      right: Math.ceil(padX / 2),
      top: Math.floor(padY / 2),
      bottom: Math.ceil(padY / 2),
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

const { data: rows, error } = await supabase.from("products").select("image_url");
if (error) throw error;
// Одно фото бывает у нескольких товаров — обрабатываем его один раз
const urls = [...new Set(rows.map((r) => r.image_url))].filter((u) => u && !u.includes("-nobg."));
console.log(`Фото с фоном: ${urls.length}`);
if (!urls.length) process.exit(0);

console.log("Загрузка нейросети (первый раз ~225 МБ)...");
const segment = await pipeline("background-removal", MODEL, { dtype: "fp32" });

let done = 0;
let failed = 0;
for (const [i, src] of urls.entries()) {
  const label = `[${i + 1}/${urls.length}]`;
  try {
    const square = await toSquareCutout(await segment(src));
    const path = `${BUCKET}/${randomUUID()}-nobg.webp`;
    await upload(
      path,
      await sharp(square)
        .resize(MAX_SIDE, MAX_SIDE, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82, alphaQuality: 90 })
        .toBuffer(),
    );
    for (const { dir, width, quality } of VARIANTS) {
      await upload(
        `${dir}/${path}`,
        await sharp(square).resize(width, width, { fit: "inside" }).webp({ quality }).toBuffer(),
      );
    }
    const newUrl = supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    await replaceImage(src, newUrl);
    rollback[newUrl] = src;
    writeFileSync(ROLLBACK_FILE, JSON.stringify(rollback, null, 2));
    done++;
    console.log(`${label} готово`);
  } catch (err) {
    failed++;
    console.log(`${label} ошибка: ${src} — ${err.message}`);
  }
}
console.log(`Фон убран: ${done}, ошибок: ${failed}. Откат: npm run images:nobg -- --rollback`);
