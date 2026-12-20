<script setup lang="ts">
import { fallbackToOriginal, imageVariantUrl, isCutout } from "@/lib/imageUpload";
import { computed, ref, watch } from "vue";
import Badge from "@/components/ui/Badge.vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import CategoryForm from "@/components/admin/CategoryForm.vue";
import ProductForm from "@/components/admin/ProductForm.vue";
import { useAdminCategories } from "@/composables/useAdminCategories";
import { useAdminProducts } from "@/composables/useAdminProducts";
import { formatPrice } from "@/lib/utils";
import Skeleton from "@/components/ui/Skeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { PackageOpen, Pencil, Plus } from "lucide-vue-next";
import type { Product } from "@/types";

const { categories } = useAdminCategories();
const { products, isLoading, isError, refetch } = useAdminProducts();

const categoryNames = computed(() => (categories.value ?? []).map((c) => c.name));
const activeCategory = ref("Пиццы");

watch(
  categoryNames,
  (names) => {
    if (names.length && !names.includes(activeCategory.value)) {
      activeCategory.value = names[0];
    }
  },
  { immediate: true },
);

const filteredProducts = computed(() =>
  (products.value ?? []).filter((p) => p.category === activeCategory.value),
);

// Форма товара: formKey пересоздаёт её при смене товара
const showForm = ref(false);
const editingProduct = ref<Product | null>(null);
const formKey = ref(0);

function openForm(product: Product | null): void {
  editingProduct.value = product;
  formKey.value++;
  showForm.value = true;
}

function closeForm(): void {
  showForm.value = false;
  editingProduct.value = null;
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap gap-2">
      <button
        v-for="name in categoryNames"
        :key="name"
        :class="[
          'rounded-full px-4 py-2 text-sm font-semibold transition',
          activeCategory === name
            ? 'bg-primary text-primary-foreground'
            : 'bg-muted text-muted-foreground hover:bg-muted/80',
        ]"
        @click="activeCategory = name"
      >
        {{ name }}
      </button>
    </div>

    <CategoryForm @added="activeCategory = $event" />

    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-lg font-bold">Управление каталогом</h2>
        <p class="text-sm text-muted-foreground">Товары выбранной категории.</p>
      </div>
      <Button @click="openForm(null)">
        <Plus class="mr-2 h-4 w-4" />
        Добавить товар
      </Button>
    </div>

    <Transition
      enter-active-class="transition-all duration-200"
      leave-active-class="transition-all duration-150"
      enter-from-class="opacity-0 -translate-y-2"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <ProductForm
        v-if="showForm"
        :key="formKey"
        :product="editingProduct"
        :categories="categoryNames"
        :default-category="activeCategory"
        @close="closeForm"
      />
    </Transition>

    <div v-if="isLoading" class="space-y-2">
      <Skeleton v-for="i in 4" :key="i" class="h-20 w-full" />
    </div>
    <StateMessage
      v-else-if="isError"
      variant="error"
      title="Не удалось загрузить товары"
      @retry="refetch()"
    />
    <StateMessage
      v-else-if="!filteredProducts.length"
      :icon="PackageOpen"
      title="В этой категории пока нет товаров"
    >
      <Button @click="openForm(null)">Добавить товар</Button>
    </StateMessage>
    <div v-else class="space-y-2">
      <Card v-for="p in filteredProducts" :key="p.id" class="flex items-center gap-4 p-4">
        <img
          :src="imageVariantUrl(p.image_url, 'small')"
          :alt="p.name"
          width="48"
          height="48"
          loading="lazy"
          class="h-12 w-12 shrink-0 rounded"
          :class="isCutout(p.image_url) ? 'object-contain' : 'object-cover'"
          @error="fallbackToOriginal($event, p.image_url)"
        />
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-medium">{{ p.name }}</p>
          <p class="text-xs text-muted-foreground">{{ p.category }} · {{ p.brand }}</p>
        </div>
        <span class="whitespace-nowrap text-sm font-semibold">{{ formatPrice(p.price) }}</span>
        <Badge>{{ p.stock }} шт</Badge>
        <Button variant="ghost" size="icon" :aria-label="`Изменить ${p.name}`" @click="openForm(p)">
          <Pencil class="h-4 w-4" />
        </Button>
      </Card>
    </div>
  </div>
</template>
