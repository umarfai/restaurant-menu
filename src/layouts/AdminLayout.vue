<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import Select from "@/components/ui/Select.vue";
import {
  BarChart3,
  FileText,
  LayoutGrid,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-vue-next";

const sections = [
  { name: "admin-catalog", label: "Каталог", icon: LayoutGrid },
  { name: "admin-orders", label: "Заказы", icon: ShoppingBag },
  { name: "admin-users", label: "Пользователи", icon: Users },
  { name: "admin-analytics", label: "Аналитика", icon: BarChart3 },
  { name: "admin-content", label: "Контент", icon: FileText },
  { name: "admin-settings", label: "Настройки", icon: Settings },
] as const;

const route = useRoute();
const router = useRouter();

const current = computed({
  get: () => String(route.name ?? ""),
  set: (name: string) => router.push({ name }),
});
</script>

<template>
  <div class="space-y-6 px-3 py-4 md:px-0">
    <div class="flex items-center gap-2">
      <ShieldCheck class="h-6 w-6 text-primary-strong" />
      <h1 class="text-2xl font-bold">Админ-панель</h1>
    </div>

    <!-- Телефон: выпадающий список разделов -->
    <div class="md:hidden">
      <label for="admin-section" class="sr-only">Раздел админки</label>
      <Select id="admin-section" v-model="current" class="h-10">
        <option v-for="s in sections" :key="s.name" :value="s.name">{{ s.label }}</option>
      </Select>
    </div>

    <div class="md:grid md:grid-cols-[200px_1fr] md:gap-6">
      <!-- Десктоп: боковое меню -->
      <nav class="hidden md:block" aria-label="Разделы админки">
        <ul class="space-y-1">
          <li v-for="s in sections" :key="s.name">
            <RouterLink
              :to="{ name: s.name }"
              class="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors"
              :class="
                current === s.name
                  ? 'bg-primary/10 text-primary-strong'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              "
            >
              <component :is="s.icon" class="h-4 w-4" />
              {{ s.label }}
            </RouterLink>
          </li>
        </ul>
      </nav>

      <section class="min-w-0">
        <RouterView />
      </section>
    </div>
  </div>
</template>
