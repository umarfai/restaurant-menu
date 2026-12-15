<script setup lang="ts">
import { computed } from "vue";
import Card from "@/components/ui/Card.vue";
import { useAdminOrders } from "@/composables/useAdminOrders";
import { useAdminProducts } from "@/composables/useAdminProducts";
import { formatPrice } from "@/lib/utils";

const { orders } = useAdminOrders();
const { products } = useAdminProducts();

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
    <div class="grid gap-4 md:grid-cols-3">
      <Card v-for="s in stats" :key="s.label" class="p-4">
        <div class="text-xs uppercase tracking-[0.18em] text-muted-foreground">{{ s.label }}</div>
        <div class="mt-2 text-2xl font-black">{{ s.value }}</div>
      </Card>
    </div>
  </div>
</template>
