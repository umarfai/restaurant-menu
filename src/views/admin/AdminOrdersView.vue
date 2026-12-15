<script setup lang="ts">
import Badge from "@/components/ui/Badge.vue";
import Card from "@/components/ui/Card.vue";
import { orderStatusLabels, useAdminOrders } from "@/composables/useAdminOrders";
import { formatPrice } from "@/lib/utils";

const { orders, isLoading } = useAdminOrders();
</script>

<template>
  <div class="space-y-3">
    <h2 class="text-lg font-bold">Заказы</h2>
    <div v-if="isLoading" class="text-muted-foreground">Загрузка заказов...</div>
    <p v-else-if="!orders?.length" class="text-sm text-muted-foreground">Заказов пока нет.</p>
    <div v-else class="space-y-2">
      <Card v-for="order in orders" :key="order.id" class="p-4">
        <div class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <div class="text-sm font-semibold">Заказ №{{ order.id.slice(0, 6) }}</div>
            <div class="text-xs text-muted-foreground">{{ order.address }}</div>
          </div>
          <div class="flex items-center gap-2">
            <Badge>{{ orderStatusLabels[order.status || "pending"] }}</Badge>
            <span class="text-sm font-semibold">{{ formatPrice(order.total) }}</span>
          </div>
        </div>
      </Card>
    </div>
  </div>
</template>
