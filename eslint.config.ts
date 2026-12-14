import { globalIgnores } from "eslint/config";
import { defineConfigWithVueTs, vueTsConfigs } from "@vue/eslint-config-typescript";
import pluginVue from "eslint-plugin-vue";
import skipFormatting from "@vue/eslint-config-prettier/skip-formatting";

export default defineConfigWithVueTs(
  {
    name: "app/files-to-lint",
    files: ["**/*.{ts,mts,tsx,vue}"],
  },

  globalIgnores(["**/dist/**", "**/node_modules/**", "**/.playwright-mcp/**", "supabase/**"]),

  pluginVue.configs["flat/essential"],
  vueTsConfigs.recommended,

  // Базовые UI-компоненты (Button, Card...) называются одним словом
  {
    files: ["src/components/ui/**/*.vue"],
    rules: { "vue/multi-word-component-names": "off" },
  },

  skipFormatting,
);
