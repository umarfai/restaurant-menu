<script setup lang="ts">
import { computed } from "vue";
import { fallbackToOriginal, imageUrl, imageVariantUrl, isCutout } from "@/lib/imageUpload";
import { loadFonts } from "@/lib/fonts";
import type { ProductOption } from "@/types";

// Пицца в круге, как у Dodo: точечные круги — все размеры,
// пицца плавно растёт или уменьшается до выбранного.
const props = defineProps<{
  image: string | null;
  alt: string;
  sizes: ProductOption[];
  selectedSize?: string;
}>();

/** Диаметр в см из подписи "25 см"; нет числа — по множителю цены */
function diameter(o: ProductOption): number {
  const cm = parseInt(o.note, 10);
  return Number.isFinite(cm) && cm > 0 ? cm : Math.sqrt(Number(o.multiplier)) * 30;
}

// Самый большой круг занимает 92% блока, остальные — пропорционально диаметру
const MAX_SHARE = 92;
const maxCm = computed(() => Math.max(...props.sizes.map(diameter)));
const rings = computed(() =>
  props.sizes
    .map((o) => ({ id: o.id, share: (diameter(o) / maxCm.value) * MAX_SHARE }))
    .sort((a, b) => a.share - b.share),
);
const pizzaShare = computed(
  () => rings.value.find((r) => r.id === props.selectedSize)?.share ?? rings.value[0]?.share ?? 60,
);
</script>

<template>
  <div
    class="relative aspect-square w-full"
    data-testid="pizza-size-image"
  >
    <!-- Точечные круги размеров (пунктир из круглых точек, как у Dodo) -->
    <svg aria-hidden="true" class="absolute inset-0 h-full w-full text-muted-foreground/60">
      <circle
        v-for="ring in rings"
        :key="ring.id"
        cx="50%"
        cy="50%"
        :r="`${ring.share / 2}%`"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-dasharray="0.5 7"
        class="transition-opacity duration-500"
        :class="ring.share <= pizzaShare ? 'opacity-0' : 'opacity-100'"
      />
    </svg>
    <img
      :src="imageVariantUrl(image, 'medium')"
      :srcset="image ? `${imageVariantUrl(image, 'medium')} 640w, ${imageUrl(image)} 1200w` : undefined"
      sizes="(min-width: 768px) 520px, 100vw"
      :alt="alt"
      width="900"
      height="900"
      fetchpriority="high"
      class="absolute left-1/2 top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 transition-[width] duration-500 ease-out motion-reduce:transition-none"
      :class="
        isCutout(image)
          ? 'object-contain drop-shadow-2xl'
          : 'rounded-full object-cover shadow-hero'
      "
      :style="{ width: `${pizzaShare}%` }"
      @load="loadFonts"
      @error="fallbackToOriginal($event, image)"
    />
  </div>
</template>
