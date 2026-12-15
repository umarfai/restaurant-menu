<script setup lang="ts">
import { computed, ref } from "vue";
import OrdersChart from "@/components/admin/OrdersChart.vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { BarChart3 } from "lucide-vue-next";
import {
  PERIOD_LABELS,
  useAdminAnalytics,
  type AnalyticsPeriod,
} from "@/composables/useAdminAnalytics";
import { formatPrice } from "@/lib/utils";

const { analytics, isLoading, isError, refetch } = useAdminAnalytics();

const periods = Object.keys(PERIOD_LABELS) as AnalyticsPeriod[];
const period = ref<AnalyticsPeriod>("month");

const current = computed(() => analytics.value?.periods[period.value]);
const hasData = computed(() => (analytics.value?.daily ?? []).some((d) => d.orders > 0));

const stats = computed(() => {
  const s = current.value;
  if (!s) return [];
  return [
    { key: "revenue", label: "Выручка", value: formatPrice(s.revenue) },
    { key: "orders", label: "Заказов", value: String(s.orders) },
    { key: "avg", label: "Средний чек", value: formatPrice(s.avg_check) },
    { key: "cancelled", label: "Отменено", value: String(s.cancelled) },
  ];
});
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-bold">Аналитика</h2>
      <div class="flex gap-1" role="group" aria-label="Период">
        <Button
          v-for="p in periods"
          :key="p"
          size="sm"
          :variant="period === p ? 'default' : 'outline'"
          :aria-pressed="period === p"
          @click="period = p"
        >
          {{ PERIOD_LABELS[p] }}
        </Button>
      </div>
    </div>

    <div v-if="isLoading" class="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Skeleton v-for="i in 4" :key="i" class="h-24 w-full" />
    </div>
    <StateMessage
      v-else-if="isError || !analytics"
      variant="error"
      title="Не удалось загрузить аналитику"
      @retry="refetch()"
    />
    <StateMessage
      v-else-if="!hasData"
      :icon="BarChart3"
      title="Данных пока нет"
      description="За последние 30 дней заказов не было."
    />
    <template v-else>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card v-for="s in stats" :key="s.key" class="p-4" :data-testid="`stat-${s.key}`">
          <div class="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {{ s.label }}
          </div>
          <div class="mt-2 text-xl font-black md:text-2xl" data-testid="stat-value">
            {{ s.value }}
          </div>
        </Card>
      </div>
      <p class="text-xs text-muted-foreground">
        Без отменённых заказов. Дни — по времени Алматы.
      </p>

      <div class="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card class="p-4">
          <OrdersChart :daily="analytics.daily" />
        </Card>
        <Card class="p-4">
          <h3 class="text-sm font-semibold">Топ-5 товаров · {{ PERIOD_LABELS[period] }}</h3>
          <p v-if="!current?.top.length" class="mt-3 text-sm text-muted-foreground">
            За этот период продаж нет.
          </p>
          <ol v-else class="mt-3 space-y-2">
            <li
              v-for="(t, i) in current.top"
              :key="t.product_id"
              class="flex items-baseline gap-2 text-sm"
              data-testid="top-product"
            >
              <span class="w-4 text-muted-foreground">{{ i + 1 }}</span>
              <span class="min-w-0 flex-1 truncate">{{ t.name }}</span>
              <span class="text-muted-foreground">{{ t.quantity }} шт.</span>
              <span class="w-24 text-right font-semibold">{{ formatPrice(t.revenue) }}</span>
            </li>
          </ol>
        </Card>
      </div>
    </template>
  </div>
</template>
