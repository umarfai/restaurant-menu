<script setup lang="ts">
import { useCart } from "@/composables/useCart";
import { useAuth } from "@/composables/useAuth";
import { formatPrice } from "@/lib/utils";
import CartItems from "@/components/cart/CartItems.vue";
import Button from "@/components/ui/Button.vue";
import { RouterLink } from "vue-router";
import { ShoppingBag, ArrowRight } from "lucide-vue-next";

const { items, total } = useCart();
const { isAuthenticated } = useAuth();
</script>

<template>
  <div class="max-w-3xl mx-auto space-y-6">
    <h1 class="text-2xl font-bold">Корзина</h1>

    <CartItems />

    <div v-if="items.length > 0" class="space-y-4 pt-4">
      <div class="flex items-center justify-between text-lg font-bold border-t pt-4">
        <span>Итого к оплате:</span>
        <span>{{ formatPrice(total) }}</span>
      </div>

      <div class="flex flex-col-reverse gap-3 sm:flex-row">
        <RouterLink to="/">
          <Button variant="outline">
            <ShoppingBag class="h-4 w-4 mr-2" />
            Продолжить покупки
          </Button>
        </RouterLink>

        <RouterLink v-if="isAuthenticated" to="/checkout">
          <Button>
            Оформить заказ
            <ArrowRight class="h-4 w-4 ml-2" />
          </Button>
        </RouterLink>
        <RouterLink v-else to="/auth/login?redirect=/checkout">
          <Button>
            Войти для оформления
            <ArrowRight class="h-4 w-4 ml-2" />
          </Button>
        </RouterLink>
      </div>
    </div>
  </div>
</template>
