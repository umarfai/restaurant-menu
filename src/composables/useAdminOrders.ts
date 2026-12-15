import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import type { Order } from "@/types";

export const orderStatusLabels: Record<Order["status"], string> = {
  pending: "Ожидает",
  processing: "В обработке",
  shipped: "Отправлен",
  delivered: "Доставлен",
  cancelled: "Отменён",
};

/** Все заказы (RLS пускает только админа) */
export function useAdminOrders() {
  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Order[];
    },
  });

  return { orders, isLoading };
}
