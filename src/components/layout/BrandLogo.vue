<script setup lang="ts">
import { computed } from "vue";
import { useWebsiteSettings } from "@/composables/useWebsiteSettings";

withDefaults(defineProps<{ nameClass?: string }>(), { nameClass: "" });

const { siteSettings } = useWebsiteSettings();

// «Печь & Сыр» → ["Печь", "Сыр"]: амперсанд выделяем цветом бренда
const nameParts = computed(() => siteSettings.value.siteName.split("&").map((p) => p.trim()));
</script>

<template>
  <span class="flex items-center gap-2.5">
    <!-- Знак: свод печи с огнём на сырной плитке -->
    <svg viewBox="0 0 40 40" class="h-9 w-9 flex-shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="38" height="38" rx="12" class="fill-primary" />
      <path
        d="M11 29v-8.5a9 9 0 0 1 18 0V29"
        class="stroke-primary-foreground"
        stroke-width="3.2"
        stroke-linecap="round"
        fill="none"
      />
      <path
        d="M8 29h24"
        class="stroke-primary-foreground"
        stroke-width="3.2"
        stroke-linecap="round"
      />
      <path
        d="M20 26.5c-2.4 0-3.8-1.8-3.2-3.8.5.9 1.2 1.1 1.8.6 0-1.9.8-3.4 2.3-4.6 0 2.1 2.5 3.2 2.5 5.2 0 1.5-1.3 2.6-3.4 2.6Z"
        class="fill-primary-foreground"
      />
    </svg>
    <span
      class="font-display font-semibold text-lg tracking-tight leading-none text-foreground whitespace-nowrap"
      :class="nameClass"
    >
      <template v-for="(part, i) in nameParts" :key="i">
        <span v-if="i > 0" class="text-primary-strong"> &amp; </span>{{ part }}
      </template>
    </span>
  </span>
</template>
