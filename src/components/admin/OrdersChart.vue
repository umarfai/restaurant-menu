<script setup lang="ts">
import { computed } from "vue";
import type { DailyStats } from "@/composables/useAdminAnalytics";
import { formatPrice } from "@/lib/utils";

const props = defineProps<{ daily: DailyStats[] }>();

const max = computed(() => Math.max(1, ...props.daily.map((d) => d.orders)));

function label(day: string, opts: Intl.DateTimeFormatOptions): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString("ru-RU", opts);
}

// Подсказка у краёв графика не вылезает за экран
function tooltipSide(i: number): string {
  if (i < 5) return "left-0";
  if (i > props.daily.length - 6) return "right-0";
  return "";
}

// Подписи оси X: первый, средний и последний день — без наложений на 375 px
const ticks = computed(() => {
  const n = props.daily.length;
  return new Set([0, Math.floor((n - 1) / 2), n - 1]);
});
</script>

<template>
  <figure>
    <div class="flex items-end justify-between text-xs text-muted-foreground">
      <figcaption class="text-sm font-semibold text-foreground">Заказы по дням</figcaption>
      <span>макс. {{ max }}</span>
    </div>
    <div class="relative mt-3 h-40 border-b border-border" aria-hidden="true">
      <div class="absolute inset-x-0 top-0 border-t border-dashed border-border" />
      <div class="absolute inset-0 flex items-end gap-[2px]">
        <div
          v-for="(d, i) in daily"
          :key="d.day"
          class="group relative flex h-full flex-1 items-end justify-center"
        >
          <div
            class="w-full max-w-4 rounded-t bg-primary transition-opacity group-hover:opacity-80"
            :style="{ height: d.orders ? `${(d.orders / max) * 100}%` : '0' }"
          />
          <div
            class="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md border bg-card px-2 py-1 text-xs text-card-foreground shadow group-hover:block"
            :class="tooltipSide(i)"
          >
            <div class="font-semibold">{{ label(d.day, { day: "numeric", month: "long" }) }}</div>
            <div>Заказов: {{ d.orders }}</div>
            <div>Выручка: {{ formatPrice(d.revenue) }}</div>
          </div>
        </div>
      </div>
    </div>
    <div class="mt-1 flex text-xs text-muted-foreground" aria-hidden="true">
      <span
        v-for="(d, i) in daily"
        :key="d.day"
        class="flex-1 whitespace-nowrap"
        :class="i === daily.length - 1 ? 'text-right' : i === 0 ? 'text-left' : 'text-center'"
      >
        {{ ticks.has(i) ? label(d.day, { day: "numeric", month: "short" }) : "" }}
      </span>
    </div>
    <table class="sr-only">
      <caption>
        Заказы и выручка по дням
      </caption>
      <thead>
        <tr>
          <th>День</th>
          <th>Заказов</th>
          <th>Выручка</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="d in daily" :key="d.day">
          <td>{{ label(d.day, { day: "numeric", month: "long" }) }}</td>
          <td>{{ d.orders }}</td>
          <td>{{ formatPrice(d.revenue) }}</td>
        </tr>
      </tbody>
    </table>
  </figure>
</template>
