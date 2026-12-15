<script setup lang="ts">
import { RouterLink } from "vue-router";
import BrandLogo from "@/components/layout/BrandLogo.vue";
import { useAuth } from "@/composables/useAuth";
import { useCartStore } from "@/stores/cart";
import { useThemeStore } from "@/stores/theme";
import { useWebsiteSettings } from "@/composables/useWebsiteSettings";
import {
  ShoppingCart,
  User,
  LogOut,
  Sun,
  Moon,
  ShieldCheck,
  Phone,
  MapPin,
  ChevronDown,
} from "lucide-vue-next";
import { ref } from "vue";

const { user, isAuthenticated, isAdmin, logout } = useAuth();
const cart = useCartStore();
const theme = useThemeStore();
const mobileMenuOpen = ref(false);
const cartBounce = ref(false);
const { siteSettings } = useWebsiteSettings();
const categoryItems = ["Пиццы", "Комбо", "Закуски", "Напитки", "Десерты"];

function toggleMenu(): void {
  mobileMenuOpen.value = !mobileMenuOpen.value;
}

async function handleLogout(): Promise<void> {
  await logout();
  mobileMenuOpen.value = false;
}
</script>

<template>
  <!-- Верхняя полоска — телефон -->
  <div class="bg-primary text-primary-foreground text-xs py-1.5 hidden md:block">
    <div class="container mx-auto px-4 flex items-center">
      <a :href="`tel:${siteSettings.phone}`" class="flex items-center gap-1 hover:underline">
        <Phone class="h-3 w-3" />
        {{ siteSettings.phone }}
      </a>
    </div>
  </div>

  <!-- Основной хедер -->
  <header class="sticky top-0 z-40 w-full bg-card shadow-header">
    <div class="container mx-auto px-4 flex h-16 items-center gap-4">
      <!-- Логотип -->
      <RouterLink to="/" class="flex-shrink-0" aria-label="На главную">
        <BrandLogo name-class="hidden sm:block" />
      </RouterLink>

      <!-- Город / Адрес -->
      <button
        class="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border hover:bg-secondary transition-colors text-sm font-medium text-muted-foreground"
      >
        <MapPin class="h-4 w-4 text-primary-strong" />
        {{ siteSettings.region }}
        <ChevronDown class="h-3.5 w-3.5" />
      </button>

      <!-- Правая часть -->
      <div class="flex items-center gap-2 ml-auto">
        <!-- Тема -->
        <button
          class="p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
          @click="theme.toggle()"
        >
          <Sun v-if="theme.isDark" class="h-5 w-5" />
          <Moon v-else class="h-5 w-5" />
        </button>

        <!-- Профиль -->
        <template v-if="isAuthenticated">
          <RouterLink to="/profile">
            <button
              class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-secondary transition-colors text-sm font-medium"
            >
              <div
                class="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold"
              >
                {{ user?.full_name?.[0]?.toUpperCase() || "U" }}
              </div>
              <span class="hidden lg:block">{{ user?.full_name || "Профиль" }}</span>
            </button>
          </RouterLink>

          <!-- Кнопка выхода -->
          <button
            class="hidden md:flex p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
            title="Выйти"
            @click="handleLogout"
          >
            <LogOut class="h-4 w-4" />
          </button>
        </template>
        <template v-else>
          <RouterLink to="/auth/login" class="hidden md:block">
            <button
              class="flex items-center gap-2 px-4 py-2 rounded-full hover:bg-secondary transition-colors text-sm font-medium"
            >
              <User class="h-4 w-4" />
              Войти
            </button>
          </RouterLink>
        </template>

        <!-- Админ -->
        <RouterLink v-if="isAdmin" to="/admin" class="hidden md:block">
          <button
            class="p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
            title="Админ"
          >
            <ShieldCheck class="h-5 w-5 text-primary-strong" />
          </button>
        </RouterLink>

        <!-- Корзина — главная кнопка (на телефоне — в нижней панели) -->
        <RouterLink to="/cart" class="hidden md:block">
          <button
            class="relative flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm px-4 py-2.5 rounded-full transition-all duration-200 active:scale-95"
            :class="{ 'animate-cart-bounce': cartBounce }"
          >
            <ShoppingCart class="h-5 w-5" />
            <span class="hidden sm:block">Корзина</span>
            <span
              v-if="cart.count > 0"
              class="flex items-center justify-center bg-primary-foreground text-primary-strong text-xs font-bold rounded-full h-5 min-w-5 px-1 leading-none"
            >
              {{ cart.count }}
            </span>
          </button>
        </RouterLink>

        <!-- Мобильное меню -->
        <button
          class="flex md:hidden p-2 rounded-full hover:bg-secondary transition-colors"
          @click="toggleMenu"
        >
          <span class="sr-only">Меню</span>
          <div class="flex flex-col gap-1.5 w-5">
            <span
              class="block h-0.5 bg-foreground rounded transition-all"
              :class="mobileMenuOpen ? 'rotate-45 translate-y-2' : ''"
            />
            <span
              class="block h-0.5 bg-foreground rounded transition-all"
              :class="mobileMenuOpen ? 'opacity-0' : ''"
            />
            <span
              class="block h-0.5 bg-foreground rounded transition-all"
              :class="mobileMenuOpen ? '-rotate-45 -translate-y-2' : ''"
            />
          </div>
        </button>
      </div>
    </div>

    <!-- Мобильное меню (разворачивается) -->
    <Transition
      enter-active-class="transition-all duration-200 ease-out"
      leave-active-class="transition-all duration-150 ease-in"
      enter-from-class="opacity-0 -translate-y-2"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div v-if="mobileMenuOpen" class="md:hidden border-t bg-card p-4 space-y-1">
        <div
          class="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground"
        >
          Категории
        </div>
        <RouterLink
          v-for="cat in categoryItems"
          :key="cat"
          :to="`/?category=${cat}`"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium"
          @click="mobileMenuOpen = false"
        >
          {{ cat }}
        </RouterLink>

        <template v-if="isAuthenticated">
          <RouterLink
            to="/profile"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary"
            @click="mobileMenuOpen = false"
          >
            <div
              class="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold"
            >
              {{ user?.full_name?.[0]?.toUpperCase() || "U" }}
            </div>
            <span class="text-sm font-medium">{{ user?.full_name || "Профиль" }}</span>
          </RouterLink>
          <button
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm text-muted-foreground"
            @click="handleLogout"
          >
            <LogOut class="h-4 w-4" />
            Выйти
          </button>
        </template>
        <template v-else>
          <RouterLink
            to="/auth/login"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium"
            @click="mobileMenuOpen = false"
          >
            <User class="h-4 w-4" />
            Войти в аккаунт
          </RouterLink>
        </template>
        <RouterLink
          v-if="isAdmin"
          to="/admin"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium text-primary-strong"
          @click="mobileMenuOpen = false"
        >
          <ShieldCheck class="h-4 w-4" />
          Админ-панель
        </RouterLink>
      </div>
    </Transition>
  </header>
</template>
