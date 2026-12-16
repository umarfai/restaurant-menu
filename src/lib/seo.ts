/**
 * Заголовок и описание страницы (SEO, PERF-2).
 * Маршруты задают их в meta (router/index.ts), страница товара — по данным товара.
 * Превью ссылок в мессенджерах делает сервер: api/product-meta.ts.
 */
export const SITE_NAME = "Печь & Сыр";
export const SITE_DESCRIPTION =
  "Пиццерия «Печь & Сыр»: пицца из печи, закуски, десерты и напитки с доставкой. Закажите онлайн за пару кликов.";

const DESCRIPTION_MAX = 160;

function setMeta(selector: string, attr: "name" | "property", key: string, content: string): void {
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.content = content;
}

/** Обрезает текст для description: без переносов, не длиннее 160 символов */
export function toDescription(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > DESCRIPTION_MAX ? `${clean.slice(0, DESCRIPTION_MAX - 1).trimEnd()}…` : clean;
}

/** title без названия сайта → «title — Печь & Сыр»; пустой — главная */
export function setPageMeta(options: { title?: string; description?: string }): void {
  const title = options.title ? `${options.title} — ${SITE_NAME}` : `${SITE_NAME} — пиццерия`;
  const description = toDescription(options.description || SITE_DESCRIPTION);
  document.title = title;
  setMeta('meta[name="description"]', "name", "description", description);
  setMeta('meta[property="og:title"]', "property", "og:title", title);
  setMeta('meta[property="og:description"]', "property", "og:description", description);
}
