<script setup lang="ts">
import { useRouter } from "vue-router";
import {
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "radix-vue";
import { useCart } from "@/composables/useCart";
import { useAuth } from "@/composables/useAuth";
import { formatPrice } from "@/lib/utils";
import CartItems from "@/components/cart/CartItems.vue";
import Button from "@/components/ui/Button.vue";
import { ArrowRight, X } from "lucide-vue-next";

// Корзина — панель справа поверх меню, как у Dodo. Маршрут /cart вложен
// в главную, поэтому за панелью всегда видно затемнённое меню.
const router = useRouter();
const { items, count, total } = useCart();
const { isAuthenticated } = useAuth();

/** Закрыть: назад, если пришли с сайта, иначе — на главную */
function close(): void {
  if (window.history.state?.back) router.back();
  else router.replace({ name: "home" });
}
</script>

<template>
  <DialogRoot :open="true" @update:open="(v) => !v && close()">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-50 animate-fade-in bg-black/50 backdrop-blur-sm" />
      <DialogContent
        class="fixed inset-0 z-50 flex animate-drawer-in flex-col bg-card text-card-foreground shadow-card-hover focus:outline-none md:inset-y-4 md:left-auto md:right-4 md:w-[440px] md:rounded-panel"
      >
        <header class="flex items-center justify-between gap-4 px-5 pb-3 pt-5 md:px-6">
          <div>
            <DialogTitle as="h1" class="text-2xl font-extrabold">Корзина</DialogTitle>
            <DialogDescription class="text-sm text-muted-foreground">
              <template v-if="items.length">Товаров: {{ count }} на {{ formatPrice(total) }}</template>
              <template v-else>Пока тут пусто</template>
            </DialogDescription>
          </div>
          <button
            type="button"
            aria-label="Закрыть"
            class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted transition-transform hover:scale-105"
            @click="close"
          >
            <X class="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div class="flex-1 overflow-y-auto overscroll-contain px-5 pb-4 md:px-6">
          <CartItems />
        </div>

        <footer
          v-if="items.length > 0"
          class="border-t bg-card px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 md:rounded-b-panel md:px-6"
        >
          <Button v-if="isAuthenticated" to="/checkout" size="lg" class="h-12 w-full rounded-full text-base">
            Оформить заказ
            <ArrowRight class="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
          <Button v-else to="/auth/login?redirect=/checkout" size="lg" class="h-12 w-full rounded-full text-base">
            Войти для оформления
            <ArrowRight class="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        </footer>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
