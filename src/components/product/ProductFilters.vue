<script setup lang="ts">
import { ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
import Button from "@/components/ui/Button.vue";
import { Search, X } from "lucide-vue-next";
import { debounce } from "@/lib/utils";

const route = useRoute();
const router = useRouter();

const search = ref((route.query.search as string) ?? "");
const category = ref((route.query.category as string) ?? "");
const minPrice = ref((route.query.min_price as string) ?? "");
const maxPrice = ref((route.query.max_price as string) ?? "");

const emit = defineEmits<{
  filter: [params: Record<string, string>];
}>();

function buildQuery(): Record<string, string> {
  const q: Record<string, string> = {};
  if (search.value) q.search = search.value;
  if (category.value) q.category = category.value;
  if (minPrice.value) q.min_price = minPrice.value;
  if (maxPrice.value) q.max_price = maxPrice.value;
  return q;
}

function applyFilters(): void {
  const q = buildQuery();
  router.replace({ query: q });
  emit("filter", q);
}

const debouncedSearch = debounce(() => applyFilters(), 400);

watch(search, () => debouncedSearch());
watch([category, minPrice, maxPrice], () => applyFilters());

function clearFilters(): void {
  search.value = "";
  category.value = "";
  minPrice.value = "";
  maxPrice.value = "";
  applyFilters();
}
</script>

<template>
  <div class="space-y-4 p-4 rounded-lg border bg-card">
    <div class="relative">
      <Search
        aria-hidden="true"
        class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
      />
      <Input
        v-model="search"
        aria-label="Поиск товаров"
        placeholder="Поиск товаров..."
        class="pl-9"
      />
    </div>

    <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
      <Select v-model="category" aria-label="Категория">
        <option value="">Все категории</option>
        <option value="Пицца">Пицца</option>
        <option value="Напитки">Напитки</option>
        <option value="Десерты">Десерты</option>
      </Select>
      <Input v-model="minPrice" aria-label="Цена от, ₸" type="number" placeholder="Цена от, ₸" />
      <Input v-model="maxPrice" aria-label="Цена до, ₸" type="number" placeholder="Цена до, ₸" />
    </div>

    <Button
      v-if="search || category || minPrice || maxPrice"
      variant="ghost"
      size="sm"
      @click="clearFilters"
    >
      <X class="h-4 w-4 mr-1" aria-hidden="true" />
      Сбросить фильтры
    </Button>
  </div>
</template>
