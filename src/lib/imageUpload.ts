import { supabase } from "@/lib/supabaseClient";

export const IMAGE_BUCKET = "products";
const MAX_SIDE = 1200;
const QUALITY = 0.82;

/**
 * Уменьшенные копии картинки (Storage на бесплатном плане не умеет ресайз):
 * small — stories, корзина, списки админки; thumb — карточки; medium — страница товара.
 * Лежат в <папка>/<путь оригинала>. Размеры совпадают с scripts/make-thumbnails.mjs.
 */
export const IMAGE_VARIANTS = {
  small: { dir: "small", width: 200, quality: 0.7 },
  thumb: { dir: "thumbs", width: 480, quality: 0.7 },
  medium: { dir: "md", width: 640, quality: 0.65 },
} as const;
type ImageVariant = keyof typeof IMAGE_VARIANTS;

/** Картинка-заглушка из public/, если у товара/story нет фото */
export const PLACEHOLDER_IMAGE = "/placeholder-pizza.svg";

/** Метка в имени файла: фото без фона (scripts/remove-backgrounds.mjs, PNG с прозрачностью) */
export const CUTOUT_MARK = "-nobg";

/** Фото без фона: показываем целиком, без обрезки кругом */
export function isCutout(url: string | null | undefined): boolean {
  return !!url && url.includes(`${CUTOUT_MARK}.`);
}

/** Картинка с нашего домена или из нашего Supabase Storage */
export function isOwnImage(url: string): boolean {
  return url.startsWith("/") || url.startsWith(`${import.meta.env.VITE_SUPABASE_URL}/storage/`);
}

const storagePrefix = () =>
  `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/`;

/**
 * Картинки Storage отдаются через наш домен: /sb-img/... (OPS-1). На Vercel это
 * api/supabase-proxy.ts с кэшем CDN, локально — proxy Vite (vite.config.ts).
 * Тот же домен и соединение, что у страницы: без отдельного соединения к Supabase.
 */
const PROXY_PREFIX = `/sb-img/${IMAGE_BUCKET}/`;

/** Ссылка на картинку из нашего Storage — через свой домен; остальные — как есть */
export function imageUrl(url: string | null | undefined): string {
  if (!url) return PLACEHOLDER_IMAGE;
  const prefix = storagePrefix();
  return url.startsWith(prefix) ? PROXY_PREFIX + url.slice(prefix.length) : url;
}

/**
 * Ссылка на уменьшенную копию картинки из нашего Storage:
 * .../products/<путь> -> /sb-img/products/thumbs/<путь>. Остальные ссылки — как есть.
 */
export function imageVariantUrl(url: string | null | undefined, variant: ImageVariant): string {
  if (!url) return PLACEHOLDER_IMAGE;
  const prefix = storagePrefix();
  if (!url.startsWith(prefix)) return url;
  return `${PROXY_PREFIX}${IMAGE_VARIANTS[variant].dir}/${url.slice(prefix.length)}`;
}

export const thumbUrl = (url: string | null | undefined) => imageVariantUrl(url, "thumb");

/** Для @error у <img> с копией: если копии нет — показываем оригинал */
export function fallbackToOriginal(event: Event, url: string | null | undefined): void {
  const img = event.target as HTMLImageElement;
  const original = imageUrl(url);
  if (img.getAttribute("src") === original) return;
  img.removeAttribute("srcset");
  img.src = original;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Сжимает изображение в WebP (старый Safari без WebP — JPEG).
 * maxSide — длинная сторона, maxWidth — ширина (для превью).
 */
export async function compressImage(
  file: Blob,
  { maxSide = MAX_SIDE, maxWidth = Infinity, quality = QUALITY } = {},
): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    maxSide / Math.max(bitmap.width, bitmap.height),
    maxWidth / bitmap.width,
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const webp = await canvasToBlob(canvas, "image/webp", quality);
  if (webp?.type === "image/webp") return webp;
  const jpeg = await canvasToBlob(canvas, "image/jpeg", quality);
  if (!jpeg) throw new Error("Не удалось обработать изображение");
  return jpeg;
}

async function uploadBlob(path: string, blob: Blob): Promise<void> {
  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: "31536000",
  });
  if (error) throw error;
}

/** Сжимает и загружает файл и его уменьшенные копии в Storage, возвращает ссылку на оригинал */
/** Есть ли в картинке прозрачные пиксели (фото без фона) */
async function hasTransparency(file: Blob): Promise<boolean> {
  if (file.type === "image/jpeg") return false;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx?.drawImage(bitmap, 0, 0, 64, 64);
  bitmap.close();
  const data = ctx?.getImageData(0, 0, 64, 64).data ?? [];
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

/** Сжимает и загружает файл и его уменьшенные копии в Storage, возвращает ссылку на оригинал */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Выберите файл изображения");

  // Фото без фона (PNG с прозрачностью) — метка в имени, на сайте без обрезки кругом
  const cutout = await hasTransparency(file);
  const compressed = await compressImage(file);
  // JPEG (старый Safari без WebP) не умеет прозрачность — тогда оставляем исходный PNG
  const blob = cutout && compressed.type !== "image/webp" ? file : compressed;
  const ext = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
  const path = `${folder}/${crypto.randomUUID()}${cutout ? CUTOUT_MARK : ""}.${ext}`;

  await uploadBlob(path, blob);
  for (const { dir, width, quality } of Object.values(IMAGE_VARIANTS)) {
    const copy = await compressImage(blob, { maxWidth: width, quality });
    // Копия с тем же расширением, чтобы imageVariantUrl() её нашла
    if (copy.type === blob.type) await uploadBlob(`${dir}/${path}`, copy);
  }

  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
