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
