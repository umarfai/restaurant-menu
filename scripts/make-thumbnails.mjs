// PERF-1: уменьшенные копии (small/ — 200 px, thumbs/ — 480 px, md/ — 640 px) для картинок,
// уже лежащих в Storage. Новые картинки получают копии при загрузке в админке
// (IMAGE_VARIANTS в src/lib/imageUpload.ts — размеры должны совпадать).
// Запуск: node scripts/make-thumbnails.mjs   (нужны .env и .env.test с E2E_ADMIN_*)
// Повторный запуск безопасен: существующие копии пропускаются.
// --force: пересоздать все копии (после смены размеров в VARIANTS).
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";

process.loadEnvFile(".env");
process.loadEnvFile(".env.test");

const BUCKET = "products";
const VARIANTS = [
  { dir: "small", width: 200, quality: 70 },
  { dir: "thumbs", width: 480, quality: 70 },
  { dir: "md", width: 640, quality: 65 },
];

const force = process.argv.includes("--force");
const url = process.env.VITE_SUPABASE_URL;
const prefix = `${url}/storage/v1/object/public/${BUCKET}/`;
const supabase = createClient(url, process.env.VITE_SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});

const { error: authError } = await supabase.auth.signInWithPassword({
  email: process.env.E2E_ADMIN_EMAIL,
  password: process.env.E2E_ADMIN_PASSWORD,
});
if (authError) throw authError;

async function column(table, name) {
  const { data, error } = await supabase.from(table).select(name);
  if (error) throw error;
  return data.map((row) => row[name]);
}

const { data: promo, error: promoError } = await supabase
  .from("website_settings")
  .select("setting_value")
  .eq("setting_key", "promo")
  .maybeSingle();
if (promoError) throw promoError;

const urls = new Set(
  [
    ...(await column("products", "image_url")),
    ...(await column("home_stories", "image")),
    promo?.setting_value?.image,
  ].filter((u) => u?.startsWith(prefix) && !VARIANTS.some((v) => u.startsWith(`${prefix}${v.dir}/`))),
);

let made = 0;
for (const src of urls) {
  const path = src.slice(prefix.length);
  let original = null;

  for (const { dir, width, quality } of VARIANTS) {
    const copyPath = `${dir}/${path}`;
    const exists = await fetch(prefix + copyPath, { method: "HEAD" });
    if (exists.ok && !force) continue;

    if (!original) {
      const res = await fetch(src);
      if (!res.ok) {
        console.warn(`Пропуск (${res.status}): ${src}`);
        break;
      }
      original = Buffer.from(await res.arrayBuffer());
    }
    const isJpeg = path.endsWith(".jpg");
    const image = sharp(original).resize({ width, withoutEnlargement: true });
    const buffer = await (isJpeg ? image.jpeg({ quality }) : image.webp({ quality })).toBuffer();

    const { error } = await supabase.storage.from(BUCKET).upload(copyPath, buffer, {
      contentType: isJpeg ? "image/jpeg" : "image/webp",
      cacheControl: "31536000",
      upsert: force,
    });
    if (error) throw error;
    made++;
    console.log(`${copyPath}: ${Math.round(buffer.length / 1024)} КБ`);
  }
}

console.log(`Готово: новых копий ${made}, всего картинок ${urls.size}`);
