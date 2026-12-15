import { supabase } from "@/lib/supabaseClient";

export const IMAGE_BUCKET = "products";
const MAX_SIDE = 1200;
const QUALITY = 0.82;

/** Картинка-заглушка из public/, если у товара/story нет фото */
export const PLACEHOLDER_IMAGE = "/placeholder-pizza.svg";

/** Картинка с нашего домена или из нашего Supabase Storage */
export function isOwnImage(url: string): boolean {
  return url.startsWith("/") || url.startsWith(`${import.meta.env.VITE_SUPABASE_URL}/storage/`);
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, QUALITY));
}

/**
 * Сжимает изображение: длинная сторона не больше 1200 px, формат WebP.
 * Если браузер не умеет кодировать WebP (старый Safari) — JPEG.
 */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const webp = await canvasToBlob(canvas, "image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await canvasToBlob(canvas, "image/jpeg");
  if (!jpeg) throw new Error("Не удалось обработать изображение");
  return jpeg;
}

/** Сжимает и загружает файл в Storage, возвращает публичную ссылку */
export async function uploadImage(file: File, folder: string): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Выберите файл изображения");

  const blob = await compressImage(file);
  const ext = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from(IMAGE_BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: "31536000",
  });
  if (error) throw error;

  return supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}
