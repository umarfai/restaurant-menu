<script setup lang="ts">
import { useWebsiteSettings } from "@/composables/useWebsiteSettings";

withDefaults(defineProps<{ nameClass?: string }>(), { nameClass: "" });

const { siteSettings } = useWebsiteSettings();
</script>

<template>
  <span class="flex items-center gap-2">
    <!-- Знак: томат-пицца с листиком -->
    <svg viewBox="0 0 40 40" class="h-9 w-9 flex-shrink-0" aria-hidden="true">
      <circle cx="20" cy="23" r="15" class="fill-primary" />
      <path
        d="M20 23 L20 8.5 A14.5 14.5 0 0 1 33.6 18 Z"
        class="fill-primary-foreground"
        opacity="0.18"
      />
      <path
        d="M11 20a10 10 0 0 1 5-6"
        class="stroke-primary-foreground"
        stroke-width="2.2"
        stroke-linecap="round"
        fill="none"
        opacity="0.6"
      />
      <circle cx="15" cy="27" r="1.8" class="fill-primary-foreground" opacity="0.85" />
      <circle cx="24" cy="29" r="1.8" class="fill-primary-foreground" opacity="0.85" />
      <circle cx="27" cy="23" r="1.5" class="fill-primary-foreground" opacity="0.85" />
      <path
        d="M20 9c-2.5-3.5-7-4-9.5-2 2.5 1.5 5.5 2.2 9.5 2Zm0 0c2.5-3.5 7-4 9.5-2-2.5 1.5-5.5 2.2-9.5 2Z"
        class="fill-green-600 dark:fill-green-500"
      />
      <path
        d="M20 9V3.5"
        class="stroke-green-600 dark:stroke-green-500"
        stroke-width="2.2"
        stroke-linecap="round"
      />
    </svg>
    <span class="font-black text-xl tracking-tight text-foreground" :class="nameClass">
      {{ siteSettings.siteName }}
    </span>
  </span>
</template>
