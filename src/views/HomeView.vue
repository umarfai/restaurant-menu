<script setup lang="ts">
import { fallbackToOriginal, imageVariantUrl, thumbUrl } from "@/lib/imageUpload";
import { ref, computed, watch, onMounted, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { CATALOG_STALE_TIME, prefetchProducts, useProducts } from "@/composables/useProducts";
import ProductCard from "@/components/product/ProductCard.vue";
import ProductCardSkeleton from "@/components/product/ProductCardSkeleton.vue";
import { supabase } from "@/lib/supabaseClient";
import StateMessage from "@/components/ui/StateMessage.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import { Pizza, Search } from "lucide-vue-next";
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
  staleTime: CATALOG_STALE_TIME,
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
  staleTime: CATALOG_STALE_TIME,
});

const stories = computed(() => storiesData.value ?? []);

const filtersFor = (category: string, search = ""): Filters => ({
  search,
  category: category === "Все" ? "" : category,
  brand: "",
  min_price: undefined,
  max_price: undefined,
});
const filters = computed<Filters>(() => filtersFor(activeCategory.value, searchQuery.value));

const {
  data,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  isLoading,
  isError,
  isPlaceholderData,
  refetch,
} = useProducts(filters);

// Когда главная загрузилась, в фоне берём первые страницы всех категорий
// и первые картинки — переключение вкладок становится мгновенным
const queryClient = useQueryClient();
let prefetched = false;
watch(
  () => !isLoading.value && !!categoryData.value?.length,
  (ready) => {
    if (!ready || prefetched) return;
    prefetched = true;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 300));
    idle(() => {
      for (const cat of categoryTabs.value) {
        const f = filtersFor(cat);
        prefetchProducts(queryClient, f).then(() => {
          const cached = queryClient.getQueryData<{
            pages: { products: { image_url: string }[] }[];
          }>(["products", f]);
          cached?.pages[0]?.products
            .slice(0, 4)
            .forEach((p) => (new Image().src = thumbUrl(p.image_url)));
        });
      }
    });
  },
  { immediate: true },
);

const products = computed(() => data.value?.pages.flatMap((p) => p.products) ?? []);

watch(
  () => route.query,
  (q) => {
    activeCategory.value = (q.category as string) || "Все";
    searchQuery.value = (q.search as string) ?? "";
  },
);

// Вкладка «Поиск» в нижней панели ведёт на /#search — ставим фокус в поле
const searchInput = ref<HTMLInputElement | null>(null);

async function focusSearchIfNeeded(): Promise<void> {
  if (route.hash !== "#search") return;
  await nextTick();
  searchInput.value?.focus({ preventScroll: true });
  searchInput.value?.scrollIntoView({ block: "start" });
}

onMounted(focusSearchIfNeeded);
watch(() => route.hash, focusSearchIfNeeded);

function selectCategory(cat: string): void {
  activeCategory.value = cat;
  router.replace({
    query: { ...route.query, category: cat === "Все" ? undefined : cat },
  });
}
</script>

