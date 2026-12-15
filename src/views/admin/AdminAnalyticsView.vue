<script setup lang="ts">
import { computed } from "vue";
import Card from "@/components/ui/Card.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { BarChart3 } from "lucide-vue-next";
import { useAdminOrders } from "@/composables/useAdminOrders";
import { useAdminProducts } from "@/composables/useAdminProducts";
import { formatPrice } from "@/lib/utils";

const {
  orders,
  isLoading: ordersLoading,
  isError: ordersError,
  refetch: refetchOrders,
} = useAdminOrders();
const {
  products,
  isLoading: productsLoading,
  isError: productsError,
  refetch: refetchProducts,
} = useAdminProducts();

const isLoading = computed(() => ordersLoading.value || productsLoading.value);
const isError = computed(() => ordersError.value || productsError.value);

function retry(): void {
  refetchOrders();
  refetchProducts();
}

const totalRevenue = computed(() =>
  (orders.value ?? []).reduce((sum, item) => sum + Number(item.total ?? 0), 0),
);
const deliveredCount = computed(
  () => (orders.value ?? []).filter((item) => item.status === "delivered").length,
);

const stats = computed(() => [
  { label: "Выручка", value: formatPrice(totalRevenue.value) },
  { label: "Доставлено", value: String(deliveredCount.value) },
  { label: "Товаров в каталоге", value: String(products.value?.length ?? 0) },
]);
</script>

<template>
  <div class="space-y-3">
    <h2 class="text-lg font-bold">Аналитика</h2>
    <div v-if="isLoading" class="grid gap-4 md:grid-cols-3">
      <Skeleton v-for="i in 3" :key="i" class="h-24 w-full" />
    </div>
    <StateMessage
      v-else-if="isError"
      variant="error"
      title="Не удалось загрузить аналитику"
      @retry="retry"
    />
    <StateMessage
      v-else-if="!orders?.length"
      :icon="BarChart3"
      title="Данных пока нет"
      description="Статистика появится после первых заказов."
    />
    <div v-else class="grid gap-4 md:grid-cols-3">
      <Card v-for="s in stats" :key="s.label" class="p-4">
        <div class="text-xs uppercase tracking-[0.18em] text-muted-foreground">{{ s.label }}</div>
        <div class="mt-2 text-2xl font-black">{{ s.value }}</div>
      </Card>
    </div>
  </div>
</template>
