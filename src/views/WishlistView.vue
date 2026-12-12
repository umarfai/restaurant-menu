<script setup lang="ts">
import { useWishlist } from "@/composables/useWishlist";
import ProductCard from "@/components/product/ProductCard.vue";
import ProductCardSkeleton from "@/components/product/ProductCardSkeleton.vue";
import { Heart } from "lucide-vue-next";

const { wishlistItems, isLoading } = useWishlist();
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

    <div
      v-else-if="wishlistItems && wishlistItems.length > 0"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
    >
      <ProductCard
        v-for="product in wishlistItems"
        :key="product.id"
        :product="product"
      />
    </div>

    <div v-else class="text-center py-12 text-muted-foreground">
      <Heart class="h-12 w-12 mx-auto mb-4 opacity-50" />
      <p class="text-lg">Список избранного пуст</p>
      <p class="text-sm mt-1">Добавляйте товары, нажимая на сердечко</p>
    </div>
  </div>
</template>
