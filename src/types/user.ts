export interface User {
  id: string;
  email: string;
  full_name: string;
  role: "user" | "admin";
  /** Заблокирован админом — не может оформлять заказы (ADM-3) */
  is_blocked?: boolean;
  /** +77011234567 или "" */
  phone: string;
  /** Сохранённый адрес доставки */
  address: string;
  avatar_url?: string;
  created_at: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface RegisterData extends AuthCredentials {
  full_name: string;
}
