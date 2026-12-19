<script setup lang="ts">
import { fallbackToOriginal, imageUrl, imageVariantUrl } from "@/lib/imageUpload";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery } from "@tanstack/vue-query";
import { CATALOG_STALE_TIME } from "@/composables/useProducts";
import { loadFonts } from "@/lib/fonts";
import { setPageMeta } from "@/lib/seo";
import { supabase } from "@/lib/supabaseClient";
import { useCart } from "@/composables/useCart";
import { useToast } from "@/composables/useToast";
import Skeleton from "@/components/ui/Skeleton.vue";
import { formatPrice } from "@/lib/utils";
import type { Product, SelectedOptions } from "@/types";
import { buildCartItem, useProductOptions } from "@/composables/useProductOptions";
import { defaultSelection, optionsForCategory } from "@/lib/productOptions";
import ProductOptionsPicker from "@/components/product/ProductOptionsPicker.vue";
import PizzaSizeImage from "@/components/product/PizzaSizeImage.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import Button from "@/components/ui/Button.vue";
import { ArrowLeft, Pizza, ShoppingCart, Star } from "lucide-vue-next";

const route = useRoute();
const router = useRouter();
const { addItem } = useCart();
const { toast } = useToast();

const productId = route.params.id as string;

const {
  data: product,
  isLoading,
  isError,
  error,
  refetch,
} = useQuery<Product | null>({
  queryKey: ["product", productId],
  queryFn: async () => {
    // maybeSingle: «не найдено» — это null, а не ошибка
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("id", productId)
      .maybeSingle();
    if (error) throw error;
    return data as Product | null;
  },
  staleTime: CATALOG_STALE_TIME,
});

// SEO: название и описание товара во вкладке и в meta (превью для ботов — api/product-meta.ts)
watch(
  product,
  (item) => {
    if (item) setPageMeta({ title: item.name, description: item.description || item.name });
    else if (item === null) setPageMeta({ title: "Товар не найден" });
  },
  { immediate: true },
);

// Код 22P02 — id не похож на uuid, показываем «не найдено»
const isBadId = computed(() => (error.value as { code?: string } | null)?.code === "22P02");

// Опции товара (UX-3): справочник из БД; нет таблицы или ошибка — товар без опций
const { data: allOptions } = useProductOptions();
const options = computed(() =>
  product.value ? optionsForCategory(allOptions.value ?? [], product.value.category) : [],
);
const sizes = computed(() => options.value.filter((o) => o.kind === "size"));
const selected = ref<SelectedOptions>({ addons: [] });
watch(options, (list) => (selected.value = defaultSelection(list)), { immediate: true });

const cartItem = computed(() =>
  product.value
    ? buildCartItem(product.value, options.value, options.value.length ? selected.value : undefined)
    : null,
);

function handleAddToCart(): void {
  if (!cartItem.value) return;
  addItem(cartItem.value);
  toast({
    title: "Добавлено в корзину",
    description: [cartItem.value.name, ...(cartItem.value.option_labels ?? [])].join(", "),
  });
}
</script>

<template>
  <div class="min-h-screen bg-background py-6">
    <div class="container mx-auto px-4">
      <!-- Назад -->
      <button
        type="button"
        class="flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
        @click="router.back()"
      >
        <ArrowLeft class="h-4 w-4" aria-hidden="true" />
        Назад
      </button>

      <!-- Skeleton -->
      <div v-if="isLoading" class="grid grid-cols-1 md:grid-cols-2 gap-10">
        <Skeleton class="aspect-square w-full rounded-2xl" />
        <div class="space-y-4">
          <Skeleton class="h-8 w-3/4" />
          <Skeleton class="h-4 w-full" />
          <Skeleton class="h-4 w-4/5" />
          <Skeleton class="h-12 w-1/2 mt-4" />
        </div>
      </div>

      <!-- Контент -->
      <div v-else-if="product" class="grid grid-cols-1 md:grid-cols-2 gap-10 items-start">
        <!-- Изображение -->
        <div class="relative">
          <PizzaSizeImage
            v-if="sizes.length"
            :image="product.image_url"
            :alt="product.name"
            :sizes="sizes"
            :selected-size="selected.size"
          />
          <img
            v-else
            :src="imageVariantUrl(product.image_url, 'medium')"
            :srcset="
              product.image_url
                ? `${imageVariantUrl(product.image_url, 'medium')} 640w, ${imageUrl(product.image_url)} 1200w`
                : undefined
            "
            sizes="(min-width: 768px) 50vw, calc(100vw - 4rem)"
            :alt="product.name"
            width="900"
            height="900"
            fetchpriority="high"
            @load="loadFonts"
            @error="fallbackToOriginal($event, product.image_url)"
            class="w-full aspect-square object-cover rounded-2xl shadow-card"
          />
        </div>

        <!-- Детали -->
        <div class="space-y-5">
          <!-- Категория -->
          <span class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {{ product.category }}
          </span>

          <!-- Название -->
          <h1 class="text-2xl md:text-3xl font-extrabold leading-tight">
            {{ product.name }}
          </h1>

          <!-- Рейтинг -->
          <div class="flex items-center gap-1.5">
            <div
              class="flex items-center gap-0.5"
              role="img"
              :aria-label="`Рейтинг ${product.rating.toFixed(1)} из 5`"
            >
              <Star
                v-for="i in 5"
                :key="i"
                class="h-4 w-4 transition-colors"
                :class="
                  i <= Math.round(product.rating)
                    ? 'fill-yellow-400 text-yellow-400'
                    : 'text-border fill-border'
                "
              />
            </div>
            <span class="text-sm text-muted-foreground" aria-hidden="true">{{
              product.rating.toFixed(1)
            }}</span>
          </div>

          <!-- Описание -->
          <p class="text-muted-foreground text-sm leading-relaxed">
            {{ product.description }}
          </p>

          <!-- Размер, тесто, добавки -->
          <ProductOptionsPicker v-if="options.length" v-model="selected" :options="options" />

          <!-- Цена + В корзину -->
          <div class="flex items-center gap-4 pt-2">
            <div>
              <p class="text-xs text-muted-foreground">Цена</p>
              <p class="text-3xl font-extrabold" data-testid="product-price">
                {{ formatPrice(cartItem?.price ?? product.price) }}
              </p>
            </div>
            <button
              class="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-6 py-3 rounded-full transition-all duration-200 active:scale-95 text-base"
              @click="handleAddToCart"
            >
              <ShoppingCart class="h-5 w-5" aria-hidden="true" />
              В корзину
            </button>
          </div>
        </div>
      </div>

      <!-- Ошибка: неверный id (invalid input syntax) — тоже «не найдено» -->
      <StateMessage
        v-else-if="isError && !isBadId"
        variant="error"
        title="Не удалось загрузить товар"
        @retry="refetch()"
      />

      <!-- Не найдено -->
      <StateMessage
        v-else
        :icon="Pizza"
        title="Товар не найден"
        description="Возможно, его убрали из меню."
      >
        <Button to="/">Вернуться в меню</Button>
      </StateMessage>
    </div>
  </div>
</template>
