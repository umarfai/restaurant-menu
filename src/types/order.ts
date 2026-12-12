export interface Order {
  id: string;
  user_id: string;
  items: OrderItem[];
  total: number;
  status: "pending" | "processing" | "shipped" | "delivered" | "cancelled";
  address: string;
  payment_method: string;
  created_at: string;
}

export interface OrderItem {
  product_id: string;
  name: string;
  price: number;
  quantity: number;
}

export interface CheckoutForm {
  address: string;
  city: string;
  postal_code: string;
  payment_method: "card" | "cash";
}
