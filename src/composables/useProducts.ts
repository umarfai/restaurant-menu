import { useQuery, useInfiniteQuery } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import type { Product, ProductFilters } from "@/types";
import { computed, type Ref } from "vue";

const PER_PAGE = 12;

export function useProducts(filters: Ref<ProductFilters>) {
  return useInfiniteQuery({
    queryKey: computed(() => ["products", filters.value]),
    queryFn: async ({ pageParam = 0 }) => {
      const f = filters.value;
      const from = pageParam * PER_PAGE;
      const to = from + PER_PAGE - 1;

      let query = supabase
        .from("products")
        .select("*", { count: "exact" })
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

      const { data, error, count } = await query;
      if (error) throw error;

      return {
        products: data as Product[],
        total: count ?? 0,
        page: pageParam as number,
      };
    },
    getNextPageParam: (lastPage) => {
      const nextPage = lastPage.page + 1;
      return nextPage * PER_PAGE < lastPage.total ? nextPage : undefined;
    },
    initialPageParam: 0,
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
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("category");
      if (error) throw error;
      const unique = [
        ...new Set((data as { category: string }[]).map((d) => d.category)),
      ];
      return unique.filter(Boolean);
    },
    staleTime: 1000 * 60 * 10,
  });
}

export function useBrands() {
  return useQuery({
    queryKey: ["brands"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("brand");
      if (error) throw error;
      const unique = [
        ...new Set((data as { brand: string }[]).map((d) => d.brand)),
      ];
      return unique.filter(Boolean);
    },
    staleTime: 1000 * 60 * 10,
  });
}
