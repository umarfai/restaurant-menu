import type { SelectedOptions } from "./product";

export interface CartItem {
  /** Уникальный ключ строки: товар + набор опций */
  key: string;
  product_id: string;
  name: string;
  /** Цена за штуку с учётом опций */
  price: number;
  image_url: string;
  quantity: number;
  /** Коды опций — уходят на сервер */
  options?: SelectedOptions;
  /** Подписи опций для показа: "Большая 35 см", "+ Говядина халяль" */
  option_labels?: string[];
}

export interface Cart {
  items: CartItem[];
  total: number;
}
