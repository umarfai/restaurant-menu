export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  brand: string;
  image_url: string;
  stock: number;
  rating: number;
  created_at: string;
}

export interface ProductFilters {
  search?: string;
  category?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  page?: number;
  per_page?: number;
}

/** Опция товара из таблицы product_options (UX-3) */
export interface ProductOption {
  id: string;
  kind: "size" | "dough" | "addon";
  name: string;
  /** Подсказка, например "30 см" */
  note: string;
  /** Доплата, тенге */
  price: number;
  /** Множитель цены (только для размера) */
  multiplier: number;
  category: string;
  is_default: boolean;
  sort_order: number;
}

/** Выбранные опции позиции: коды из product_options */
export interface SelectedOptions {
  size?: string;
  dough?: string;
  addons: string[];
}
