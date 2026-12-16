<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { ShoppingCart } from "lucide-vue-next";
import { useCartStore } from "@/stores/cart";
import { formatPrice } from "@/lib/utils";

const route = useRoute();
const cart = useCartStore();

// На корзине, оформлении и в админке кнопка не нужна
const hiddenRoutes = ["cart", "checkout"];
const visible = computed(
  () =>
    cart.count > 0 &&
    !hiddenRoutes.includes(String(route.name ?? "")) &&
    !route.path.startsWith("/admin"),
);
</script>

<template>
  <!-- Отступ, чтобы кнопка не закрывала конец страницы -->
  <div v-if="visible" class="h-20" aria-hidden="true" />

  <Transition
    enter-active-class="transition duration-200 ease-out"
    leave-active-class="transition duration-150 ease-in"
    enter-from-class="translate-y-4 opacity-0"
    leave-to-class="translate-y-4 opacity-0"
  >
    <RouterLink
      v-if="visible"
      to="/cart"
      data-testid="floating-cart"
      class="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 flex min-h-12 items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground shadow-card-hover transition-transform active:scale-95 md:bottom-6 md:right-6"
    >
      <ShoppingCart class="h-5 w-5" aria-hidden="true" />
      <span class="sr-only">Корзина:</span>
      <span>{{ formatPrice(cart.total) }}</span>
      <span
        class="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary-foreground px-1 text-xs leading-none text-primary"
      >
        {{ cart.count }}<span class="sr-only"> шт.</span>
      </span>
    </RouterLink>
  </Transition>
</template>
