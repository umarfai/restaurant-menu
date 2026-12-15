import { computed } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/composables/useAuth";
import type { Order } from "@/types";

export const ORDER_STATUS_LABELS: Record<Order["status"], string> = {
  pending: "Ожидает",
  processing: "Готовится",
  shipped: "В пути",
  delivered: "Доставлен",
  cancelled: "Отменён",
};

/** Порядок статусов при обработке заказа (без отмены) */
export const ORDER_STATUS_FLOW: Order["status"][] = ["pending", "processing", "shipped", "delivered"];

/** Цвет бейджа статуса */
export const ORDER_STATUS_CLASS: Record<Order["status"], string> = {
  pending: "bg-primary/10 text-primary border-transparent",
  processing: "bg-secondary text-secondary-foreground border-transparent",
  shipped: "bg-secondary text-secondary-foreground border-transparent",
  delivered: "bg-emerald-500/10 text-emerald-600 border-transparent",
  cancelled: "bg-muted text-muted-foreground border-transparent line-through",
};

export const PAYMENT_LABELS: Record<string, string> = {
  card: "Картой",
  cash: "Наличными",
};

export function useMyOrders() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = computed(() => user.value?.id);
  const queryKey = computed(() => ["my-orders", userId.value]);

  const query = useQuery({
    queryKey,
    enabled: computed(() => !!userId.value),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", userId.value!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Order[];
    },
  });

  const cancel = useMutation({
    mutationFn: async (orderId: string) => {
      const { error } = await supabase.rpc("cancel_order", {
        p_order_id: orderId,
      });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-orders"] }),
  });

  return { ...query, cancel };
}
