<script setup lang="ts">
import Toaster from "@/components/ui/Toaster.vue";
import BrandLogo from "@/components/layout/BrandLogo.vue";
</script>

<template>
  <main class="flex min-h-screen items-center justify-center bg-background p-4">
    <div class="w-full max-w-md space-y-6">
      <div class="text-center">
        <RouterLink to="/" class="inline-flex rounded-xl">
          <BrandLogo />
          <span class="sr-only">— на главную</span>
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
  </main>
</template>
