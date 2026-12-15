import { useQuery, useQueryClient } from "@tanstack/vue-query";
import { supabase } from "@/lib/supabaseClient";
import { useToast } from "@/composables/useToast";
import { ERROR_TEXT, getErrorMessage } from "@/lib/errors";

export type Story = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  category: string;
};

export type StoryInput = Omit<Story, "id">;

/** Stories на главной (таблица home_stories) */
export function useAdminStories() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: stories, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-home-stories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("home_stories")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Story[];
    },
  });

  function refresh(): void {
    queryClient.invalidateQueries({ queryKey: ["admin-home-stories"] });
    queryClient.invalidateQueries({ queryKey: ["home-stories"] });
  }

  /** Возвращает true, если story добавлена */
  async function addStory(input: StoryInput): Promise<boolean> {
    if (!input.title.trim() || !input.subtitle.trim()) {
      toast({ title: "Заполните заголовок и описание", variant: "destructive" });
      return false;
    }

    const { error } = await supabase.from("home_stories").insert({
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      image: input.image.trim(),
      category: input.category,
      is_active: true,
      sort_order: 0,
    });

    if (error) {
      toast({ title: ERROR_TEXT.save, description: getErrorMessage(error), variant: "destructive" });
      return false;
    }

    refresh();
    toast({ title: "Stories обновлены" });
    return true;
  }

  async function removeStory(id: string): Promise<void> {
    const { error } = await supabase.from("home_stories").delete().eq("id", id);
    if (error) {
      toast({ title: ERROR_TEXT.delete, description: getErrorMessage(error), variant: "destructive" });
      return;
    }
    refresh();
    toast({ title: "Story удалена" });
  }

  return { stories, isLoading, isError, refetch, addStory, removeStory };
}
