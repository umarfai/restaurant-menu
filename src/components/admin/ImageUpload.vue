<script setup lang="ts">
import { getErrorMessage } from "@/lib/errors";
import { ref } from "vue";
import Button from "@/components/ui/Button.vue";
import { useToast } from "@/composables/useToast";
import { PLACEHOLDER_IMAGE, uploadImage } from "@/lib/imageUpload";
import { ImageUp, Loader2, X } from "lucide-vue-next";

const props = defineProps<{
  id: string;
  /** Папка в bucket products: products, stories, promo */
  folder: string;
}>();

const model = defineModel<string>({ required: true });
const { toast } = useToast();
const input = ref<HTMLInputElement | null>(null);
const isUploading = ref(false);

async function onChange(e: Event): Promise<void> {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  target.value = "";
  if (!file) return;

  isUploading.value = true;
  try {
    model.value = await uploadImage(file, props.folder);
  } catch (err) {
    toast({
      title: "Не удалось загрузить фото",
      description: getErrorMessage(err),
      variant: "destructive",
    });
  } finally {
    isUploading.value = false;
  }
}
</script>

<template>
  <div class="flex items-center gap-3">
    <img
      :src="model || PLACEHOLDER_IMAGE"
      alt="Превью"
      class="h-16 w-16 shrink-0 rounded-md border border-border bg-secondary object-cover"
    />
    <input
      :id="id"
      ref="input"
      type="file"
      accept="image/*"
      class="sr-only"
      :disabled="isUploading"
      @change="onChange"
    />
    <Button type="button" variant="outline" :disabled="isUploading" @click="input?.click()">
      <Loader2 v-if="isUploading" class="mr-2 h-4 w-4 animate-spin" />
      <ImageUp v-else class="mr-2 h-4 w-4" />
      {{ isUploading ? "Загрузка..." : model ? "Заменить фото" : "Загрузить фото" }}
    </Button>
    <Button
      v-if="model && !isUploading"
      type="button"
      variant="ghost"
      aria-label="Убрать фото"
      @click="model = ''"
    >
      <X class="h-4 w-4" />
    </Button>
  </div>
</template>
