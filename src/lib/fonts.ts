let started = false;

/**
 * Шрифты бренда (со своего домена). Грузятся после главной картинки первого
 * экрана, чтобы не отнимать у неё канал; до этого текст в системном шрифте
 * (font-display: swap). Повторные вызовы ничего не делают.
 */
export function loadFonts(): void {
  if (started) return;
  started = true;
  void import("@fontsource-variable/manrope/wght.css");
  void import("@fontsource-variable/unbounded/wght.css");
}

/** Запасной вариант для страниц без картинок: через 2 с после load */
export function loadFontsLater(): void {
  const later = () => setTimeout(loadFonts, 2000);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}
