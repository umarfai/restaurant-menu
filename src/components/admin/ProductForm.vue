<script setup lang="ts">
import { reactive } from "vue";
import Button from "@/components/ui/Button.vue";
import Card from "@/components/ui/Card.vue";
import Input from "@/components/ui/Input.vue";
import Select from "@/components/ui/Select.vue";
import Textarea from "@/components/ui/Textarea.vue";
import ImageUpload from "@/components/admin/ImageUpload.vue";
import { useAdminProducts, type ProductPayload } from "@/composables/useAdminProducts";
import type { Product } from "@/types";

const props = defineProps<{
  /** Товар для редактирования; null — новый товар */
  product: Product | null;
  categories: string[];
  defaultCategory: string;
}>();

const emit = defineEmits<{ close: [] }>();

const { saveProduct, isSaving } = useAdminProducts();

const p = props.product;
const form = reactive<ProductPayload>({
  name: p?.name ?? "",
  description: p?.description ?? "",
  price: p?.price ?? 0,
  category: p?.category ?? props.defaultCategory,
  brand: p?.brand ?? "",
  image_url: p?.image_url ?? "",
  stock: p?.stock ?? 0,
});

async function submit(): Promise<void> {
  try {
    await saveProduct({ id: props.product?.id, payload: { ...form, price: Math.max(0, Math.round(Number(form.price) || 0)) },
    });
    emit("close");
  } catch {
    // ошибку уже показал toast в useAdminProducts
  }
}
</script>

<template>
  <Card class="space-y-4 p-6">
    <h3 class="font-semibold">{{ product ? "Редактировать товар" : "Новый товар" }}</h3>
    <div class="grid gap-4 md:grid-cols-2">
      <div class="space-y-2">
        <label class="text-sm font-medium" for="product-name">Название</label>
        <Input id="product-name" v-model="form.name" placeholder="Название товара" />
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium" for="product-price">Цена, ₸</label>
        <Input
          id="product-price"
          v-model.number="form.price"
          type="number"
          min="0"
          step="1"
          inputmode="numeric"
          placeholder="0"
        />
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium" for="product-category">Категория</label>
        <Select id="product-category" v-model="form.category">
          <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
        </Select>
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium" for="product-brand">Бренд</label>
        <Input id="product-brand" v-model="form.brand" placeholder="Бренд" />
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium" for="product-image">Фото</label>
        <ImageUpload id="product-image" v-model="form.image_url" folder="products" />
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium" for="product-stock">На складе</label>
        <Input id="product-stock" v-model.number="form.stock" type="number" placeholder="0" />
      </div>
    </div>
    <div class="space-y-2">
      <label class="text-sm font-medium" for="product-description">Описание</label>
      <Textarea id="product-description" v-model="form.description" placeholder="Описание товара" />
    </div>
    <div class="flex gap-2">
      <Button :disabled="isSaving" @click="submit">
        {{ isSaving ? "Сохранение..." : "Сохранить" }}
      </Button>
      <Button variant="outline" @click="emit('close')">Отмена</Button>
    </div>
  </Card>
</template>
