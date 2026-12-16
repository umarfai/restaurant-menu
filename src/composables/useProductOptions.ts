import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { CATALOG_STALE_TIME } from "@/composables/useProducts";
import { cartKey, optionLabels, unitPrice } from "@/lib/productOptions";
import type { CartItem, Product, ProductOption, SelectedOptions } from "@/types";

/** Справочник опций (размер, тесто, добавки). Один запрос на всё приложение. */
export function useProductOptions() {
  return useQuery({
    queryKey: ["product-options"],
    staleTime: CATALOG_STALE_TIME,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("product_options")
        .select("id, kind, name, note, price, multiplier, category, is_default, sort_order")
        .order("sort_order");
      if (error) throw error;
      return (data ?? []) as ProductOption[];
    },
  });
}

/** Позиция корзины для товара с выбранными опциями (без количества) */
export function buildCartItem(
  product: Product,
  options: ProductOption[],
  selected?: SelectedOptions,
): Omit<CartItem, "quantity"> {
  const base = {
    product_id: product.id,
    name: product.name,
    image_url: product.image_url,
  };
  if (!selected || options.length === 0) {
    return { ...base, key: cartKey(product.id), price: product.price };
  }
  return {
    ...base,
    key: cartKey(product.id, selected),
    price: unitPrice(product.price, options, selected),
    options: selected,
    option_labels: optionLabels(options, selected),
  };
}
