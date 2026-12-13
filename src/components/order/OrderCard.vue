<script setup lang="ts">
import { computed } from "vue";
import Card from "@/components/ui/Card.vue";
import Badge from "@/components/ui/Badge.vue";
import Button from "@/components/ui/Button.vue";
import { formatPrice, cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS, PAYMENT_LABELS } from "@/composables/useOrders";
import { MapPin, CreditCard } from "lucide-vue-next";
import type { Order } from "@/types";

const props = defineProps<{
  order: Order;
  cancelling?: boolean;
}>();

defineEmits<{ cancel: [orderId: string] }>();

const statusClass: Record<Order["status"], string> = {
  pending: "bg-primary/10 text-primary border-transparent",
  processing: "bg-secondary text-secondary-foreground border-transparent",
  shipped: "bg-secondary text-secondary-foreground border-transparent",
  delivered: "bg-emerald-500/10 text-emerald-600 border-transparent",
  cancelled: "bg-muted text-muted-foreground border-transparent line-through",
};

const date = computed(() =>
  new Date(props.order.created_at).toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  })
);

const shortId = computed(() => props.order.id.slice(0, 8).toUpperCase());
</script>

<template>
  <Card class="p-4 md:p-5 space-y-4">
    <div class="flex items-start justify-between gap-3">
      <div>
        <p class="font-semibold">Заказ №{{ shortId }}</p>
        <p class="text-sm text-muted-foreground">{{ date }}</p>
      </div>
      <Badge :class="cn(statusClass[order.status])">
        {{ ORDER_STATUS_LABELS[order.status] ?? order.status }}
      </Badge>
    </div>

    <ul class="text-sm space-y-1">
      <li
        v-for="(item, idx) in order.items ?? []"
        :key="idx"
        class="flex justify-between gap-3"
      >
        <span>{{ item.name }} × {{ item.quantity }}</span>
        <span class="shrink-0">{{ formatPrice(item.price * item.quantity) }}</span>
      </li>
    </ul>

    <div class="flex justify-between font-semibold border-t pt-3">
      <span>Итого</span>
      <span>{{ formatPrice(order.total) }}</span>
    </div>

    <div class="space-y-1 text-xs text-muted-foreground">
      <p class="flex items-center gap-1.5">
        <MapPin class="h-3.5 w-3.5 shrink-0" /> {{ order.address }}
      </p>
      <p v-if="order.payment_method" class="flex items-center gap-1.5">
        <CreditCard class="h-3.5 w-3.5 shrink-0" />
        {{ PAYMENT_LABELS[order.payment_method] ?? order.payment_method }}
      </p>
    </div>

    <Button
      v-if="order.status === 'pending'"
      variant="outline"
      size="sm"
      class="w-full text-destructive"
      :disabled="cancelling"
      @click="$emit('cancel', order.id)"
    >
      {{ cancelling ? "Отменяем..." : "Отменить заказ" }}
    </Button>
  </Card>
</template>
