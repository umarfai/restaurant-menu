<script setup lang="ts">
import TheHeader from "@/components/layout/TheHeader.vue";
import TheFooter from "@/components/layout/TheFooter.vue";
import Toaster from "@/components/ui/Toaster.vue";
import MobileTabBar from "@/components/layout/MobileTabBar.vue";
import FloatingCartButton from "@/components/layout/FloatingCartButton.vue";
import { useOrderStatusRealtime } from "@/composables/useOrders";

useOrderStatusRealtime();
</script>

<template>
  <!-- Снизу отступ под нижнюю панель на телефоне -->
  <div class="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
    <!-- Для клавиатуры: первым Tab можно сразу перейти к содержимому -->
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
    >
      Перейти к содержимому
    </a>
    <TheHeader />
    <main
      id="main-content"
      tabindex="-1"
      class="flex-1 container mx-auto px-4 py-6 focus:outline-none"
    >
      <RouterView v-slot="{ Component }">
        <Transition
          enter-active-class="transition-opacity duration-200"
          leave-active-class="transition-opacity duration-150"
          enter-from-class="opacity-0"
          leave-to-class="opacity-0"
          mode="out-in"
        >
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
    <TheFooter />
    <FloatingCartButton />
    <MobileTabBar />
    <Toaster />
  </div>
</template>
