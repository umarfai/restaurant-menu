import type { ProductOption, SelectedOptions } from "@/types";

/** Опции, доступные товару этой категории */
export function optionsForCategory(all: ProductOption[], category: string): ProductOption[] {
  return all.filter((o) => o.category === category);
}

/** Выбор по умолчанию: размер и тесто с is_default, без добавок */
export function defaultSelection(options: ProductOption[]): SelectedOptions {
  const pick = (kind: ProductOption["kind"]) =>
    (options.find((o) => o.kind === kind && o.is_default) ?? options.find((o) => o.kind === kind))
      ?.id;
  return { size: pick("size"), dough: pick("dough"), addons: [] };
}

/**
 * Цена за штуку — та же формула, что в create_order:
 * round(цена × множитель размера) + доплата размера + доплата теста + добавки.
 */
export function unitPrice(
  basePrice: number,
  options: ProductOption[],
  selected: SelectedOptions,
): number {
  const byId = (id?: string) => options.find((o) => o.id === id);
  const size = byId(selected.size);
  const dough = byId(selected.dough);
  const addons = selected.addons.reduce((sum, id) => sum + (byId(id)?.price ?? 0), 0);
  return (
    Math.round(basePrice * Number(size?.multiplier ?? 1)) +
    (size?.price ?? 0) +
    (dough?.price ?? 0) +
    addons
  );
}

/** Подписи для корзины и заказа: "Большая 35 см", "Тонкое тесто", "+ Говядина халяль" */
export function optionLabels(options: ProductOption[], selected: SelectedOptions): string[] {
  const byId = (id?: string) => options.find((o) => o.id === id);
  const labels: string[] = [];
  const size = byId(selected.size);
  if (size) labels.push(`${size.name} ${size.note}`.trim());
  const dough = byId(selected.dough);
  if (dough) labels.push(`${dough.name} тесто`);
  options
    .filter((o) => o.kind === "addon" && selected.addons.includes(o.id))
    .forEach((o) => labels.push(`+ ${o.name}`));
  return labels;
}

/** Ключ строки корзины: один товар с разными опциями — разные строки */
export function cartKey(productId: string, selected?: SelectedOptions): string {
  if (!selected) return productId;
  const addons = [...selected.addons].sort().join(",");
  return [productId, selected.size ?? "", selected.dough ?? "", addons].join("|");
}

/**
 * Цена «от» для каталога: самый дешёвый размер с тестом по умолчанию, без добавок.
 * Без размеров — null (показываем обычную цену).
 */
export function minPrice(basePrice: number, options: ProductOption[]): number | null {
  const sizes = options.filter((o) => o.kind === "size");
  if (!sizes.length) return null;
  const { dough } = defaultSelection(options);
  return Math.min(...sizes.map((s) => unitPrice(basePrice, options, { size: s.id, dough, addons: [] })));
}

/** Строка размеров для каталога: "25 / 30 / 35 см". Без размеров — пустая строка. */
export function sizesLabel(options: ProductOption[]): string {
  const notes = options
    .filter((o) => o.kind === "size" && o.note)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((o) => o.note.trim());
  if (!notes.length) return "";
  const unit = notes[0].match(/\s(\S+)$/)?.[1];
  if (unit && notes.every((n) => n.endsWith(` ${unit}`))) {
    return `${notes.map((n) => n.slice(0, -unit.length - 1)).join(" / ")} ${unit}`;
  }
  return notes.join(" / ");
}
