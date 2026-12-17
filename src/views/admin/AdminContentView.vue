<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
import { useAdminCategories } from "@/composables/useAdminCategories";
import Textarea from "@/components/ui/Textarea.vue";
import ImageUpload from "@/components/admin/ImageUpload.vue";
import { fallbackToOriginal, imageVariantUrl } from "@/lib/imageUpload";
import { useAdminSettings, type PromoSettings } from "@/composables/useAdminSettings";
import { useAdminStories, type StoryInput } from "@/composables/useAdminStories";
import ConfirmDialog from "@/components/ui/ConfirmDialog.vue";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { Image as ImageIcon, Images, Plus, Save, Trash2 } from "lucide-vue-next";

const {
  stories,
  isLoading: storiesLoading,
  isError: storiesError,
  refetch: refetchStories,
  addStory,
  removeStory,
} = useAdminStories();
const {
  settings,
  isError: settingsError,
  refetch: refetchSettings,
  saveSetting,
} = useAdminSettings();

// Удаление story — только после подтверждения
const storyToDelete = ref<{ id: string; title: string } | null>(null);
const confirmOpen = ref(false);

function askRemove(s: { id: string; title: string }): void {
  storyToDelete.value = s;
  confirmOpen.value = true;
}

function confirmRemove(): void {
  if (storyToDelete.value) removeStory(storyToDelete.value.id);
}

// Категории для story — из той же таблицы, что вкладки каталога
const { categories } = useAdminCategories();

const emptyStory = (): StoryInput => ({ title: "", subtitle: "", image: "", category: "Пиццы" });
const story = reactive(emptyStory());

async function submitStory(): Promise<void> {
  if (await addStory({ ...story })) Object.assign(story, emptyStory());
}

const promo = reactive<PromoSettings>({ ...settings.value.promo });
watch(
  () => settings.value.promo,
  (value) => Object.assign(promo, value),
);
</script>

<template>
  <div class="space-y-6">
    <section class="space-y-3">
      <h2 class="text-lg font-bold">Stories</h2>
      <div class="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card class="space-y-4 p-4">
          <div class="flex items-center gap-2 text-sm font-semibold">
            <ImageIcon class="h-4 w-4 text-primary-strong" />
            Редактор stories
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium" for="story-title">Заголовок</label>
            <Input id="story-title" v-model="story.title" placeholder="Например: Комбо день" />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium" for="story-subtitle">Описание</label>
            <Textarea
              id="story-subtitle"
              v-model="story.subtitle"
              placeholder="Короткий текст для карточки"
            />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium" for="story-image">Изображение</label>
            <ImageUpload id="story-image" v-model="story.image" folder="stories" />
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium" for="story-category">Категория</label>
            <Select id="story-category" v-model="story.category">
              <option v-for="cat in categories ?? []" :key="cat.id" :value="cat.name">
                {{ cat.name }}
              </option>
            </Select>
          </div>
          <Button @click="submitStory">
            <Plus class="mr-2 h-4 w-4" />
            Добавить story
          </Button>
        </Card>

        <div v-if="storiesLoading" class="space-y-2">
          <Skeleton v-for="i in 3" :key="i" class="h-28 w-full" />
        </div>
        <StateMessage
          v-else-if="storiesError"
          variant="error"
          compact
          title="Не удалось загрузить stories"
          @retry="refetchStories()"
        />
        <StateMessage
          v-else-if="!stories?.length"
          :icon="Images"
          compact
          title="Stories пока нет"
          description="Добавьте первую story в редакторе."
        />
        <div v-else class="space-y-2">
          <Card v-for="s in stories" :key="s.id" class="overflow-hidden p-0">
            <div class="grid gap-0 md:grid-cols-[180px_1fr]">
              <img
                :src="imageVariantUrl(s.image, 'small')"
                :alt="s.title"
                loading="lazy"
                class="h-full w-full object-cover"
                @error="fallbackToOriginal($event, s.image)"
              />
              <div class="p-4">
                <div class="mb-2 flex items-center justify-between gap-2">
                  <span
                    class="rounded-full bg-primary/10 px-2 py-1 text-[10px] font-bold uppercase text-primary-strong"
                    >{{ s.category }}</span
                  >
                  <button
                    class="flex h-11 w-11 items-center justify-center rounded-md text-destructive hover:bg-destructive/10 sm:h-9 sm:w-9"
                    :aria-label="`Удалить ${s.title}`"
                    @click="askRemove(s)"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
                <div class="text-sm font-bold">{{ s.title }}</div>
                <div class="mt-1 text-xs text-muted-foreground">{{ s.subtitle }}</div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>

    <section class="space-y-3">
      <h2 class="text-lg font-bold">Промо-баннер</h2>
      <StateMessage
        v-if="settingsError"
        variant="error"
        compact
        title="Не удалось загрузить настройки"
        description="Сохранение перезапишет текущие значения. Сначала повторите загрузку."
        @retry="refetchSettings()"
      />
      <Card class="space-y-4 p-4">
        <div class="space-y-2">
          <label class="text-sm font-medium" for="promo-title">Заголовок</label>
          <Input id="promo-title" v-model="promo.title" placeholder="Соберите свой день вкусно" />
        </div>
        <div class="space-y-2">
          <label class="text-sm font-medium" for="promo-subtitle">Описание</label>
          <Textarea id="promo-subtitle" v-model="promo.subtitle" placeholder="Промо-описание" />
        </div>
        <div class="space-y-2">
          <label class="text-sm font-medium" for="promo-image">Изображение</label>
          <ImageUpload id="promo-image" v-model="promo.image" folder="promo" />
        </div>
        <Button @click="saveSetting('promo', { ...promo }, 'Промо-баннер сохранён')">
          <Save class="mr-2 h-4 w-4" />
          Сохранить промо
        </Button>
      </Card>
    </section>

    <ConfirmDialog
      v-model:open="confirmOpen"
      title="Удалить story?"
      :description="`«${storyToDelete?.title ?? ''}» исчезнет с главной страницы.`"
      confirm-text="Удалить"
      destructive
      @confirm="confirmRemove"
    />
  </div>
</template>
