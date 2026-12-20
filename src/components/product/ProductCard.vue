<script setup lang="ts">
import { fallbackToOriginal, isCutout, thumbUrl } from "@/lib/imageUpload";
import { loadFonts } from "@/lib/fonts";
import { RouterLink } from "vue-router";
import type { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useCart } from "@/composables/useCart";
import { useToast } from "@/composables/useToast";
import { ShoppingCart, Sparkles } from "lucide-vue-next";
import { computed, ref, useTemplateRef } from "vue";
import { useIntersectionObserver } from "@vueuse/core";
import { buildCartItem, useProductOptions } from "@/composables/useProductOptions";
import {
  defaultSelection,
  minPrice,
  optionsForCategory,
  sizesLabel,
} from "@/lib/productOptions";

const props = defineProps<{
  product: Product;
  /** Карточка на первом экране: грузим картинку сразу и с высоким приоритетом (LCP) */
  priority?: boolean;
}>();

// Картинки ниже первого экрана грузим, только когда карточка подъезжает к экрану.
// Встроенный loading="lazy" на телефоне качает с запасом в 1–2 экрана, и эти
// картинки отнимают канал у главной картинки (LCP).
const imageBox = useTemplateRef<HTMLElement>("imageBox");
const showImage = ref(!!props.priority);
const { stop: stopObserver } = useIntersectionObserver(
  imageBox,
  ([entry]) => {
    if (!entry?.isIntersecting) return;
    showImage.value = true;
    stopObserver();
  },
  { rootMargin: "100px" },
);

const { addItem } = useCart();
const { toast } = useToast();
const adding = ref(false);

// Быстрое добавление: опции по умолчанию (стандартный размер, традиционное тесто)
const { data: allOptions } = useProductOptions();
const options = computed(() => optionsForCategory(allOptions.value ?? [], props.product.category));
// Цена «от» — самый дешёвый размер (тот же расчёт, что на странице товара)
const fromPrice = computed(() => minPrice(props.product.price, options.value));
const sizes = computed(() => sizesLabel(options.value));

function handleAddToCart(): void {
  adding.value = true;
  const list = options.value;
  addItem(buildCartItem(props.product, list, list.length ? defaultSelection(list) : undefined));
  toast({ title: "Добавлено в корзину", description: props.product.name });
  setTimeout(() => (adding.value = false), 600);
}

function getBadge(): { label: string; class: string } | null {
  const b = (props.product as Product & { badge?: string }).badge;
  if (b === "хит" || b === "hit") return { label: "хит", class: "badge-hit" };
  if (b === "новинка" || b === "new") return { label: "новинка", class: "badge-new" };
  if (b === "обновили" || b === "updated") return { label: "обновили", class: "badge-updated" };
  if (b === "выгодно" || b === "promo") return { label: "выгодно", class: "badge-promo" };
  return null;
}
</script>

<template>
  <div class="pizza-card group relative overflow-hidden">
    <!-- Дубль ссылки на картинке — мышью удобно, с клавиатуры пропускаем (есть ссылка-название) -->
    <RouterLink
      :to="{ name: 'product', params: { id: product.id } }"
      class="block relative"
      tabindex="-1"
      aria-hidden="true"
    >
      <div ref="imageBox" class="relative aspect-[4/3] overflow-hidden bg-secondary">
        <img
          v-if="showImage"
          :src="thumbUrl(product.image_url)"
          alt=""
          width="480"
          height="360"
          class="h-full w-full transition duration-500"
          :class="
            isCutout(product.image_url)
              ? 'object-contain p-3 drop-shadow-xl group-hover:scale-105'
              : 'object-cover group-hover:scale-110'
          "
          :loading="priority ? 'eager' : 'lazy'"
          :fetchpriority="priority ? 'high' : 'low'"
          decoding="async"
          @load="priority && loadFonts()"
          @error="fallbackToOriginal($event, product.image_url)"
        />
        <div
          v-if="!isCutout(product.image_url)"
          class="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent"
        />
      </div>
    </RouterLink>

    <span
      v-if="getBadge()"
      :class="[
        'absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em]',
        getBadge()!.class,
      ]"
    >
      {{ getBadge()!.label }}
    </span>

    <div class="flex flex-1 flex-col gap-2 p-4">
      <div class="flex items-center justify-between gap-3">
        <RouterLink :to="{ name: 'product', params: { id: product.id } }" class="block rounded-sm">
          <h3
            class="text-sm font-extrabold leading-snug text-foreground transition hover:text-primary-strong"
          >
            {{ product.name }}
          </h3>
        </RouterLink>
        <div
          class="rounded-full bg-accent px-2 py-1 text-[10px] font-semibold text-accent-foreground"
          aria-hidden="true"
        >
          <Sparkles class="h-3 w-3" />
        </div>
      </div>

      <p class="line-clamp-2 text-xs leading-relaxed text-muted-foreground">
        {{ product.description }}
      </p>

      <div class="mt-auto flex items-end justify-between gap-3 pt-2">
        <div class="flex flex-col">
          <span
            v-if="sizes"
            class="mb-1 whitespace-nowrap text-[11px] font-medium text-muted-foreground"
            data-testid="card-sizes"
          >
            {{ sizes }}
          </span>
          <span
            class="whitespace-nowrap text-lg font-black leading-none text-foreground"
            data-testid="card-price"
          >
            <template v-if="fromPrice !== null">
              <span class="text-sm font-semibold">от</span> {{ formatPrice(fromPrice) }}
            </template>
            <template v-else>{{ formatPrice(product.price) }}</template>
          </span>
        </div>

        <button
          class="flex min-h-11 items-center gap-1.5 rounded-full bg-primary px-3.5 py-2 text-[11px] font-bold text-primary-foreground shadow-md transition-all duration-200 hover:bg-primary/90 active:scale-95"
          :class="{ 'scale-95 opacity-75': adding }"
          :aria-label="`В корзину: ${product.name}`"
          @click.prevent="handleAddToCart"
        >
          <ShoppingCart class="h-3.5 w-3.5" aria-hidden="true" />
          <span class="hidden sm:inline">В корзину</span>
        </button>
      </div>
    </div>
  </div>
</template>
