import { useQuery, useMutation, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useAuth } from "@/composables/useAuth";
import type { Product } from "@/types";
import { computed } from "vue";

export function useWishlist() {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const {
    data: wishlistItems,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: computed(() => ["wishlist", user.value?.id]),
    queryFn: async () => {
      if (!user.value) return [];
      const { data, error } = await supabase
        .from("wishlist")
        .select("product_id, products(*)")
        .eq("user_id", user.value.id);
      if (error) throw error;
      return (data ?? []).map((w: Record<string, unknown>) => w.products as Product);
    },
    enabled: isAuthenticated,
  });

  const { mutateAsync: toggleWishlist } = useMutation({
    mutationFn: async (productId: string) => {
      if (!user.value) throw new Error("Необходимо авторизоваться");

      const { data: existing } = await supabase
        .from("wishlist")
        .select("id")
        .eq("user_id", user.value.id)
        .eq("product_id", productId)
        .single();

      const { error } = existing
        ? await supabase.from("wishlist").delete().eq("id", existing.id)
        : await supabase.from("wishlist").insert({ user_id: user.value.id, product_id: productId });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wishlist"] });
    },
  });

  function isInWishlist(productId: string): boolean {
    return (wishlistItems.value ?? []).some((p) => p?.id === productId);
  }

  return {
    wishlistItems,
    isLoading,
    isError,
    refetch,
    toggleWishlist,
    isInWishlist,
  };
}
