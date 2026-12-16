<script setup lang="ts">
import { fallbackToOriginal, imageVariantUrl } from "@/lib/imageUpload";
import { useCart } from "@/composables/useCart";
import { formatPrice } from "@/lib/utils";
import Button from "@/components/ui/Button.vue";
import StateMessage from "@/components/ui/StateMessage.vue";
import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-vue-next";

const { items, total, removeItem, updateQuantity } = useCart();
</script>

<template>
  <StateMessage
    v-if="items.length === 0"
    :icon="ShoppingCart"
    title="Корзина пуста"
    description="Добавьте товары из каталога."
  >
    <Button to="/">Перейти в меню</Button>
  </StateMessage>

  <div v-else class="space-y-4">
    <TransitionGroup
      enter-active-class="transition-all duration-300"
      leave-active-class="transition-all duration-200"
      enter-from-class="opacity-0 -translate-x-4"
      leave-to-class="opacity-0 translate-x-4"
    >
      <div v-for="item in items" :key="item.key" class="flex gap-4 p-4 rounded-lg border bg-card">
        <img
          :src="imageVariantUrl(item.image_url, 'small')"
          alt=""
          width="80"
          height="80"
          loading="lazy"
          decoding="async"
          @error="fallbackToOriginal($event, item.image_url)"
          class="h-20 w-20 rounded-md object-cover shrink-0"
        />
        <div class="flex-1 min-w-0">
          <h2 class="font-medium text-sm truncate">{{ item.name }}</h2>
          <p v-if="item.option_labels?.length" class="text-xs text-muted-foreground">
            {{ item.option_labels.join(", ") }}
          </p>
          <p class="text-lg font-bold mt-1">{{ formatPrice(item.price) }}</p>
          <div class="flex items-center gap-2 mt-2">
            <Button
              variant="outline"
              size="icon"
              class="h-11 w-11 sm:h-8 sm:w-8"
              :aria-label="`Уменьшить количество: ${item.name}`"
              @click="updateQuantity(item.key, item.quantity - 1)"
            >
              <Minus class="h-3 w-3" aria-hidden="true" />
            </Button>
            <span class="text-sm font-medium w-8 text-center" aria-live="polite">
              <span class="sr-only">Количество:</span>
              <span data-testid="cart-qty">{{ item.quantity }}</span>
            </span>
            <Button
              variant="outline"
              size="icon"
              class="h-11 w-11 sm:h-8 sm:w-8"
              :aria-label="`Увеличить количество: ${item.name}`"
              @click="updateQuantity(item.key, item.quantity + 1)"
            >
              <Plus class="h-3 w-3" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <div class="flex flex-col items-end justify-between">
          <Button
            variant="ghost"
            size="icon"
            class="h-11 w-11 text-destructive sm:h-8 sm:w-8"
            :aria-label="`Удалить из корзины: ${item.name}`"
            @click="removeItem(item.key)"
          >
            <Trash2 class="h-4 w-4" aria-hidden="true" />
          </Button>
          <span class="text-sm font-semibold">{{ formatPrice(item.price * item.quantity) }}</span>
        </div>
      </div>
    </TransitionGroup>

    <div class="flex items-center justify-between pt-4 border-t">
      <span class="text-lg font-bold">Итого:</span>
      <span class="text-xl font-bold">{{ formatPrice(total) }}</span>
    </div>
  </div>
</template>