<template>
  <div class="min-h-screen bg-background bg-glow-top">
    <div class="mx-auto max-w-7xl px-4 pb-14 pt-4 md:px-6 lg:px-8">
      <h1 class="sr-only">Меню</h1>
      <section v-if="storiesLoading || stories.length > 0" class="mt-5">
        <div class="mb-3 flex items-center justify-between">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-[0.22em] text-primary-strong">
              Stories
            </p>
            <h2 class="text-base font-bold">Курируемые подборки</h2>
          </div>
        </div>

        <div v-if="storiesLoading" class="flex gap-4 overflow-hidden pb-3 md:gap-6">
          <div
            v-for="i in 6"
            :key="i"
            class="flex w-24 flex-shrink-0 flex-col items-center gap-2 md:w-28"
          >
            <Skeleton class="h-24 w-24 rounded-full md:h-28 md:w-28" />
            <Skeleton class="h-3 w-14" />
          </div>
        </div>
        <!-- Отступы внутри прокрутки: кружок при наведении увеличивается и не обрезается -->
        <div
          v-else
          class="no-scrollbar -mx-2 flex gap-4 overflow-x-auto px-2 pb-3 pt-2 md:gap-6"
          role="region"
          aria-label="Stories"
          tabindex="0"
        >
          <div
            v-for="story in stories"
            :key="story.id"
            class="flex w-24 flex-shrink-0 flex-col items-center gap-2 text-center md:w-28"
            :title="story.subtitle"
          >
            <div
              class="rounded-full bg-gradient-to-tr from-primary-strong via-primary to-primary p-[3px] transition-transform duration-200 hover:scale-105"
            >
              <img
                :src="imageVariantUrl(story.image, 'small')"
                :alt="story.title"
                width="104"
                height="104"
                decoding="async"
                @error="fallbackToOriginal($event, story.image)"
                class="h-[84px] w-[84px] rounded-full border-[3px] border-background object-cover md:h-[104px] md:w-[104px]"
              />
            </div>
            <div class="text-xs font-semibold leading-tight md:text-sm">{{ story.title }}</div>
          </div>
        </div>
      </section>

      <div class="relative mt-6">
        <Search
          aria-hidden="true"
          class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <input
          id="search"
          ref="searchInput"
          v-model="searchQuery"
          type="search"
          aria-label="Поиск по меню"
          placeholder="Найти любимый товар..."
          class="w-full scroll-mt-24 rounded-full border border-border bg-card py-3 pl-10 pr-4 text-sm outline-none transition focus:border-ring focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <!-- Категории прилипают под шапкой при прокрутке -->
      <nav
        aria-label="Категории"
        data-testid="category-bar"
        class="sticky top-16 z-30 -mx-4 mt-3 bg-background/95 px-4 py-2 backdrop-blur md:-mx-6 md:px-6 lg:-mx-8 lg:px-8"
      >
        <div class="no-scrollbar flex items-center gap-2 overflow-x-auto">
          <button
            v-for="cat in categoryTabs"
            :key="cat"
            type="button"
            class="cat-nav-item min-h-11 flex-shrink-0"
            :class="{ active: activeCategory === cat }"
            :aria-pressed="activeCategory === cat"
            @click="selectCategory(cat)"
          >
            {{ cat }}
          </button>
        </div>
      </nav>

      <section class="mt-4" aria-labelledby="products-heading" :aria-busy="isLoading">
        <h2 id="products-heading" class="sr-only">Товары</h2>
        <div v-if="isLoading" class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <ProductCardSkeleton v-for="i in 8" :key="i" />
        </div>

        <StateMessage
          v-else-if="isError"
          variant="error"
          title="Не удалось загрузить меню"
          @retry="refetch()"
        />

        <template v-else-if="products.length > 0">
          <div
            class="grid grid-cols-2 gap-3 transition-opacity md:gap-4 sm:grid-cols-3 xl:grid-cols-4"
            :class="{ 'opacity-60': isPlaceholderData }"
          >
            <ProductCard
              v-for="(product, i) in products"
              :key="product.id"
              :product="product"
              :priority="i < 2"
            />
          </div>

          <div v-if="hasNextPage" class="mt-6 flex justify-center">
            <button
              class="rounded-full border-2 border-primary px-8 py-3 text-sm font-bold text-foreground transition hover:bg-primary hover:text-primary-foreground disabled:opacity-50"
              :disabled="isFetchingNextPage"
              @click="() => fetchNextPage()"
            >
              {{ isFetchingNextPage ? "Загрузка..." : "Показать ещё" }}
            </button>
          </div>
        </template>

        <StateMessage
          v-else
          :icon="Pizza"
          title="Ничего не найдено"
          description="Попробуйте другой запрос или выберите другую категорию."
        />
      </section>
    </div>
  </div>
</template>
