<script setup lang="ts">
import { PAYMENT_LABELS } from "@/composables/useOrders";
import { formatDeliveryTime } from "@/lib/deliveryTime";
import { formatPhone } from "@/lib/phone";
import { Clock, CreditCard, MapPin, MessageSquare, Phone } from "lucide-vue-next";
import type { Order } from "@/types";

defineProps<{ order: Order }>();
</script>

<template>
  <div class="space-y-1 text-xs text-muted-foreground">
    <p class="flex items-center gap-1.5">
      <MapPin class="h-3.5 w-3.5 shrink-0" /> {{ order.address }}
    </p>
    <p v-if="order.phone" class="flex items-center gap-1.5">
      <Phone class="h-3.5 w-3.5 shrink-0" /> {{ formatPhone(order.phone) }}
    </p>
    <p class="flex items-center gap-1.5">
      <Clock class="h-3.5 w-3.5 shrink-0" /> {{ formatDeliveryTime(order.delivery_time) }}
    </p>
    <p v-if="order.payment_method" class="flex items-center gap-1.5">
      <CreditCard class="h-3.5 w-3.5 shrink-0" />
      {{ PAYMENT_LABELS[order.payment_method] ?? order.payment_method }}
    </p>
    <p v-if="order.comment" class="flex items-start gap-1.5">
      <MessageSquare class="mt-0.5 h-3.5 w-3.5 shrink-0" />
      <span class="break-words">{{ order.comment }}</span>
    </p>
  </div>
</template>
