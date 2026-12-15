import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";

export type AnalyticsPeriod = "day" | "week" | "month";

export type TopProduct = {
  product_id: string;
  name: string;
  quantity: number;
  revenue: number;
};

export type PeriodStats = {
  orders: number;
  revenue: number;
  avg_check: number;
  cancelled: number;
  top: TopProduct[];
};

export type DailyStats = { day: string; orders: number; revenue: number };

export type Analytics = {
  today: string;
  periods: Record<AnalyticsPeriod, PeriodStats>;
  daily: DailyStats[];
};

export const PERIOD_LABELS: Record<AnalyticsPeriod, string> = {
  day: "Сегодня",
  week: "7 дней",
  month: "30 дней",
};

/** Аналитика считается в БД (RPC admin_analytics, только админ), браузер только показывает */
export function useAdminAnalytics() {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-analytics"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_analytics");
      if (error) throw error;
      return data as Analytics;
    },
  });

  return { analytics: data, isLoading, isError, refetch };
}
