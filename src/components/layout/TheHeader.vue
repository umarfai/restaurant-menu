<script setup lang="ts">
import { RouterLink } from "vue-router";
import BrandLogo from "@/components/layout/BrandLogo.vue";
import { useAuth } from "@/composables/useAuth";
import { useCartStore } from "@/stores/cart";
import { useThemeStore } from "@/stores/theme";
import { useWebsiteSettings } from "@/composables/useWebsiteSettings";
import { ShoppingCart, User, LogOut, Sun, Moon, ShieldCheck, Phone, MapPin } from "lucide-vue-next";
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
        <Phone class="h-3 w-3" aria-hidden="true" />
        {{ siteSettings.phone }}
      </a>
    </div>
  </div>

  <!-- Основной хедер -->
  <header class="sticky top-0 z-40 w-full bg-card shadow-header">
    <div class="container mx-auto px-4 flex h-16 items-center gap-4">
      <!-- Логотип -->
      <RouterLink to="/" class="flex-shrink-0 rounded-xl">
        <BrandLogo name-class="sr-only sm:not-sr-only" />
        <span class="sr-only">— на главную</span>
      </RouterLink>

      <!-- Город / Адрес -->
      <div
        class="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-sm font-medium text-muted-foreground"
      >
        <MapPin class="h-4 w-4 text-primary-strong" aria-hidden="true" />
        {{ siteSettings.region }}
      </div>

      <!-- Правая часть -->
      <div class="flex items-center gap-2 ml-auto">
        <!-- Тема -->
        <button
          class="flex h-11 w-11 items-center justify-center rounded-full hover:bg-secondary transition-colors text-muted-foreground"
          :aria-label="theme.isDark ? 'Включить светлую тему' : 'Включить тёмную тему'"
          @click="theme.toggle()"
        >
          <Sun v-if="theme.isDark" class="h-5 w-5" />
          <Moon v-else class="h-5 w-5" />
        </button>

        <!-- Профиль -->
        <template v-if="isAuthenticated">
          <RouterLink
            to="/profile"
            class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full hover:bg-secondary transition-colors text-sm font-medium"
          >
            <span
              class="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold"
              aria-hidden="true"
            >
              {{ user?.full_name?.[0]?.toUpperCase() || "U" }}
            </span>
            <span class="sr-only lg:not-sr-only">{{ user?.full_name || "Профиль" }}</span>
          </RouterLink>

          <!-- Кнопка выхода -->
          <button
            class="hidden md:flex p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
            title="Выйти"
            aria-label="Выйти"
            @click="handleLogout"
          >
            <LogOut class="h-4 w-4" aria-hidden="true" />
          </button>
        </template>
        <template v-else>
          <RouterLink
            to="/auth/login"
            class="hidden md:flex items-center gap-2 px-4 py-2 rounded-full hover:bg-secondary transition-colors text-sm font-medium"
          >
            <User class="h-4 w-4" aria-hidden="true" />
            Войти
          </RouterLink>
        </template>

        <!-- Админ -->
        <RouterLink
          v-if="isAdmin"
          to="/admin"
          class="hidden md:flex p-2 rounded-full hover:bg-secondary transition-colors text-muted-foreground"
          title="Админ-панель"
          aria-label="Админ-панель"
        >
          <ShieldCheck class="h-5 w-5 text-primary-strong" aria-hidden="true" />
        </RouterLink>

        <!-- Корзина — главная кнопка (на телефоне — в нижней панели) -->
        <RouterLink
          to="/cart"
          class="relative hidden md:flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm px-4 py-2.5 rounded-full transition-all duration-200 active:scale-95"
          :class="{ 'animate-cart-bounce': cartBounce }"
        >
          <ShoppingCart class="h-5 w-5" aria-hidden="true" />
          <span>Корзина</span>
          <span
            v-if="cart.count > 0"
            class="flex items-center justify-center bg-primary-foreground text-primary text-xs font-bold rounded-full h-5 min-w-5 px-1 leading-none"
          >
            {{ cart.count }}<span class="sr-only"> шт.</span>
          </span>
        </RouterLink>

        <!-- Мобильное меню -->
        <button
          class="flex md:hidden h-11 w-11 items-center justify-center rounded-full hover:bg-secondary transition-colors"
          :aria-expanded="mobileMenuOpen"
          aria-controls="mobile-menu"
          @click="toggleMenu"
        >
          <span class="sr-only">Меню</span>
          <div class="flex flex-col gap-1.5 w-5" aria-hidden="true">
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
      <nav
        v-if="mobileMenuOpen"
        id="mobile-menu"
        aria-label="Меню сайта"
        class="md:hidden border-t bg-card p-4 space-y-1"
      >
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
            <span
              class="w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold"
              aria-hidden="true"
            >
              {{ user?.full_name?.[0]?.toUpperCase() || "U" }}
            </span>
            <span class="text-sm font-medium">{{ user?.full_name || "Профиль" }}</span>
          </RouterLink>
          <button
            class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm text-muted-foreground"
            @click="handleLogout"
          >
            <LogOut class="h-4 w-4" aria-hidden="true" />
            Выйти
          </button>
        </template>
        <template v-else>
          <RouterLink
            to="/auth/login"
            class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium"
            @click="mobileMenuOpen = false"
          >
            <User class="h-4 w-4" aria-hidden="true" />
            Войти в аккаунт
          </RouterLink>
        </template>
        <RouterLink
          v-if="isAdmin"
          to="/admin"
          class="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-secondary text-sm font-medium text-primary-strong"
          @click="mobileMenuOpen = false"
        >
          <ShieldCheck class="h-4 w-4" aria-hidden="true" />
          Админ-панель
        </RouterLink>
      </nav>
    </Transition>
  </header>
</template>
