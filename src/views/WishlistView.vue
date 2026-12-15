<script setup lang="ts">
import { RouterLink } from "vue-router";
import { useWishlist } from "@/composables/useWishlist";
import ProductCard from "@/components/product/ProductCard.vue";
import ProductCardSkeleton from "@/components/product/ProductCardSkeleton.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import Button from "@/components/ui/Button.vue";
import { Heart } from "lucide-vue-next";

const { wishlistItems, isLoading, isError, refetch } = useWishlist();
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-2xl font-bold flex items-center gap-2">
      <Heart class="h-6 w-6" />
      Избранное
    </h1>

    <div
      v-if="isLoading"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      <ProductCardSkeleton v-for="i in 4" :key="i" />
    </div>

    <StateMessage
      v-else-if="isError"
      variant="error"
      title="Не удалось загрузить избранное"
      @retry="refetch()"
    />

    <div
      v-else-if="wishlistItems && wishlistItems.length > 0"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      <ProductCard v-for="product in wishlistItems" :key="product.id" :product="product" />
    </div>

    <StateMessage
      v-else
      :icon="Heart"
      title="Список избранного пуст"
      description="Добавляйте товары, нажимая на сердечко."
    >
      <RouterLink to="/">
        <Button>Перейти в меню</Button>
      </RouterLink>
    </StateMessage>
  </div>
</template>
