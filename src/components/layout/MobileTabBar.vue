<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute, type RouteLocationRaw } from "vue-router";
import { Pizza, Search, ShoppingCart, User } from "lucide-vue-next";
import type { Component } from "vue";
import { useAuth } from "@/composables/useAuth";
import { useCartStore } from "@/stores/cart";

interface Tab {
  label: string;
  to: RouteLocationRaw;
  icon: Component;
  active: boolean;
  badge?: number;
}

const route = useRoute();
const cart = useCartStore();
const { isAuthenticated } = useAuth();

const tabs = computed<Tab[]>(() => {
  const name = String(route.name ?? "");
  const isSearch = name === "home" && route.hash === "#search";
  return [
    {
      label: "Меню",
      to: { name: "home" },
      icon: Pizza,
      active: (name === "home" && !isSearch) || name === "product",
    },
    {
      label: "Поиск",
      to: { name: "home", hash: "#search" },
      icon: Search,
      active: isSearch,
    },
    {
      label: "Корзина",
      to: { name: "cart" },
      icon: ShoppingCart,
      active: name === "cart" || name === "checkout",
      badge: cart.count,
    },
    {
      label: "Профиль",
      to: isAuthenticated.value ? { name: "profile" } : { name: "login" },
      icon: User,
      active: ["profile", "orders", "wishlist", "login", "register"].includes(name),
    },
  ];
});
</script>

<template>
  <nav
    aria-label="Основная навигация"
    class="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
  >
    <ul class="grid grid-cols-4">
      <li v-for="tab in tabs" :key="tab.label">
        <RouterLink
          :to="tab.to"
          class="flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors"
          :class="tab.active ? 'text-primary-strong' : 'text-muted-foreground'"
          :aria-current="tab.active ? 'page' : undefined"
        >
          <span class="relative">
            <component :is="tab.icon" class="h-6 w-6" aria-hidden="true" />
            <span
              v-if="tab.badge"
              class="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground"
            >
              {{ tab.badge }}<span class="sr-only"> шт.</span>
            </span>
          </span>
          {{ tab.label }}
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>
