import { computed, onScopeDispose, watch } from "vue";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/composables/useAuth";
import { useToast } from "@/composables/useToast";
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

/** Заказы, которые покупатель отменяет сам: о них уведомление из Realtime не нужно */
const selfCancelled = new Set<string>();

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
      selfCancelled.add(orderId);
      const { error } = await supabase.rpc("cancel_order", {
        p_order_id: orderId,
      });
      if (error) {
        selfCancelled.delete(orderId);
        throw error;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["my-orders"] }),
  });

  return { ...query, cancel };
}

/**
 * Подписка Supabase Realtime на свои заказы (ORD-4).
 * При смене статуса обновляет кэш истории и показывает уведомление.
 * Вызывать один раз — в основном layout.
 */
export function useOrderStatusRealtime() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  let channel: RealtimeChannel | null = null;

  function stop(): void {
    if (channel) {
      void supabase.removeChannel(channel);
      channel = null;
    }
  }

  function handleUpdate(userId: string, updated: Order): void {
    const key = ["my-orders", userId];
    const cached = queryClient.getQueryData<Order[]>(key);
    const prevStatus = cached?.find((o) => o.id === updated.id)?.status;

    queryClient.setQueryData<Order[]>(key, (list) =>
      list?.map((o) => (o.id === updated.id ? { ...o, ...updated } : o)),
    );
    void queryClient.invalidateQueries({ queryKey: ["my-orders"] });

    if (prevStatus === updated.status) return;
    if (selfCancelled.delete(updated.id)) return;
    toast({
      title: `Заказ #${updated.id.slice(0, 8).toUpperCase()}`,
      description: `Новый статус: ${ORDER_STATUS_LABELS[updated.status] ?? updated.status}`,
    });
  }

  watch(
    () => user.value?.id,
    (userId) => {
      stop();
      if (!userId) return;
      channel = supabase
        .channel(`my-orders-${userId}`)
        .on(
          "postgres_changes",
          { event: "UPDATE", schema: "public", table: "orders", filter: `user_id=eq.${userId}` },
          (payload) => handleUpdate(userId, payload.new as Order),
        )
        .subscribe();
    },
    { immediate: true },
  );

  onScopeDispose(stop);
}
