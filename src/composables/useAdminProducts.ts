import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useToast } from "@/composables/useToast";
import { ERROR_TEXT, getErrorMessage } from "@/lib/errors";
import type { Product } from "@/types";

export type ProductPayload = Pick<
  Product,
  "name" | "description" | "price" | "category" | "brand" | "image_url" | "stock"
>;

/** Все товары для админки + сохранение (создание/редактирование) */
export function useAdminProducts() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const productsQuery = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Product[];
    },
  });

  const saveMutation = useMutation({
    mutationFn: async ({ id, payload }: { id?: string; payload: ProductPayload }) => {
      const { error } = id
        ? await supabase.from("products").update(payload).eq("id", id)
        : await supabase.from("products").insert(payload);
      if (error) throw error;
    },
    onSuccess: (_data, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["product"] });
      toast({ title: id ? "Товар обновлён" : "Товар добавлен" });
    },
    onError: (err) => {
      toast({ title: ERROR_TEXT.save, description: getErrorMessage(err), variant: "destructive" });
    },
  });

  return {
    products: productsQuery.data,
    isLoading: productsQuery.isLoading,
    isError: productsQuery.isError,
    refetch: productsQuery.refetch,
    saveProduct: saveMutation.mutateAsync,
    isSaving: saveMutation.isPending,
  };
}
