<script setup lang="ts">
import { fallbackToOriginal, imageUrl, imageVariantUrl, isCutout } from "@/lib/imageUpload";
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery } from "@tanstack/vue-query";
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "radix-vue";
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
import { Pizza, X } from "lucide-vue-next";

// Товар — окно поверх меню, как у Dodo. Маршрут /product/:id вложен в главную,
// поэтому прямая ссылка тоже открывает меню с окном поверх.
const route = useRoute();
const router = useRouter();
const { addItem } = useCart();
const { toast } = useToast();

const productId = computed(() => route.params.id as string);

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
      .eq("id", productId.value)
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

/** Закрыть окно: назад в меню, если пришли из него, иначе — на главную */
function close(): void {
  if (window.history.state?.back) router.back();
  else router.replace({ name: "home" });
}

function handleAddToCart(): void {
  if (!cartItem.value) return;
  addItem(cartItem.value);
  toast({
    title: "Добавлено в корзину",
    description: [cartItem.value.name, ...(cartItem.value.option_labels ?? [])].join(", "),
  });
  close();
}
</script>

<template>
  <DialogRoot :open="true" @update:open="(v) => !v && close()">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 animate-fade-in bg-black/50 backdrop-blur-sm" />
      <DialogContent
        class="fixed inset-x-0 bottom-0 top-3 z-50 flex animate-sheet-up flex-col overflow-hidden rounded-t-3xl bg-card text-card-foreground shadow-card-hover focus:outline-none md:inset-0 md:m-auto md:h-[min(640px,calc(100vh-4rem))] md:w-[min(1020px,calc(100vw-8rem))] md:animate-dialog-in md:flex-row md:overflow-visible md:rounded-panel"
      >
        <!-- Крестик: на телефоне внутри окна, на компьютере — снаружи справа -->
        <button
          type="button"
          aria-label="Закрыть"
          class="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-background/80 text-foreground backdrop-blur transition-transform hover:scale-105 md:-right-16 md:top-0 md:bg-card"
          @click="close"
        >
          <X class="h-6 w-6" aria-hidden="true" />
        </button>

        <!-- Загрузка -->
        <template v-if="isLoading">
          <DialogTitle class="sr-only">Загрузка товара</DialogTitle>
          <DialogDescription class="sr-only">Подождите, товар загружается</DialogDescription>
          <div class="flex items-center justify-center p-8 md:flex-1">
            <Skeleton class="aspect-square w-3/4 rounded-full" />
          </div>
          <div class="space-y-4 p-6 md:w-[420px]">
            <Skeleton class="h-8 w-3/4" />
            <Skeleton class="h-4 w-full" />
            <Skeleton class="h-12 w-full" />
          </div>
        </template>

        <!-- Товар: на телефоне всё листается, на компьютере — только правая колонка -->
        <div
          v-else-if="product"
          class="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row md:overflow-visible"
        >
          <!-- Только картинка, без подложки -->
          <div class="flex shrink-0 items-center justify-center px-6 pt-10 md:flex-1 md:p-10">
            <PizzaSizeImage
              v-if="sizes.length"
              class="max-w-[520px]"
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
              sizes="(min-width: 768px) 520px, 100vw"
              :alt="product.name"
              width="900"
              height="900"
              fetchpriority="high"
              class="aspect-square w-full max-w-[440px]"
              :class="
                isCutout(product.image_url)
                  ? 'object-contain drop-shadow-2xl'
                  : 'rounded-3xl object-cover'
              "
              @load="loadFonts"
              @error="fallbackToOriginal($event, product.image_url)"
            />
          </div>

          <!-- Описание и выбор -->
          <div class="flex flex-col md:min-h-0 md:w-[420px] md:shrink-0 md:rounded-r-panel md:bg-muted/40">
            <div class="flex-1 space-y-4 p-6 md:min-h-0 md:overflow-y-auto md:pt-8">
              <DialogTitle as="h1" class="pr-12 text-2xl font-extrabold leading-tight md:pr-0">
                {{ product.name }}
              </DialogTitle>
              <DialogDescription
                class="text-sm leading-relaxed text-muted-foreground"
                :class="{ 'sr-only': !product.description }"
              >
                {{ product.description || product.name }}
              </DialogDescription>
              <ProductOptionsPicker v-if="options.length" v-model="selected" :options="options" />
            </div>

            <!-- Кнопка всегда видна внизу -->
            <div
              class="sticky bottom-0 bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:bg-transparent md:p-6"
            >
              <button
                type="button"
                class="h-12 w-full rounded-full bg-primary text-base font-bold text-primary-foreground transition-all duration-200 hover:bg-primary/90 active:scale-[0.98]"
                @click="handleAddToCart"
              >
                В корзину за
                <span data-testid="product-price">{{
                  formatPrice(cartItem?.price ?? product.price)
                }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Ошибка: неверный id (invalid input syntax) — тоже «не найдено» -->
        <div v-else class="flex flex-1 items-center justify-center p-6">
          <DialogTitle class="sr-only">Товар</DialogTitle>
          <DialogDescription class="sr-only">Товар недоступен</DialogDescription>
          <StateMessage
            v-if="isError && !isBadId"
            variant="error"
            title="Не удалось загрузить товар"
            @retry="refetch()"
          />
          <StateMessage
            v-else
            :icon="Pizza"
            title="Товар не найден"
            description="Возможно, его убрали из меню."
          >
            <Button @click="close">Вернуться в меню</Button>
          </StateMessage>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
