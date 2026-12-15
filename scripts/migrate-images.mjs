// DES-2: перенос картинок товаров, stories и промо с чужих доменов в Supabase Storage.
// Запуск: node scripts/migrate-images.mjs   (нужны .env и .env.test с E2E_ADMIN_*)
// Повторный запуск безопасен: ссылки на наш Storage пропускаются.
//
// - images.unsplash.com и picsum.photos — свободная лицензия: скачиваем в WebP и
//   загружаем в bucket products;
// - остальные домены (чужой контент) — ссылка очищается, на сайте будет заглушка.
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

process.loadEnvFile(".env");
process.loadEnvFile(".env.test");

const url = process.env.VITE_SUPABASE_URL;
const supabase = createClient(url, process.env.VITE_SUPABASE_ANON_KEY, {
  auth: { persistSession: false },
});

const { error: authError } = await supabase.auth.signInWithPassword({
  email: process.env.E2E_ADMIN_EMAIL,
  password: process.env.E2E_ADMIN_PASSWORD,
});
if (authError) throw authError;

const isOwn = (src) => !src || src.startsWith("/") || src.startsWith(`${url}/storage/`);

/** Ссылка на WebP-версию или null, если источник не разрешён */
function webpSource(src) {
  const u = new URL(src);
  if (u.hostname === "images.unsplash.com") {
    return `${u.origin}${u.pathname}?fm=webp&fit=crop&w=900&q=80`;
  }
  if (u.hostname === "picsum.photos") return `${src}.webp`;
  return null;
}

const cache = new Map();

/** Возвращает новую ссылку ("" — если источник чужой) */
async function migrate(src, folder) {
  if (cache.has(src)) return cache.get(src);
  const source = webpSource(src);
  let result = "";
  if (source) {
    const res = await fetch(source);
    if (res.status === 404) {
      console.warn(`Источник удалён (404), будет заглушка: ${source}`);
      cache.set(src, "");
      return "";
    }
    if (!res.ok) throw new Error(`${res.status} ${source}`);
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("image/webp")) throw new Error(`Не WebP (${type}): ${source}`);
    const path = `${folder}/${randomUUID()}.webp`;
    const { error } = await supabase.storage
      .from("products")
      .upload(path, await res.arrayBuffer(), { contentType: "image/webp", cacheControl: "31536000" });
    if (error) throw error;
    result = supabase.storage.from("products").getPublicUrl(path).data.publicUrl;
  }
  cache.set(src, result);
  return result;
}

async function migrateTable(table, column, folder) {
  const { data, error } = await supabase.from(table).select(`id, name:${table === "products" ? "name" : "title"}, ${column}`);
  if (error) throw error;
  for (const row of data) {
    if (isOwn(row[column])) continue;
    const next = await migrate(row[column], folder);
    const { error: upd } = await supabase.from(table).update({ [column]: next }).eq("id", row.id);
    if (upd) throw upd;
    console.log(`${table}: ${row.name} -> ${next || "(заглушка)"}`);
  }
}

await migrateTable("products", "image_url", "products");
await migrateTable("home_stories", "image", "stories");

const { data: promo, error: promoError } = await supabase
  .from("website_settings")
  .select("setting_value")
  .eq("setting_key", "promo")
  .maybeSingle();
if (promoError) throw promoError;
if (promo && !isOwn(promo.setting_value.image)) {
  const image = await migrate(promo.setting_value.image, "promo");
  const { error } = await supabase
    .from("website_settings")
    .update({ setting_value: { ...promo.setting_value, image } })
    .eq("setting_key", "promo");
  if (error) throw error;
  console.log(`promo -> ${image || "(заглушка)"}`);
}

console.log("Готово");
