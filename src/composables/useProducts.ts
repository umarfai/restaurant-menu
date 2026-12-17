import {
  useQuery,
  useInfiniteQuery,
  keepPreviousData,
  type QueryClient,
} from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import type { Product, ProductFilters } from "@/types";
import { computed, type Ref } from "vue";

const PER_PAGE = 12;

/**
 * Сколько данные каталога считаются свежими в открытой вкладке. Потом
 * перезапрос при переходе по страницам или возврате на вкладку — правки
 * админа доходят до покупателей быстро (OPS-4). Админка сбрасывает свой кэш сама.
 */
export const CATALOG_STALE_TIME = 1000 * 30;

/** Одна страница каталога с фильтрами */
async function fetchProductsPage(f: ProductFilters, pageParam: number) {
  const from = pageParam * PER_PAGE;
  // На 1 строку больше: так узнаём, есть ли следующая страница, без
  // count=exact (подсчёт всех строк замедлял ответ на 0,1–0,5 с)
  const to = from + PER_PAGE;

  let query = supabase
    .from("products")
    .select("*")
    .order("created_at", { ascending: false })
    .range(from, to);

  if (f.search) {
    query = query.ilike("name", `%${f.search}%`);
  }
  if (f.category) {
    query = query.eq("category", f.category);
  }
  if (f.brand) {
    query = query.eq("brand", f.brand);
  }
  if (f.min_price !== undefined) {
    query = query.gte("price", f.min_price);
  }
  if (f.max_price !== undefined) {
    query = query.lte("price", f.max_price);
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = data as Product[];
  return {
    products: rows.slice(0, PER_PAGE),
    hasMore: rows.length > PER_PAGE,
    page: pageParam,
  };
}

type ProductsPage = Awaited<ReturnType<typeof fetchProductsPage>>;
const getNextPageParam = (lastPage: ProductsPage) =>
  lastPage.hasMore ? lastPage.page + 1 : undefined;

export function useProducts(filters: Ref<ProductFilters>) {
  return useInfiniteQuery({
    queryKey: computed(() => ["products", filters.value]),
    queryFn: ({ pageParam }) => fetchProductsPage(filters.value, pageParam),
    getNextPageParam,
    initialPageParam: 0,
    staleTime: CATALOG_STALE_TIME,
    // При смене категории старые карточки остаются, пока грузятся новые — без мигания скелетона
    placeholderData: keepPreviousData,
  });
}

/** Заранее загрузить первую страницу (для мгновенного переключения категорий) */
export function prefetchProducts(queryClient: QueryClient, filters: ProductFilters) {
  return queryClient.prefetchInfiniteQuery({
    queryKey: ["products", filters],
    queryFn: ({ pageParam }) => fetchProductsPage(filters, pageParam),
    getNextPageParam,
    initialPageParam: 0,
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useProduct(id: Ref<string>) {
  return useQuery({
    queryKey: computed(() => ["product", id.value]),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id.value)
        .single();
      if (error) throw error;
      return data as Product;
    },
    enabled: computed(() => !!id.value),
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("category");
      if (error) throw error;
      const unique = [...new Set((data as { category: string }[]).map((d) => d.category))];
      return unique.filter(Boolean);
    },
    staleTime: CATALOG_STALE_TIME,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("brand");
      if (error) throw error;
      const unique = [...new Set((data as { brand: string }[]).map((d) => d.brand))];
      return unique.filter(Boolean);
    },
    staleTime: CATALOG_STALE_TIME,
  });
}
