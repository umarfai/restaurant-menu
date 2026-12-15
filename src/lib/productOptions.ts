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

/** Подписи для корзины и заказа: "Большая 35 см", "Тонкое тесто", "+ Бекон" */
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
