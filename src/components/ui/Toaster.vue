<script setup lang="ts">
import { useToast } from "@/composables/useToast";
import { X } from "lucide-vue-next";

const { toasts, dismiss } = useToast();
</script>

<template>
  <Teleport to="body">
    <div
      role="status"
      aria-live="polite"
      class="fixed bottom-20 right-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] md:bottom-4"
    >
      <TransitionGroup
        enter-active-class="transition-all duration-300 ease-out"
        leave-active-class="transition-all duration-200 ease-in"
        enter-from-class="translate-x-full opacity-0"
        enter-to-class="translate-x-0 opacity-100"
        leave-from-class="translate-x-0 opacity-100"
        leave-to-class="translate-x-full opacity-0"
      >
        <div
          v-for="t in toasts"
          :key="t.id"
          :class="[
            'relative rounded-lg border p-4 shadow-lg',
            t.variant === 'destructive'
              ? 'border-destructive bg-destructive text-destructive-foreground'
              : 'border-border bg-background text-foreground',
          ]"
        >
          <button
            type="button"
            class="absolute right-2 top-2 opacity-70 hover:opacity-100"
            aria-label="Закрыть уведомление"
            @click="dismiss(t.id)"
          >
            <X class="h-4 w-4" aria-hidden="true" />
          </button>
          <p class="font-semibold text-sm">{{ t.title }}</p>
          <p v-if="t.description" class="text-sm opacity-90 mt-1">
            {{ t.description }}
          </p>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
