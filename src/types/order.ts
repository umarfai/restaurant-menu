export interface Order {
  id: string;
  user_id: string;
  items: OrderItem[];
  total: number;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  address: string;
  payment_method: string;
  phone: string;
  /** null — как можно скорее */
  delivery_time: string | null;
  comment: string;
  created_at: string;
}

export interface OrderItem {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
  /** Подписи опций (UX-3), у старых заказов нет */
  options?: string[];
}

export interface CheckoutForm {
  phone: string;
  address: string;
  /** "asap" или ISO-время слота */
  delivery: string;
  comment: string;
  payment_method: "card" | "cash";
  save_to_profile: boolean;
}
