<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery } from "@tanstack/vue-query";
import { useProducts } from "@/composables/useProducts";
import ProductCard from "@/components/product/ProductCard.vue";
import ProductCardSkeleton from "@/components/product/ProductCardSkeleton.vue";
import { supabase } from "@/lib/supabaseClient";
import { Search, MapPin, Flame, Rocket } from "lucide-vue-next";
import type { ProductFilters as Filters } from "@/types";

const route = useRoute();
const router = useRouter();

const activeCategory = ref<string>((route.query.category as string) || "Все");
const searchQuery = ref<string>((route.query.search as string) ?? "");

const { data: categoryData } = useQuery({
  queryKey: ["catalog-categories"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) throw error;
    return (data ?? []) as Array<{
      id: number;
      name: string;
      slug: string;
      sort_order: number;
    }>;
  },
});

const categoryTabs = computed(() => [
  "Все",
  ...(categoryData.value ?? []).map((item) => item.name),
]);

const { data: storiesData, isLoading: storiesLoading } = useQuery({
  queryKey: ["home-stories"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("home_stories")
      .select("*")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) throw error;
    return (data ?? []) as Array<{
      id: string;
      title: string;
      subtitle: string;
      image: string;
      category: string;
    }>;
  },
});

const stories = computed(() => storiesData.value ?? []);

const filters = computed<Filters>(() => ({
  search: searchQuery.value,
  category: activeCategory.value === "Все" ? "" : activeCategory.value,
  brand: "",
  min_price: undefined,
  max_price: undefined,
}));

const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
  useProducts(filters);

const products = computed(
  () => data.value?.pages.flatMap((p) => p.products) ?? []
);

watch(
  () => route.query,
  (q) => {
    activeCategory.value = (q.category as string) || "Все";
    searchQuery.value = (q.search as string) ?? "";
  }
);

function selectCategory(cat: string): void {
  activeCategory.value = cat;
  router.replace({
    query: { ...route.query, category: cat === "Все" ? undefined : cat },
  });
}
</script>

<template>
  <div
    class="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,92,0,0.18),_transparent_34%),_linear-gradient(180deg,_#fff7f2_0%,_#f7f7f8_100%)]"
  >
    <div class="mx-auto max-w-7xl px-4 pb-14 pt-4 md:px-6 lg:px-8">
      <section v-if="stories.length > 0" class="mt-5">
        <div class="mb-3 flex items-center justify-between">
          <div>
            <p
              class="text-[11px] font-bold uppercase tracking-[0.22em] text-orange-600"
            >
              Stories
            </p>
            <h2 class="text-base font-bold">Курируемые подборки</h2>
          </div>
        </div>

        <div v-if="storiesLoading" class="text-sm text-muted-foreground">
          Загрузка stories...
        </div>
        <div v-else class="flex gap-3 overflow-x-auto pb-3">
          <div
            v-for="story in stories"
            :key="story.id"
            class="min-w-[220px] overflow-hidden rounded-[24px] border border-border bg-white shadow-sm"
          >
            <img
              :src="story.image"
              :alt="story.title"
              class="h-40 w-full object-cover"
            />
            <div class="p-3">
              <div class="text-sm font-bold">{{ story.title }}</div>
              <div class="mt-1 text-xs text-muted-foreground">
                {{ story.subtitle }}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="mt-5 grid gap-3 sm:grid-cols-3">
        <div
          class="rounded-[24px] border border-border bg-white/80 p-4 shadow-sm backdrop-blur"
        >
          <div
            class="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-orange-600"
          >
            <Rocket class="h-4 w-4" />
          </div>
          <div class="text-sm font-semibold">
            Супербыстрая экспресс-доставка
          </div>
          <div class="mt-1 text-xs text-muted-foreground">
            От момента заказа до ваших дверей — без лишних пауз.
          </div>
        </div>

        <div
          class="rounded-[24px] border border-border bg-white/80 p-4 shadow-sm backdrop-blur"
        >
          <div
            class="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-600"
          >
            <Flame class="h-4 w-4" />
          </div>
          <div class="text-sm font-semibold">Горячая подача по максимуму</div>
          <div class="mt-1 text-xs text-muted-foreground">
            Секретный chef-стиль для каждого заказа.
          </div>
        </div>

        <div
          class="rounded-[24px] border border-border bg-white/80 p-4 shadow-sm backdrop-blur"
        >
          <div
            class="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600"
          >
            <MapPin class="h-4 w-4" />
          </div>
          <div class="text-sm font-semibold">Карта точной доставки</div>
          <div class="mt-1 text-xs text-muted-foreground">
            Все адреса приведены в одну наглядную линию.
          </div>
        </div>
      </section>

      <section
        class="mt-6 rounded-[28px] border border-border bg-card/90 p-3 shadow-[0_12px_40px_-30px_rgba(15,23,42,0.4)] backdrop-blur"
      >
        <div class="flex flex-col gap-3 md:flex-row md:items-center">
          <div class="relative flex-1">
            <Search
              class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            />
            <input
              v-model="searchQuery"
              type="search"
              placeholder="Найти любимый товар..."
              class="w-full rounded-full border border-border bg-background py-3 pl-10 pr-4 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-200"
            />
          </div>

          <div class="flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              v-for="cat in categoryTabs"
              :key="cat"
              class="cat-nav-item flex-shrink-0"
              :class="{ active: activeCategory === cat }"
              @click="selectCategory(cat)"
            >
              {{ cat }}
            </button>
          </div>
        </div>
      </section>

      <section class="mt-6">
        <div
          v-if="isLoading"
          class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
        >
          <ProductCardSkeleton v-for="i in 8" :key="i" />
        </div>

        <template v-else-if="products.length > 0">
          <div
            class="grid grid-cols-2 gap-3 md:gap-4 sm:grid-cols-3 xl:grid-cols-4"
          >
            <ProductCard
              v-for="product in products"
              :key="product.id"
              :product="product"
            />
          </div>

          <div v-if="hasNextPage" class="mt-6 flex justify-center">
            <button
              class="rounded-full border-2 border-orange-500 px-8 py-3 text-sm font-bold text-orange-600 transition hover:bg-orange-500 hover:text-white disabled:opacity-50"
              :disabled="isFetchingNextPage"
              @click="() => fetchNextPage()"
            >
              {{ isFetchingNextPage ? "Загрузка..." : "Показать ещё" }}
            </button>
          </div>
        </template>

        <div
          v-else
          class="rounded-[28px] border border-dashed border-border bg-white/80 py-16 text-center"
        >
          <div class="mb-3 text-5xl">🍕</div>
          <p class="text-lg font-semibold">Ничего не найдено</p>
          <p class="mt-1 text-sm text-muted-foreground">
            Попробуйте другой запрос или выберите другую категорию.
          </p>
        </div>
      </section>
    </div>
  </div>
</template>
