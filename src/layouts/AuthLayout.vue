<script setup lang="ts">
import Toaster from "@/components/ui/Toaster.vue";
import { ShoppingCart } from "lucide-vue-next";
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-background p-4">
    <div class="w-full max-w-md space-y-6">
      <div class="text-center">
        <RouterLink
          to="/"
          class="inline-flex items-center gap-2 text-2xl font-bold"
        >
          <ShoppingCart class="h-8 w-8 text-primary" />
          OnlineShop
        </RouterLink>
      </div>
      <RouterView v-slot="{ Component }">
        <Transition
          enter-active-class="transition-all duration-200"
          leave-active-class="transition-all duration-150"
          enter-from-class="opacity-0 translate-y-2"
          leave-to-class="opacity-0 -translate-y-2"
          mode="out-in"
        >
          <component :is="Component" />
        </Transition>
      </RouterView>
    </div>
    <Toaster />
  </div>
</template>
