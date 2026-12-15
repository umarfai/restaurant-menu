<script setup lang="ts">
import { ref } from "vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Input from "@/components/ui/Input.vue";
import { useAdminCategories } from "@/composables/useAdminCategories";

const emit = defineEmits<{ added: [name: string] }>();

const { addCategory } = useAdminCategories();
const name = ref("");
const slug = ref("");

async function submit(): Promise<void> {
  const added = name.value.trim();
  if (await addCategory(name.value, slug.value)) {
    name.value = "";
    slug.value = "";
    emit("added", added);
  }
}
</script>

<template>
  <Card class="space-y-4 p-4">
    <div class="text-sm font-semibold">Добавить новую категорию</div>
    <div class="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
      <div class="space-y-2">
        <label class="text-sm font-medium" for="category-name">Название</label>
        <Input id="category-name" v-model="name" placeholder="Кофе и чай" />
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium" for="category-slug">Слаг</label>
        <Input id="category-slug" v-model="slug" placeholder="coffee-and-tea" />
      </div>
      <Button @click="submit">Добавить</Button>
    </div>
  </Card>
</template>
