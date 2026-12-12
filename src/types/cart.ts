export interface CartItem {
  product_id: string;
  name: string;
  price: number;
  image_url: string;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
}
