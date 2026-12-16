<script setup lang="ts">
import { PLACEHOLDER_IMAGE } from "@/lib/imageUpload";
import { RouterLink } from "vue-router";
import type { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useCart } from "@/composables/useCart";
import { useToast } from "@/composables/useToast";
import { ShoppingCart, Sparkles } from "lucide-vue-next";
import { computed, ref } from "vue";
import { buildCartItem, useProductOptions } from "@/composables/useProductOptions";
import { defaultSelection, optionsForCategory } from "@/lib/productOptions";

const props = defineProps<{
  product: Product;
}>();

const { addItem } = useCart();
const { toast } = useToast();
const adding = ref(false);

// Быстрое добавление: опции по умолчанию (стандартный размер, традиционное тесто)
const { data: allOptions } = useProductOptions();
const options = computed(() => optionsForCategory(allOptions.value ?? [], props.product.category));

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
      <div class="relative aspect-[4/3] overflow-hidden bg-secondary">
        <img
          :src="product.image_url || PLACEHOLDER_IMAGE"
          alt=""
          class="h-full w-full object-cover transition duration-500 group-hover:scale-110"
          loading="lazy"
        />
        <div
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
          <span class="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">от</span>
          <span class="text-lg font-black leading-none text-foreground">
            {{ formatPrice(product.price) }}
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
