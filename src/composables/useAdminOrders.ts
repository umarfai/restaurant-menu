import { computed, ref } from "vue";
import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import type { Order } from "@/types";

export type StatusFilter = Order["status"] | "all";

/** Короткий номер заказа, как его видит покупатель */
export function orderNumber(id: string): string {
  return id.slice(0, 8).toUpperCase();
}

/** Все заказы (RLS пускает только админа), фильтры и смена статуса */
export function useAdminOrders() {
  const queryClient = useQueryClient();

  const { data: orders, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Order[];
    },
  });

  // Фильтры
  const status = ref<StatusFilter>("all");
  const date = ref(""); // YYYY-MM-DD из <input type="date">
  const search = ref("");

  const filteredOrders = computed(() => {
    const q = search.value.trim().replace(/^№/, "").toLowerCase();
    return (orders.value ?? []).filter((o) => {
      if (status.value !== "all" && o.status !== status.value) return false;
      if (date.value && localDate(o.created_at) !== date.value) return false;
      if (q && !o.id.toLowerCase().startsWith(q)) return false;
      return true;
    });
  });

  // Смена статуса: RLS пропускает только админа и только колонку status
  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Order["status"] }) => {
      const { data, error } = await supabase
        .from("orders")
        .update({ status })
        .eq("id", id)
        .select("id");
      if (error) throw error;
      if (!data?.length) throw new Error("Нет прав на изменение заказа");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["my-orders"] });
    },
  });

  return { orders, filteredOrders, isLoading, isError, refetch, status, date, search, updateStatus };
}

/** Дата заказа в локальном времени в формате YYYY-MM-DD */
function localDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
