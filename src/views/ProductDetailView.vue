<script setup lang="ts">
import { PLACEHOLDER_IMAGE } from "@/lib/imageUpload";
import { computed, ref } from "vue";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { useQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useCart } from "@/composables/useCart";
import { useToast } from "@/composables/useToast";
import Skeleton from "@/components/ui/Skeleton.vue";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";
import StateMessage from "@/components/ui/StateMessage.vue";
import Button from "@/components/ui/Button.vue";
import { ArrowLeft, Pizza, ShoppingCart, Star } from "lucide-vue-next";

const route = useRoute();
const router = useRouter();
const { addItem } = useCart();
const { toast } = useToast();

const productId = route.params.id as string;

const { data: product, isLoading, isError, error, refetch } = useQuery<Product | null>({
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
});

// Код 22P02 — id не похож на uuid, показываем «не найдено»
const isBadId = computed(() => (error.value as { code?: string } | null)?.code === "22P02");

const selectedSize = ref("стандартная");
const sizes = [
  { label: "Маленькая", value: "маленькая", cm: "25 см", multiplier: 0.8 },
  { label: "Стандартная", value: "стандартная", cm: "30 см", multiplier: 1 },
  { label: "Большая", value: "большая", cm: "35 см", multiplier: 1.35 },
] as const;

function getPrice(base: number): number {
  const s = sizes.find((s) => s.value === selectedSize.value);
  return Math.round(base * (s?.multiplier ?? 1));
}

function handleAddToCart(): void {
  if (!product.value) return;
  addItem({
    product_id: product.value.id,
    name: `${product.value.name} (${selectedSize.value})`,
    price: getPrice(product.value.price),
    image_url: product.value.image_url,
  });
  toast({ title: "Добавлено в корзину", description: product.value.name });
}
</script>

<template>
  <div class="min-h-screen bg-background py-6">
    <div class="container mx-auto px-4">
      <!-- Назад -->
      <button
        class="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        @click="router.back()"
      >
        <ArrowLeft class="h-4 w-4" />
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
          <img
            :src="product.image_url || PLACEHOLDER_IMAGE"
            :alt="product.name"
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
            <div class="flex items-center gap-0.5">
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
            <span class="text-sm text-muted-foreground">{{ product.rating.toFixed(1) }}</span>
          </div>

          <!-- Описание -->
          <p class="text-muted-foreground text-sm leading-relaxed">
            {{ product.description }}
          </p>

          <!-- Размер -->
          <div class="space-y-2">
            <p class="text-sm font-semibold">Размер</p>
            <div class="flex gap-2 flex-wrap">
              <button
                v-for="size in sizes"
                :key="size.value"
                class="px-4 py-2 rounded-full text-sm font-medium border-2 transition-all duration-150"
                :class="
                  selectedSize === size.value
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-transparent hover:border-foreground'
                "
                @click="selectedSize = size.value"
              >
                {{ size.label }}
                <span class="opacity-70 text-xs"> · {{ size.cm }}</span>
              </button>
            </div>
          </div>

          <!-- Цена + В корзину -->
          <div class="flex items-center gap-4 pt-2">
            <div>
              <p class="text-xs text-muted-foreground">Цена</p>
              <p class="text-3xl font-extrabold">{{ formatPrice(getPrice(product.price)) }}</p>
            </div>
            <button
              class="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-6 py-3 rounded-full transition-all duration-200 active:scale-95 text-base"
              @click="handleAddToCart"
            >
              <ShoppingCart class="h-5 w-5" />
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
        <RouterLink to="/">
          <Button>Вернуться в меню</Button>
        </RouterLink>
      </StateMessage>
    </div>
  </div>
</template>
