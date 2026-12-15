import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useToast } from "@/composables/useToast";
import { ERROR_TEXT, getErrorMessage } from "@/lib/errors";

export type Category = {
  id: number;
  name: string;
  slug: string;
  sort_order: number;
};

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-zа-яё0-9\s-]/gi, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Категории каталога из таблицы categories */
export function useAdminCategories() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: categories, isError, refetch } = useQuery({
    queryKey: ["catalog-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Category[];
    },
  });

  /** Возвращает true, если категория добавлена */
  async function addCategory(name: string, slug: string): Promise<boolean> {
    const trimmed = name.trim();
    if (!trimmed) {
      toast({ title: "Введите название категории", variant: "destructive" });
      return false;
    }

    const { error } = await supabase.from("categories").insert({
      name: trimmed,
      slug: toSlug(slug.trim() || trimmed),
      sort_order: ((categories.value?.length ?? 0) + 1) * 10,
    });

    if (error) {
      toast({ title: ERROR_TEXT.save, description: getErrorMessage(error), variant: "destructive" });
      return false;
    }

    queryClient.invalidateQueries({ queryKey: ["catalog-categories"] });
    queryClient.invalidateQueries({ queryKey: ["products"] });
    toast({ title: "Категория добавлена" });
    return true;
  }

  return { categories, isError, refetch, addCategory };
}
