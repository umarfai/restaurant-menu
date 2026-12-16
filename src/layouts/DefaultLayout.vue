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
    <TheHeader />
    <main class="flex-1 container mx-auto px-4 py-6">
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
