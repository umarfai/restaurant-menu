<script setup lang="ts">
import { computed, ref } from "vue";
import Badge from "@/components/ui/Badge.vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Select from "@/components/ui/Select.vue";
import {
  ORDER_STATUS_CLASS,
  ORDER_STATUS_FLOW,
  ORDER_STATUS_LABELS,
  PAYMENT_LABELS,
} from "@/composables/useOrders";
import { orderNumber } from "@/composables/useAdminOrders";
import { cn, formatPrice } from "@/lib/utils";
import { ChevronDown, CreditCard, MapPin } from "lucide-vue-next";
import type { Order } from "@/types";

const props = defineProps<{
  order: Order;
  saving?: boolean;
}>();

const emit = defineEmits<{ "change-status": [status: Order["status"]] }>();

const open = ref(false);

const date = computed(() =>
  new Date(props.order.created_at).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }),
);

/** Следующий шаг: Ожидает → Готовится → В пути → Доставлен */
const nextStatus = computed(() => {
  const i = ORDER_STATUS_FLOW.indexOf(props.order.status);
  return i >= 0 && i < ORDER_STATUS_FLOW.length - 1 ? ORDER_STATUS_FLOW[i + 1] : null;
});

const statuses = Object.keys(ORDER_STATUS_LABELS) as Order["status"][];

function onSelect(value: string): void {
  if (value !== props.order.status) emit("change-status", value as Order["status"]);
}
</script>

<template>
  <Card class="p-3 md:p-4" data-testid="admin-order">
    <div class="flex flex-col gap-3 md:flex-row md:items-center">
      <button
        type="button"
        class="flex flex-1 items-center gap-3 text-left"
        :aria-expanded="open"
        @click="open = !open"
      >
        <ChevronDown
          :class="cn('h-4 w-4 shrink-0 transition-transform', open && 'rotate-180')"
        />
        <div class="min-w-0 flex-1">
          <div class="text-sm font-semibold">Заказ №{{ orderNumber(order.id) }}</div>
          <div class="truncate text-xs text-muted-foreground">
            {{ date }} · {{ order.address }}
          </div>
        </div>
        <span class="text-sm font-semibold">{{ formatPrice(order.total) }}</span>
      </button>

      <div class="flex items-center gap-2">
        <Badge :class="cn('shrink-0', ORDER_STATUS_CLASS[order.status])">
          {{ ORDER_STATUS_LABELS[order.status] ?? order.status }}
        </Badge>
        <Button
          v-if="nextStatus"
          size="sm"
          class="flex-1 md:flex-none"
          :disabled="saving"
          @click="emit('change-status', nextStatus)"
        >
          {{ ORDER_STATUS_LABELS[nextStatus] }}
        </Button>
        <Select
          :model-value="order.status"
          class="h-8 w-auto"
          aria-label="Статус заказа"
          :disabled="saving"
          @update:model-value="onSelect"
        >
          <option v-for="s in statuses" :key="s" :value="s">{{ ORDER_STATUS_LABELS[s] }}</option>
        </Select>
      </div>
    </div>

    <div v-if="open" class="mt-3 space-y-3 border-t pt-3 text-sm">
      <ul class="space-y-1">
        <li v-for="(item, idx) in order.items ?? []" :key="idx" class="flex justify-between gap-3">
          <span>{{ item.name }} × {{ item.quantity }}</span>
          <span class="shrink-0">{{ formatPrice(item.price * item.quantity) }}</span>
        </li>
      </ul>
      <div class="space-y-1 text-xs text-muted-foreground">
        <p class="flex items-center gap-1.5">
          <MapPin class="h-3.5 w-3.5 shrink-0" /> {{ order.address }}
        </p>
        <p class="flex items-center gap-1.5">
          <CreditCard class="h-3.5 w-3.5 shrink-0" />
          {{ PAYMENT_LABELS[order.payment_method] ?? order.payment_method }}
        </p>
      </div>
    </div>
  </Card>
</template>
