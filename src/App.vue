<script setup lang="ts">
import { onMounted } from "vue";
import { useAuth } from "@/composables/useAuth";
import { useCart } from "@/composables/useCart";
import { useThemeStore } from "@/stores/theme";

const { init } = useAuth();
const { syncWithServer } = useCart();

// Initialize theme store to apply class
useThemeStore();

onMounted(async () => {
  await init();
  await syncWithServer();
});
</script>

<template>
  <RouterView />
</template>
