<script setup lang="ts">
import Button from "@/components/ui/Button.vue";
import { formatPrice } from "@/lib/utils";
import type { CartItem } from "@/types";

defineProps<{
  items: CartItem[];
  total: number;
  submitting?: boolean;
}>();
</script>

<template>
  <section class="rounded-panel border border-border bg-card p-3 shadow-sm md:p-5">
    <!-- На телефоне состав заказа свёрнут, чтобы форма помещалась на один экран -->
    <details class="group md:hidden">
      <summary class="cursor-pointer list-none text-sm text-muted-foreground">
        {{ items.length }} {{ items.length === 1 ? "позиция" : "позиций" }} ·
        <span class="underline underline-offset-2">состав заказа</span>
      </summary>
      <ul class="mt-2 space-y-1 text-sm">
        <li v-for="item in items" :key="item.key" class="flex justify-between gap-3">
          <span>
            {{ item.name }} × {{ item.quantity }}
            <span v-if="item.option_labels?.length" class="block text-xs text-muted-foreground">
              {{ item.option_labels.join(", ") }}
            </span>
          </span>
          <span class="shrink-0">{{ formatPrice(item.price * item.quantity) }}</span>
        </li>
      </ul>
    </details>

    <div class="hidden md:block">
      <h2 class="mb-3 text-base font-bold">Ваш заказ</h2>
      <ul class="space-y-2">
        <li
          v-for="item in items"
          :key="item.key"
          class="flex items-center justify-between gap-3 rounded-2xl bg-muted/50 px-3 py-2"
        >
          <div>
            <div class="text-sm font-semibold">{{ item.name }}</div>
            <div class="text-xs text-muted-foreground">
              <template v-if="item.option_labels?.length">
                {{ item.option_labels.join(", ") }} ·
              </template>
              × {{ item.quantity }}
            </div>
          </div>
          <div class="text-sm font-bold">{{ formatPrice(item.price * item.quantity) }}</div>
        </li>
      </ul>
    </div>

    <div
      class="mt-3 hidden items-center justify-between border-t pt-3 text-base font-black md:flex"
    >
      <span>Итого</span>
      <span>{{ formatPrice(total) }}</span>
    </div>

    <Button type="submit" class="mt-3 w-full" size="lg" :disabled="submitting">
      <template v-if="submitting">Оформляем...</template>
      <template v-else>
        Подтвердить заказ<span class="md:hidden">&nbsp;· {{ formatPrice(total) }}</span>
      </template>
    </Button>
  </section>
</template>
