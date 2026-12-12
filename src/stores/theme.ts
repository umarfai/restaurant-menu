import { defineStore } from "pinia";
import { ref, watch } from "vue";

const THEME_STORAGE_KEY = "shop-theme";

export const useThemeStore = defineStore("theme", () => {
  const isDark = ref<boolean>(
    localStorage.getItem(THEME_STORAGE_KEY) !== "light"
  );

  function toggle(): void {
    isDark.value = !isDark.value;
  }

  watch(
    isDark,
    (val) => {
      localStorage.setItem(THEME_STORAGE_KEY, val ? "dark" : "light");
      document.documentElement.classList.toggle("dark", val);
    },
    { immediate: true }
  );

  return { isDark, toggle };
});
