<script setup lang="ts">
import { computed, ref } from "vue";
import { useQuery } from "@tanstack/vue-query";
import { useLocalStorage } from "@vueuse/core";
import { supabase } from "@/lib/supabaseClient";
import { CATALOG_STALE_TIME } from "@/composables/useProducts";
import { fallbackToOriginal, imageVariantUrl } from "@/lib/imageUpload";
import Skeleton from "@/components/ui/Skeleton.vue";
import StoryViewer from "@/components/home/StoryViewer.vue";
import type { Story } from "@/types";

const emit = defineEmits<{ "select-category": [category: string] }>();

const { data, isLoading } = useQuery({
  queryKey: ["home-stories"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("home_stories")
      .select("id, title, subtitle, image, category")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Story[];
  },
  staleTime: CATALOG_STALE_TIME,
});
const stories = computed(() => data.value ?? []);

// Просмотренные истории — серое кольцо, как в мессенджерах
const viewed = useLocalStorage<string[]>("viewed-stories", []);
function markViewed(id: string): void {
  if (!viewed.value.includes(id)) viewed.value = [...viewed.value, id].slice(-50);
}

const viewerOpen = ref(false);
const viewerIndex = ref(0);
function openStory(i: number): void {
  viewerIndex.value = i;
  viewerOpen.value = true;
}
</script>

<template>
  <section v-if="isLoading || stories.length > 0" class="mt-5" aria-labelledby="stories-heading">
    <div class="mb-3">
      <p class="text-[11px] font-bold uppercase tracking-[0.22em] text-primary-strong">Stories</p>
      <h2 id="stories-heading" class="text-base font-bold">Курируемые подборки</h2>
    </div>

    <div v-if="isLoading" class="flex gap-4 overflow-hidden pb-3 md:gap-6">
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
    <div v-else class="no-scrollbar -mx-2 flex gap-4 overflow-x-auto px-2 pb-3 pt-2 md:gap-6">
      <button
        v-for="(story, i) in stories"
        :key="story.id"
        type="button"
        class="group flex w-24 flex-shrink-0 flex-col items-center gap-2 rounded-xl text-center md:w-28"
        :aria-label="`Открыть историю: ${story.title}`"
        @click="openStory(i)"
      >
        <span
          class="rounded-full p-[3px] transition-transform duration-200 group-hover:scale-105"
          :class="
            viewed.includes(story.id)
              ? 'bg-muted-foreground/40'
              : 'bg-gradient-to-tr from-primary-strong via-primary to-primary'
          "
        >
          <img
            :src="imageVariantUrl(story.image, 'small')"
            alt=""
            width="104"
            height="104"
            decoding="async"
            class="h-[84px] w-[84px] rounded-full border-[3px] border-background object-cover md:h-[104px] md:w-[104px]"
            @error="fallbackToOriginal($event, story.image)"
          />
        </span>
        <span class="text-xs font-semibold leading-tight md:text-sm">{{ story.title }}</span>
      </button>
    </div>

    <StoryViewer
      v-model:open="viewerOpen"
      v-model:index="viewerIndex"
      :stories="stories"
      @viewed="markViewed"
      @select-category="emit('select-category', $event)"
    />
  </section>
</template>
